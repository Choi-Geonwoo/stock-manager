"""거래 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter, HTTPException
from typing import Optional

from database import get_conn
from schemas import TradeCreate, TradeUpdate
from utils.date_util import DateTimeUtil
from utils.utils import clean_filter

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

router = APIRouter()


@router.get("/trade")
def get_trades(
    page: int = 1,
    size: int = 10
):
    """페이지 정보에 따라 거래 내역과 전체 건수를 조회한다."""
    conn = get_conn()
    cur = conn.cursor()

    try:
        cur.execute(COUNT_TOTAL_TRADES)
        total_row = cur.fetchone()
        
        # 기본 커서 타입에 따라 딕셔너리 형태나 튜플 형태 모두 대응 가능하도록 처리
        if total_row:
            total_count = total_row["count"] if isinstance(total_row, dict) else total_row[0]
        else:
            total_count = 0

        offset = (page - 1) * size

        query = (
            SELECT_TRADES
            + """
            ORDER BY t.dlngymd DESC
            LIMIT %s
            OFFSET %s
            """
        )

        cur.execute(query, (size, offset))
        trades_list = cur.fetchall()

        return {
            "data": trades_list,
            "total": total_count,
            "page": page,
            "size": size
        }

    except Exception as e:
        print(f"거래 목록 조회 중 오류 발생: {e}")
        return {
            "data": [],
            "total": 0,
            "page": page,
            "size": size
        }
    finally:
        cur.close()
        conn.close()


@router.post("/trade")
def create_trade(data: TradeCreate):
    """요청 데이터로 거래 내역을 등록한다."""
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
                data.stckcnt
            )
        )
        conn.commit()

        return {
            "result": "success",
            "message": "등록완료"
        }

    except Exception as e:
        conn.rollback()
        return {
            "result": "error",
            "message": str(e)
        }
    finally:
        cur.close()
        conn.close()


@router.put("/trade")
def update_trade(data: TradeUpdate):
    """거래 식별자를 기준으로 날짜와 거래 정보를 수정한다."""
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
            )
        )
        conn.commit()

        return {
            "result": "success",
            "message": "수정완료"
        }

    except HTTPException:
        conn.rollback()
        raise
    except Exception as e:
        conn.rollback()
        return {
            "result": "error",
            "message": str(e)
        }
    finally:
        cur.close()
        conn.close()


@router.delete("/trade/{id}")
def delete_trade(id: str):
    """식별자에 해당하는 거래 내역을 삭제한다."""
    conn = get_conn()
    cur = conn.cursor()

    try:
        cur.execute(DELETE_TRADE, (id,))
        conn.commit()

        return {
            "result": "삭제완료"
        }

    except Exception as e:
        conn.rollback()
        return {
            "result": "error",
            "message": str(e)
        }
    finally:
        cur.close()
        conn.close()


@router.delete("/trade/reset")
def reset_trade():
    """거래 내역을 전체 초기화한다."""
    conn = get_conn()
    cur = conn.cursor()

    try:
        cur.execute(RESET_TRADE)
        conn.commit()

        return {
            "result": "초기화완료"
        }

    except Exception as e:
        conn.rollback()
        return {
            "result": "error",
            "message": str(e)
        }
    finally:
        cur.close()
        conn.close()


@router.get("/trade/search")
def search_trades(
    page: int = 1,
    size: int = 10,
    startDate: Optional[str] = None,
    endDate: Optional[str] = None,
    bncd: Optional[str] = None,
    stcktea: Optional[str] = None,
    stcknm: Optional[str] = None,
    clsf: Optional[str] = None,
    byngyn: Optional[str] = None
):
    """기간·은행·종목·계좌 조건으로 거래 내역을 검색한다."""
    conn = get_conn()
    cur = conn.cursor()

    try:
        base_query = SELECT_SEARCH
        params = []

        # DB 거래일은 하이픈이 없으므로 검색 날짜도 같은 형식으로 맞춘다.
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

        # 같은 필터를 재사용해 페이지 결과와 총 건수의 대상을 일치시킨다.
        count_sql = f"""
        SELECT COUNT(*) AS total
        FROM (
            {base_query}
        ) t
        """

        cur.execute(count_sql, tuple(params))
        total_row = cur.fetchone()
        
        if total_row:
            total_count = total_row["total"] if isinstance(total_row, dict) else total_row[0]
        else:
            total_count = 0

        offset = (page - 1) * size

        search_sql = (
            base_query
            + """
            ORDER BY t.dlngymd DESC
            LIMIT %s
            OFFSET %s
            """
        )

        query_params = params.copy()
        query_params.extend([size, offset])

        cur.execute(search_sql, tuple(query_params))
        trades = cur.fetchall()

        return {
            "data": trades,
            "total": total_count,
            "page": page,
            "size": size
        }

    except Exception as e:
        print(f"거래 검색 오류 : {e}")
        return {
            "data": [],
            "total": 0,
            "page": page,
            "size": size,
            "message": str(e)
        }
    finally:
        cur.close()
        conn.close()