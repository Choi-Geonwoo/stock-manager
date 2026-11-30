"""은행·증권 기준정보의 업무 로직을 제공한다."""

from datetime import datetime

import pandas as pd

from database import get_conn
from schemas import BankCreate
from sql.bank_sql import (
    COUNT_BANK,
    DELETE_BANK,
    INSERT_BANK,
    RESET_BANK,
    SEARCH_BANK,
    SELECT_BANKS,
)
from utils.reference_data import insert_unique_master_data


def insert_bank(cur, data: BankCreate, suffix: str = ""):
    """은행 코드를 중복 검사해 등록한다."""
    custom_key = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    if suffix:
        custom_key = f"{custom_key}_{suffix}"

    return insert_unique_master_data(
        cur,
        key=custom_key,
        code=data.bncd,
        name=data.bnnm,
        useyn=data.useyn,
        count_query=COUNT_BANK,
        insert_query=INSERT_BANK,
    )


def create_bank(data: BankCreate):
    """은행 정보를 단건 등록한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        result = insert_bank(cur, data)
        if result["result"] != "success":
            conn.rollback()
            return result

        conn.commit()
        return {"result": "success", "message": "등록완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def get_banks():
    """삭제되지 않은 은행·증권 목록을 조회한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(SELECT_BANKS)
        return cur.fetchall()
    except Exception as error:
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def search_bank(field: str = "", keyword: str = "", bncd: str = "", bnnm: str = "", useyn: str = ""):
    """코드·이름·사용 여부와 키워드로 은행·증권을 검색한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        sql = SEARCH_BANK
        params = []

        if bncd:
            sql += "\nAND bncd ILIKE %s"
            params.append(f"%{bncd}%")
        if bnnm:
            sql += "\nAND bnnm ILIKE %s"
            params.append(f"%{bnnm}%")
        if useyn:
            sql += "\nAND useyn = %s"
            params.append(useyn)

        if keyword and not (bncd or bnnm):
            if field == "bncd":
                sql += "\nAND bncd ILIKE %s"
                params.append(f"%{keyword}%")
            elif field == "bnnm":
                sql += "\nAND bnnm ILIKE %s"
                params.append(f"%{keyword}%")
            else:
                sql += "\nAND (bncd ILIKE %s OR bnnm ILIKE %s)"
                params.extend([f"%{keyword}%", f"%{keyword}%"])

        cur.execute(sql, params)
        return cur.fetchall()
    except Exception as error:
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def delete_bank(bank_id: str):
    """식별자로 은행·증권 항목을 삭제한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(DELETE_BANK, (bank_id,))
        conn.commit()
        return {"result": "success", "message": "삭제완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def reset_bank():
    """은행·증권 목록을 초기화한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(RESET_BANK)
        conn.commit()
        return {"result": "success", "message": "초기화완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def upload_bank_excel(file):
    """엑셀 행을 확인하고 은행 정보를 등록한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        dataframe = pd.read_excel(file)
        required_columns = ["bninfr_no", "bncd", "bnnm", "useyn"]
        for column in required_columns:
            if column not in dataframe.columns:
                raise ValueError(f"{column} 컬럼이 없습니다.")

        success_count = 0
        fail_count = 0
        errors = []
        for index, row in enumerate(dataframe.to_dict(orient="records")):
            try:
                bank = BankCreate(
                    bninfr_no=str(row["bninfr_no"]).strip(),
                    bncd=str(row["bncd"]).strip(),
                    bnnm=str(row["bnnm"]).strip(),
                    useyn=str(row["useyn"]).strip(),
                )
                result = insert_bank(cur, bank, suffix=str(index))
                if result["result"] == "success":
                    success_count += 1
                else:
                    fail_count += 1
                    errors.append(f"{index + 2}행 : {result['message']}")
            except Exception as row_error:
                fail_count += 1
                errors.append(f"{index + 2}행 오류 : {str(row_error)}")

        conn.commit()
        return {
            "result": "success",
            "message": f"업로드 완료 (성공:{success_count}, 실패:{fail_count})",
            "errors": errors,
        }
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()
