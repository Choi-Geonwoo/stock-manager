"""국가 기준정보의 업무 로직을 제공한다."""

from fastapi import HTTPException, status

from database import database_connection, get_conn
from schemas import NationCreate
from .nation_sql import (
    COUNT_NATION,
    DELETE_NATION,
    INSERT_NATION,
    UPDATE_NATION,
    RESET_NATION,
    SELECT_NATIONS,
)
from utils.date_util import DateTimeUtil
from utils.reference_data import import_reference_excel, insert_unique_master_data
from utils.utils import clean_filter


def insert_nation(cur, data: NationCreate, suffix: str = ""):
    """국가 코드를 중복 검사해 등록한다."""
    custom_key = DateTimeUtil.generate_custom_key()
    if suffix:
        custom_key = f"{custom_key}_{suffix}"

    return insert_unique_master_data(
        cur,
        key=custom_key,
        code=data.ntncd,
        name=data.ntnnm,
        useyn=data.useyn,
        count_query=COUNT_NATION,
        insert_query=INSERT_NATION,
    )


def get_nations(ntncd: str = "", ntnnm: str = "", useyn: str = ""):
    """국가 코드·명·사용 여부 조건으로 목록을 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        params = (
            clean_filter(ntncd),
            clean_filter(ntncd),
            clean_filter(ntnnm),
            clean_filter(ntnnm),
            clean_filter(useyn),
            clean_filter(useyn),
        )
        cur.execute(SELECT_NATIONS, params)
        return cur.fetchall()
    finally:
        cur.close()
        conn.close()


def create_nation(data: NationCreate):
    """국가 정보를 등록한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        result = insert_nation(cur, data)
        if result["result"] != "success":
            conn.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=result["message"],
            )

        conn.commit()
        return {"result": "success", "message": "등록완료"}
    except HTTPException:
        raise
    except Exception as error:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(error)) from error
    finally:
        cur.close()
        conn.close()


def delete_nation(nation_id: str):
    """식별자로 국가 정보를 삭제한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(DELETE_NATION, (nation_id,))
        conn.commit()
        return {"result": "success", "message": "삭제완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def reset_nation():
    """국가 기준정보를 전체 초기화한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(RESET_NATION)
        conn.commit()
        return {"result": "success", "message": "초기화완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def upload_nation_excel(file):
    """엑셀의 국가 정보를 검증하고 등록한다."""
    return import_reference_excel(
        file, NationCreate, ("ntninfono", "ntncd", "ntnnm", "useyn"), insert_nation,
    )


def update_nation(record_id: str, data: NationCreate):
    name = data.ntnnm.strip()
    if not name or data.useyn not in ("Y", "N"):
        raise HTTPException(422, "이름과 사용 여부를 확인하세요.")
    with database_connection() as (conn, cur):
        cur.execute(UPDATE_NATION, (name, data.useyn, record_id, data.ntncd))
        if cur.rowcount != 1:
            raise HTTPException(404, "수정할 항목을 찾을 수 없습니다.")
        conn.commit()
    return {"result": "success", "message": "수정되었습니다."}
