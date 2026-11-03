"""주식 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from datetime import datetime

from fastapi import APIRouter
from database import get_conn
from schemas import StockCreate, StockUpdate
from sql.stock_price_sql import CREATE_STOCK_MARKET_PRICE
from utils.utils import clean_filter

from sql.stock_sql import (
    COUNT_TOTAL_STOCKS,
    DELETE_STOCK,
    INSERT_STOCK,
    RESET_STOCK,
    SELECT_STOCKS,
    UPDATE_STOCK,
)

router = APIRouter()


@router.get("/stock")
def get_stocks(
    page: int = 1,
    size: int = 10,
    ntncd: str = "",
    stcktea: str = "",
    alctn: str = "",
    stcknm: str = "",
    useyn: str = ""
):
    """검색 조건과 페이지 정보를 받아 종목 목록을 조회한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(CREATE_STOCK_MARKET_PRICE)
        conn.commit()

        ntncd = clean_filter(ntncd)
        stcktea = clean_filter(stcktea)
        alctn = clean_filter(alctn)
        stcknm = clean_filter(stcknm)
        useyn = clean_filter(useyn)

        params = (
            ntncd,
            ntncd,
            stcktea,
            stcktea,
            alctn,
            alctn,
            stcknm,
            stcknm,
            useyn,
            useyn,
        )

        cur.execute(
            COUNT_TOTAL_STOCKS,
            params
        )

        total_row = cur.fetchone()

        total_count = (
            total_row["count"]
            if total_row
            else 0
        )

        offset = (
            page - 1
        ) * size

        cur.execute(
            SELECT_STOCKS,
            (
                *params,
                size,
                offset,
            )
        )

        stocks = cur.fetchall()

        return {
            "data": stocks,
            "total": total_count,
            "page": page,
            "size": size,
        }

    except Exception as e:

        print(f"주식 조회 오류 : {e}")

        return {
            "data": [],
            "total": 0,
            "page": page,
            "size": size,
        }

    finally:

        cur.close()
        conn.close()


@router.post("/stock")
def create_stock(
    data: StockCreate
):
    """요청 데이터로 종목을 등록하고 티커는 대문자로 저장한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        custom_key = datetime.now().strftime(
            "%Y%m%d_%H%M%S_%f"
        )

        cur.execute(
            INSERT_STOCK,
            (
                custom_key,
                data.ntncd,
                data.stcktea.upper(),
                data.stcknm,
                data.alctn,
                data.useyn,
            ),
        )

        conn.commit()

        return {
            "result": "success",
            "message": "등록완료",
        }

    except Exception as e:

        conn.rollback()

        return {
            "result": "error",
            "message": str(e),
        }

    finally:

        cur.close()
        conn.close()


@router.put("/stock/{id}")
def update_stock(id: str, data: StockUpdate):
    """id에 해당하는 종목 정보를 요청 데이터로 수정한다."""
    conn = get_conn()
    cur = conn.cursor()

    try:
        cur.execute(
            UPDATE_STOCK,
            (
                data.ntncd,
                data.stcktea.upper(),
                data.stcknm,
                data.alctn,
                data.useyn,
                id,
            ),
        )
        if cur.rowcount == 0:
            conn.rollback()
            return {"result": "error", "message": "수정할 종목을 찾을 수 없습니다."}

        conn.commit()
        return {"result": "success", "message": "수정완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


@router.delete("/stock/{id}")
def delete_stock(id: str):
    """id에 해당하는 종목을 논리 삭제해 기본 조회에서 제외한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            DELETE_STOCK,
            (id,),
        )

        conn.commit()

        return {
            "result": "success",
            "message": "삭제완료",
        }

    except Exception as e:

        conn.rollback()

        return {
            "result": "error",
            "message": str(e),
        }

    finally:

        cur.close()
        conn.close()


@router.delete("/stock/reset")
def reset_stock():
    """주식 기준정보를 전체 삭제한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            RESET_STOCK
        )

        conn.commit()

        return {
            "result": "success",
            "message": "초기화완료",
        }

    except Exception as e:

        conn.rollback()

        return {
            "result": "error",
            "message": str(e),
        }

    finally:

        cur.close()
        conn.close()