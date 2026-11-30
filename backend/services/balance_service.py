"""잔고 조회 업무 로직을 제공한다."""

from database import get_conn
from sql.balance_sql import SELECT_BALANCE
from sql.stock_price_sql import CREATE_STOCK_MARKET_PRICE


def get_balance():
    """보유 종목별 매수·매도·배당 잔고를 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(CREATE_STOCK_MARKET_PRICE)
        conn.commit()
        cur.execute(SELECT_BALANCE)
        return cur.fetchall()
    except Exception as error:
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()
