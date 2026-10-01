from datetime import datetime

from fastapi import APIRouter

from database import get_conn
from sql.stock_price_sql import (
    CREATE_STOCK_MARKET_PRICE,
    INSERT_STOCK_MARKET_PRICE,
    SELECT_STOCK_MARKET_PRICES,
    SELECT_STOCKS_FOR_PRICE_SYNC,
    COUNT_STOCK_MARKET_PRICES,
)
from utils.stock_quote import fetch_stock_quote

router = APIRouter()


def ensure_stock_market_price_table(cur):
    cur.execute(CREATE_STOCK_MARKET_PRICE)


@router.get("/stock-price")
def get_stock_prices(
    page: int = 1,
    size: int = 10,
    start_date: str = "",
    end_date: str = "",
    ntncd: str = "",
    stcknm: str = "",
):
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
    conn = get_conn()
    cur = conn.cursor()
    try:
        ensure_stock_market_price_table(cur)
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

        conn.commit()
        return {
            "result": "success",
            "message": f"{saved_count}개 종목의 주가를 갱신했습니다.",
            "saved_count": saved_count,
            "errors": errors,
        }
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()
