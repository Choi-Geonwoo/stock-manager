from fastapi import APIRouter

from database import get_conn
from sql.balance_sql import SELECT_BALANCE
from sql.stock_price_sql import CREATE_STOCK_MARKET_PRICE

router = APIRouter()


# =========================================================
# 보유 종목 조회
# =========================================================
@router.get("/balance")
def get_balance():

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