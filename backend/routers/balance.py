"""잔고 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter

from database import get_conn
from sql.balance_sql import SELECT_BALANCE
from sql.stock_price_sql import CREATE_STOCK_MARKET_PRICE

router = APIRouter()


@router.get("/balance")
def get_balance():
    """보유 종목별 매수·매도·배당 잔고를 조회한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(CREATE_STOCK_MARKET_PRICE)
        conn.commit()

        cur.execute(
            SELECT_BALANCE
        )

        return cur.fetchall()

    except Exception as e:

        return {
            "result": "error",
            "message": str(e)
        }

    finally:

        cur.close()
        conn.close()