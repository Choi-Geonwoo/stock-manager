"""주가·환율 수집과 스케줄의 업무 로직을 제공한다."""

import json
import urllib.parse
import urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from psycopg2.errors import UniqueViolation

from database import database_connection, ensure_table, get_conn
from .stock_price_sql import (
    CLAIM_STOCK_PRICE_SCHEDULE_RUN,
    LIST_STOCK_PRICE_SCHEDULES,
    INSERT_STOCK_PRICE_SCHEDULE,
    UPDATE_STOCK_PRICE_SCHEDULE,
    DELETE_STOCK_PRICE_SCHEDULE,
    COUNT_EXCHANGE_RATE_HISTORY,
    COUNT_STOCK_MARKET_PRICES,
    CREATE_EXCHANGE_RATE,
    CREATE_STOCK_MARKET_PRICE,
    CREATE_STOCK_PRICE_SCHEDULE,
    INSERT_EXCHANGE_RATE,
    INSERT_STOCK_MARKET_PRICE,
    MIGRATE_STOCK_PRICE_SCHEDULE,
    SELECT_EXCHANGE_RATE_HISTORY,
    SELECT_LATEST_EXCHANGE_RATE,
    SELECT_STOCK_MARKET_PRICES,
    SELECT_STOCK_PRICE_SCHEDULE,
    SELECT_STOCKS_FOR_PRICE_SYNC,
    UPSERT_STOCK_PRICE_SCHEDULE,
)
from utils.stock_quote import fetch_stock_quote

SEOUL_TIMEZONE = ZoneInfo("Asia/Seoul")


def ensure_stock_market_price_table(cur):
    """주가 저장 테이블이 없으면 생성한다."""
    ensure_table(cur, "stock_market_price", CREATE_STOCK_MARKET_PRICE)


def ensure_exchange_rate_table(cur):
    """환율 저장 테이블이 없으면 생성한다."""
    ensure_table(cur, "exchange_rate", CREATE_EXCHANGE_RATE)


def ensure_stock_price_schedule_table(cur):
    """주가 스케줄 설정 테이블을 생성하고 필요한 구조를 갱신한다."""
    ensure_table(cur, "stock_price_schedule", CREATE_STOCK_PRICE_SCHEDULE)
    cur.execute(MIGRATE_STOCK_PRICE_SCHEDULE)


def initialize_stock_price_schedule():
    """앱 시작 시 스케줄 설정 테이블을 준비한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        ensure_stock_price_schedule_table(cur)
        conn.commit()
    finally:
        cur.close()
        conn.close()


def get_stock_price_schedule():
    """저장된 주가 자동 실행 주기를 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(SELECT_STOCK_PRICE_SCHEDULE)
        row = cur.fetchone()
        if not row or not row["schedule_type"]:
            return None
        return {
            "schedule_type": row["schedule_type"],
            "interval_hours": row["interval_hours"],
            "run_hour": row["run_hour"],
            "run_minute": row["run_minute"],
        }
    finally:
        cur.close()
        conn.close()


def save_stock_price_schedule(
    schedule_type: str,
    interval_hours: int,
    run_hour: int,
    run_minute: int,
):
    """주가 자동 갱신 주기를 저장한다."""
    if schedule_type == "HOURLY_INTERVAL" and not 1 <= interval_hours <= 12:
        raise HTTPException(status_code=422, detail="시간 간격은 1~12시간으로 선택해야 합니다.")
    if schedule_type == "DAILY" and not 0 <= run_hour <= 23:
        raise HTTPException(status_code=422, detail="실행 시각은 0~23시로 선택해야 합니다.")
    if not 0 <= run_minute <= 59:
        raise HTTPException(status_code=422, detail="실행 분은 0~59분으로 선택해야 합니다.")

    interval_seconds = interval_hours * 3600 if schedule_type == "HOURLY_INTERVAL" else None
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(
            UPSERT_STOCK_PRICE_SCHEDULE,
            (
                interval_seconds,
                None,
                schedule_type,
                interval_hours if schedule_type == "HOURLY_INTERVAL" else None,
                run_hour if schedule_type == "DAILY" else None,
                run_minute,
            ),
        )
        if schedule_type == "HOURLY_INTERVAL":
            message = f"매 {interval_hours}시간마다 {run_minute:02d}분에 주가와 환율을 갱신합니다."
        else:
            message = f"매일 {run_hour:02d}:{run_minute:02d}에 주가와 환율을 갱신합니다."
        conn.commit()
        return {
            "schedule_type": schedule_type,
            "interval_hours": interval_hours,
            "run_hour": run_hour,
            "run_minute": run_minute,
            "message": message,
        }
    except UniqueViolation as error:
        conn.rollback()
        raise HTTPException(409, "같은 실행 주기가 이미 등록되어 있습니다.") from error
    except Exception:
        conn.rollback()
        raise
    finally:
        cur.close()
        conn.close()


def list_stock_price_schedules():
    with database_connection() as (_, cur):
        cur.execute(LIST_STOCK_PRICE_SCHEDULES)
        return cur.fetchall()


def write_stock_price_schedule(request, schedule_id=None):
    hourly = request.schedule_type == "HOURLY_INTERVAL"
    params = (
        request.schedule_type,
        request.interval_hours if hourly else None,
        request.interval_hours * 3600 if hourly else None,
        None if hourly else request.run_hour,
        request.run_minute,
        request.enabled,
    )
    with database_connection() as (conn, cur):
        try:
            if schedule_id is None:
                cur.execute(INSERT_STOCK_PRICE_SCHEDULE, params)
            else:
                cur.execute(UPDATE_STOCK_PRICE_SCHEDULE, (*params, schedule_id))
        except UniqueViolation as error:
            raise HTTPException(409, "같은 실행 주기가 이미 등록되어 있습니다.") from error
        row = cur.fetchone()
        if not row:
            raise HTTPException(404, "스케줄을 찾을 수 없습니다.")
        conn.commit()
        return row


def delete_stock_price_schedule(schedule_id: int):
    with database_connection() as (conn, cur):
        cur.execute(DELETE_STOCK_PRICE_SCHEDULE, (schedule_id,))
        if not cur.rowcount:
            raise HTTPException(404, "스케줄을 찾을 수 없습니다.")
        conn.commit()
    return {"result": "success"}


def claim_stock_price_schedule_run(schedule_ids: list[int], run_slot: datetime):
    """같은 분에 도래한 일정을 한 트랜잭션에서 선점한다."""
    with database_connection() as (conn, cur):
        cur.execute(CLAIM_STOCK_PRICE_SCHEDULE_RUN, {
            "slot": run_slot, "ids": schedule_ids,
            "hour": run_slot.hour, "minute": run_slot.minute,
        })
        claimed = cur.rowcount > 0
        conn.commit()
        return claimed


def fetch_exchange_rate(base: str = "USD", target: str = "KRW"):
    """Yahoo Finance에서 통화 쌍의 최신 환율을 조회한다."""
    try:
        query = urllib.parse.urlencode({"range": "5d", "interval": "1d"})
        symbol = f"{base.strip().upper()}{target.strip().upper()}=X"
        url = (
            "https://query1.finance.yahoo.com/v8/finance/chart/"
            f"{urllib.parse.quote(symbol)}?{query}"
        )
        request = urllib.request.Request(
            url,
            headers={"User-Agent": "stock-manager/1.0"},
        )
        with urllib.request.urlopen(request, timeout=10) as response:
            payload = json.loads(response.read().decode("utf-8"))

        chart = payload.get("chart", {})
        result = (chart.get("result") or [None])[0]
        if not result:
            return None, "환율 데이터를 찾을 수 없습니다."

        meta = result.get("meta", {})
        price = meta.get("regularMarketPrice")
        closes = (result.get("indicators", {}).get("quote") or [{}])[0].get("close", [])
        closes = [value for value in closes if value is not None]
        if price is None and closes:
            price = closes[-1]
        if price is not None:
            return float(price), None
        return None, "환율 데이터를 파싱할 수 없습니다."
    except Exception as error:
        return None, str(error)


def get_stock_prices(
    page: int = 1,
    size: int = 10,
    start_date: str = "",
    end_date: str = "",
    ntncd: str = "",
    stcknm: str = "",
):
    """기간·국가·종목 조건과 페이지 정보로 주가를 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        ensure_stock_market_price_table(cur)
        cur.execute(
            COUNT_STOCK_MARKET_PRICES,
            (start_date, end_date, ntncd, ntncd, stcknm, stcknm),
        )
        total = cur.fetchone()["count"]
        page = max(page, 1)
        size = min(max(size, 1), 100)
        cur.execute(
            SELECT_STOCK_MARKET_PRICES,
            (
                start_date,
                end_date,
                ntncd,
                ntncd,
                stcknm,
                stcknm,
                size,
                (page - 1) * size,
            ),
        )
        rows = cur.fetchall()
        conn.commit()
        return {"data": rows, "total": total, "page": page, "size": size}
    finally:
        cur.close()
        conn.close()


def sync_stock_prices():
    """등록된 종목의 최신 시세와 환율을 조회해 가격 이력에 저장한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        ensure_stock_market_price_table(cur)
        ensure_exchange_rate_table(cur)
        cur.execute(SELECT_STOCKS_FOR_PRICE_SYNC)
        stocks = cur.fetchall()
        saved_count = 0
        errors = []

        for stock in stocks:
            quote, quote_error = fetch_stock_quote(stock["stcktea"], stock["ntncd"])
            if not quote:
                errors.append(f'{stock["stcktea"]}: {quote_error}')
                continue
            cur.execute(
                INSERT_STOCK_MARKET_PRICE,
                (
                    datetime.now().strftime("%Y%m%d_%H%M%S_%f"),
                    stock["ntncd"].strip().upper(),
                    stock["stcktea"].strip().upper(),
                    quote["price"],
                    quote["previous_close"],
                    quote["currency"],
                    datetime.now(),
                ),
            )
            saved_count += 1

        rate, rate_error = fetch_exchange_rate("USD", "KRW")
        if rate is not None:
            cur.execute(
                INSERT_EXCHANGE_RATE,
                (
                    datetime.now().strftime("%Y%m%d_%H%M%S_%f"),
                    "USD",
                    "KRW",
                    rate,
                    datetime.now(),
                ),
            )

        conn.commit()
        message = f"{saved_count}개 종목의 주가를 갱신했습니다."
        if rate is not None:
            message += f" (환율: {rate:,.2f}원)"
        if rate_error:
            message += f" [환율 오류: {rate_error}]"
        return {
            "result": "success",
            "message": message,
            "saved_count": saved_count,
            "exchange_rate": rate,
            "errors": errors,
        }
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def get_latest_exchange_rate(base: str = "USD", target: str = "KRW"):
    """최신 환율을 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        ensure_exchange_rate_table(cur)
        base = base.strip().upper()
        target = target.strip().upper()
        cur.execute(SELECT_LATEST_EXCHANGE_RATE, (base, target))
        row = cur.fetchone()
        conn.commit()
        if row:
            return {"rate": float(row["rate"]), "fetched_at": row["fetched_at"]}
        return {"rate": None, "fetched_at": None}
    finally:
        cur.close()
        conn.close()


def get_exchange_rate_history(
    base: str = "USD",
    target: str = "KRW",
    page: int = 1,
    size: int = 10,
    start_date: str = "",
    end_date: str = "",
):
    """환율 이력을 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        ensure_exchange_rate_table(cur)
        base = base.strip().upper()
        target = target.strip().upper()
        cur.execute(
            COUNT_EXCHANGE_RATE_HISTORY,
            (base, target, start_date, end_date),
        )
        total = cur.fetchone()["count"]
        page = max(page, 1)
        size = min(max(size, 1), 100)
        cur.execute(
            SELECT_EXCHANGE_RATE_HISTORY,
            (base, target, start_date, end_date, size, (page - 1) * size),
        )
        rows = cur.fetchall()
        conn.commit()
        return {"data": rows, "total": total, "page": page, "size": size}
    finally:
        cur.close()
        conn.close()


def sync_exchange_rate(base: str = "USD", target: str = "KRW"):
    """환율을 조회해 저장한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        ensure_exchange_rate_table(cur)
        base = base.strip().upper()
        target = target.strip().upper()
        rate, error = fetch_exchange_rate(base, target)
        if rate is None:
            conn.rollback()
            return {"result": "error", "message": error or "환율 조회 실패"}
        cur.execute(
            INSERT_EXCHANGE_RATE,
            (
                datetime.now().strftime("%Y%m%d_%H%M%S_%f"),
                base,
                target,
                rate,
                datetime.now(),
            ),
        )
        conn.commit()
        return {"result": "success", "message": f"환율 저장 완료: {rate:,.2f}원", "rate": rate}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()
