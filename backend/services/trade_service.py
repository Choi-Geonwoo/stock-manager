"""거래 내역의 업무 로직을 제공한다."""

import logging
from typing import Optional

from fastapi import HTTPException

from database import get_conn
from schemas import TradeCreate, TradeUpdate
from sql.trade_sql import (
    COUNT_TOTAL_TRADES,
    DELETE_TRADE,
    INSERT_TRADE,
    RESET_TRADE,
    SELECT_ACTIVE_TRADE,
    SELECT_SEARCH,
    SELECT_TRADES,
    UPDATE_TRADE,
)
from utils.date_util import DateTimeUtil
from utils.utils import clean_filter

logger = logging.getLogger("stock_manager.trade")


def get_trades(page: int = 1, size: int = 10):
    """페이지 정보에 따라 거래 내역과 전체 건수를 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(COUNT_TOTAL_TRADES)
        total_row = cur.fetchone()
        total_count = (
            total_row["count"] if isinstance(total_row, dict) else total_row[0]
        ) if total_row else 0
        offset = (page - 1) * size
        query = SELECT_TRADES + """
            ORDER BY t.dlngymd DESC
            LIMIT %s
            OFFSET %s
            """
        cur.execute(query, (size, offset))
        return {
            "data": cur.fetchall(),
            "total": total_count,
            "page": page,
            "size": size,
        }
    except Exception:
        logger.exception("거래 목록 조회 중 오류 발생")
        return {"data": [], "total": 0, "page": page, "size": size}
    finally:
        cur.close()
        conn.close()


def create_trade(data: TradeCreate):
    """거래 내역을 등록한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        custom_key = DateTimeUtil.generate_custom_key()
        cur.execute(
            INSERT_TRADE,
            (
                custom_key,
                data.dlngymd.replace("-", ""),
                clean_filter(data.bncd),
                clean_filter(data.stcktea),
                data.dlngamt,
                clean_filter(data.clsf),
                clean_filter(data.byngyn),
                data.stckcnt,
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


def update_trade(data: TradeUpdate):
    """거래 식별자를 기준으로 거래 정보를 수정한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(SELECT_ACTIVE_TRADE, (data.trade_no,))
        if cur.fetchone() is None:
            raise HTTPException(status_code=404, detail="거래 내역을 찾을 수 없습니다.")
        cur.execute(
            UPDATE_TRADE,
            (
                data.dlngymd.replace("-", ""),
                clean_filter(data.bncd),
                clean_filter(data.stcktea),
                data.dlngamt,
                clean_filter(data.clsf),
                clean_filter(data.byngyn),
                data.stckcnt,
                data.trade_no,
            ),
        )
        conn.commit()
        return {"result": "success", "message": "수정완료"}
    except HTTPException:
        conn.rollback()
        raise
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def delete_trade(trade_id: str):
    """식별자에 해당하는 거래 내역을 삭제한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(DELETE_TRADE, (trade_id,))
        conn.commit()
        return {"result": "삭제완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def reset_trade():
    """거래 내역을 전체 초기화한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(RESET_TRADE)
        conn.commit()
        return {"result": "초기화완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def search_trades(
    page: int = 1,
    size: int = 10,
    startDate: Optional[str] = None,
    endDate: Optional[str] = None,
    bncd: Optional[str] = None,
    stcktea: Optional[str] = None,
    stcknm: Optional[str] = None,
    clsf: Optional[str] = None,
    byngyn: Optional[str] = None,
):
    """기간·은행·종목·계좌 조건으로 거래 내역을 검색한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        base_query = SELECT_SEARCH
        params = []
        if clean_filter(startDate):
            base_query += "\nAND t.dlngymd >= %s"
            params.append(startDate.replace("-", ""))
        if clean_filter(endDate):
            base_query += "\nAND t.dlngymd <= %s"
            params.append(endDate.replace("-", ""))
        if clean_filter(bncd):
            base_query += "\nAND t.bncd = %s"
            params.append(bncd)
        if clean_filter(stcktea):
            base_query += "\nAND t.stcktea = %s"
            params.append(stcktea)
        stock_name = clean_filter(stcknm).strip()
        if stock_name:
            base_query += "\nAND s.stcknm ILIKE %s"
            params.append(f"%{stock_name}%")
        if clean_filter(clsf):
            base_query += "\nAND t.clsf = %s"
            params.append(clsf)
        if clean_filter(byngyn):
            base_query += "\nAND t.byngyn = %s"
            params.append(byngyn)

        count_sql = f"SELECT COUNT(*) AS total FROM ({base_query}) t"
        cur.execute(count_sql, tuple(params))
        total_row = cur.fetchone()
        total_count = (
            total_row["total"] if isinstance(total_row, dict) else total_row[0]
        ) if total_row else 0

        offset = (page - 1) * size
        search_sql = base_query + """
            ORDER BY t.dlngymd DESC
            LIMIT %s
            OFFSET %s
            """
        cur.execute(search_sql, (*params, size, offset))
        return {
            "data": cur.fetchall(),
            "total": total_count,
            "page": page,
            "size": size,
        }
    except Exception as error:
        logger.exception("거래 검색 오류")
        return {
            "data": [],
            "total": 0,
            "page": page,
            "size": size,
            "message": str(error),
        }
    finally:
        cur.close()
        conn.close()
