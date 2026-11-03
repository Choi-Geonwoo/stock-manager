"""주가 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from datetime import datetime

from fastapi import APIRouter

from database import get_conn
from sql.stock_price_sql import (
    CREATE_STOCK_MARKET_PRICE,
    INSERT_STOCK_MARKET_PRICE,
    SELECT_STOCK_MARKET_PRICES,
    SELECT_STOCKS_FOR_PRICE_SYNC,
    COUNT_STOCK_MARKET_PRICES,
    CREATE_EXCHANGE_RATE,
    INSERT_EXCHANGE_RATE,
    SELECT_LATEST_EXCHANGE_RATE,
    SELECT_EXCHANGE_RATE_HISTORY,
    COUNT_EXCHANGE_RATE_HISTORY,
)
from utils.stock_quote import fetch_stock_quote

router = APIRouter()


def ensure_stock_market_price_table(cur):
    """주가 저장 테이블이 없으면 생성한다."""
    cur.execute(CREATE_STOCK_MARKET_PRICE)


def ensure_exchange_rate_table(cur):
    """환율 저장 테이블이 없으면 생성한다."""
    cur.execute(CREATE_EXCHANGE_RATE)


def fetch_exchange_rate(base: str = "USD", target: str = "KRW"):
    """Yahoo Finance에서 통화 쌍의 최신 환율을 조회한다."""
    try:
        import urllib.parse
        import urllib.request
        import json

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


@router.get("/stock-price")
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


@router.post("/stock-price/sync")
def sync_stock_prices():
    """등록된 종목의 최신 시세를 조회해 가격 이력에 저장한다."""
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

        # 환율도 함께 저장 (USD/KRW)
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


@router.get("/exchange-rate/latest")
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


@router.get("/exchange-rate/history")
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


@router.post("/exchange-rate/sync")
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
