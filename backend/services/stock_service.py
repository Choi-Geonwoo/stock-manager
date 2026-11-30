"""종목 기준정보의 업무 로직을 제공한다."""

import logging
from datetime import datetime

from database import get_conn
from schemas import StockCreate, StockUpdate
from sql.stock_price_sql import CREATE_STOCK_MARKET_PRICE
from sql.stock_sql import (
    COUNT_TOTAL_STOCKS,
    DELETE_STOCK,
    INSERT_STOCK,
    RESET_STOCK,
    SELECT_STOCKS,
    UPDATE_STOCK,
)
from utils.utils import clean_filter

logger = logging.getLogger("stock_manager.stock")


def get_stocks(
    page: int = 1,
    size: int = 10,
    ntncd: str = "",
    stcktea: str = "",
    alctn: str = "",
    stcknm: str = "",
    useyn: str = "",
):
    """검색 조건과 페이지 정보를 받아 종목 목록을 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(CREATE_STOCK_MARKET_PRICE)
        conn.commit()
        filters = tuple(
            clean_filter(value)
            for value in (ntncd, stcktea, alctn, stcknm, useyn)
        )
        params = tuple(value for item in filters for value in (item, item))
        cur.execute(COUNT_TOTAL_STOCKS, params)
        total_row = cur.fetchone()
        total_count = total_row["count"] if total_row else 0
        offset = (page - 1) * size
        cur.execute(SELECT_STOCKS, (*params, size, offset))
        return {
            "data": cur.fetchall(),
            "total": total_count,
            "page": page,
            "size": size,
        }
    except Exception:
        logger.exception("주식 조회 오류")
        return {"data": [], "total": 0, "page": page, "size": size}
    finally:
        cur.close()
        conn.close()


def create_stock(data: StockCreate):
    """종목을 등록하고 티커는 대문자로 저장한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        custom_key = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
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
        return {"result": "success", "message": "등록완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def update_stock(stock_id: str, data: StockUpdate):
    """종목 정보를 수정한다."""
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
                stock_id,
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


def delete_stock(stock_id: str):
    """종목을 논리 삭제한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(DELETE_STOCK, (stock_id,))
        conn.commit()
        return {"result": "success", "message": "삭제완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def reset_stock():
    """주식 기준정보를 전체 삭제한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(RESET_STOCK)
        conn.commit()
        return {"result": "success", "message": "초기화완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()
