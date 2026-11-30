"""국가 기준정보의 업무 로직을 제공한다."""

import pandas as pd
from fastapi import HTTPException, status

from database import get_conn
from schemas import NationCreate
from sql.nation_sql import (
    COUNT_NATION,
    DELETE_NATION,
    INSERT_NATION,
    RESET_NATION,
    SELECT_NATIONS,
)
from utils.date_util import DateTimeUtil
from utils.reference_data import insert_unique_master_data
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
    """엑셀 행을 확인하고 국가 정보를 중복 검사해 등록한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        dataframe = pd.read_excel(file)
        required_columns = ["ntninfono", "ntncd", "ntnnm", "useyn"]
        for column in required_columns:
            if column not in dataframe.columns:
                raise ValueError(f"{column} 컬럼이 없습니다.")

        success_count = 0
        fail_count = 0
        errors = []
        for index, row in enumerate(dataframe.to_dict(orient="records")):
            try:
                nation = NationCreate(
                    ntninfono=str(row["ntninfono"]).strip(),
                    ntncd=str(row["ntncd"]).strip(),
                    ntnnm=str(row["ntnnm"]).strip(),
                    useyn=str(row["useyn"]).strip(),
                )
                result = insert_nation(cur, nation, suffix=str(index))
                if result["result"] == "success":
                    success_count += 1
                else:
                    fail_count += 1
                    errors.append(f"{index + 2}행: {result['message']}")
            except Exception as row_error:
                fail_count += 1
                errors.append(f"{index + 2}행 오류: {str(row_error)}")

        conn.commit()
        return {
            "result": "success",
            "message": f"업로드 완료 (성공: {success_count}, 실패: {fail_count})",
            "errors": errors,
        }
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()
