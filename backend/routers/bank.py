"""은행·증권 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

import pandas as pd

from datetime import datetime
from fastapi import APIRouter, UploadFile, File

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
from utils.utils import clean_filter

router = APIRouter()


def insert_bank(cur, data: BankCreate, suffix: str = ""):
    """은행 코드를 중복 검사해 등록하며, 업로드 행 번호로 생성 키를 구분한다."""

    custom_key = datetime.now().strftime(
        "%Y%m%d_%H%M%S_%f"
    )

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


@router.post("/bank")
def create_bank(data: BankCreate):
    """은행 정보를 단건 등록하고 중복·DB 오류를 결과로 반환한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        result = insert_bank(
            cur,
            data
        )

        if result["result"] != "success":
            conn.rollback()
            return result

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


@router.get("/bank")
def get_banks():
    """삭제되지 않은 은행·증권 목록을 조회한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            SELECT_BANKS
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


@router.get("/bank/search")
def search_bank(
    field: str = "",
    keyword: str = "",
    bncd: str = "",
    bnnm: str = "",
    useyn: str = ""
):
    """코드·이름·사용 여부와 선택 키워드로 은행·증권을 검색한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        sql = SEARCH_BANK
        params = []

        if bncd:
            sql += """
                AND bncd ILIKE %s
            """
            params.append(f"%{bncd}%")

        if bnnm:
            sql += """
                AND bnnm ILIKE %s
            """
            params.append(f"%{bnnm}%")

        if useyn:
            sql += """
                AND useyn = %s
            """
            params.append(useyn)

        if keyword and not (bncd or bnnm):

            if field == "bncd":

                sql += """
                    AND bncd ILIKE %s
                """

                params.append(
                    f"%{keyword}%"
                )

            elif field == "bnnm":

                sql += """
                    AND bnnm ILIKE %s
                """

                params.append(
                    f"%{keyword}%"
                )

            else:

                sql += """
                    AND (
                        bncd ILIKE %s
                        OR bnnm ILIKE %s
                    )
                """

                params.extend([
                    f"%{keyword}%",
                    f"%{keyword}%"
                ])

        cur.execute(
            sql,
            params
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


@router.delete("/bank/{bank_id}")
def delete_bank(bank_id: str):
    """식별자로 은행·증권 항목을 삭제한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            DELETE_BANK,
            (bank_id,)
        )

        conn.commit()

        return {
            "result": "success",
            "message": "삭제완료"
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


@router.delete("/bank/reset")
def reset_bank():
    """은행·증권 목록을 초기화한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            RESET_BANK
        )

        conn.commit()

        return {
            "result": "success",
            "message": "초기화완료"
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


@router.post("/bank/excel/upload")
async def upload_bank_excel(
    file: UploadFile = File(...)
):
    """필수 열과 중복 코드를 확인하며 은행 정보를 엑셀에서 등록한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        df = pd.read_excel(
            file.file
        )

        required_columns = [
            "bninfr_no",
            "bncd",
            "bnnm",
            "useyn"
        ]

        for col in required_columns:

            if col not in df.columns:
                raise Exception(
                    f"{col} 컬럼이 없습니다."
                )

        rows = df.to_dict(
            orient="records"
        )

        success_count = 0
        fail_count = 0
        errors = []

        for idx, row in enumerate(rows):

            try:

                bank = BankCreate(
                    bninfr_no=str(
                        row["bninfr_no"]
                    ).strip(),
                    bncd=str(
                        row["bncd"]
                    ).strip(),
                    bnnm=str(
                        row["bnnm"]
                    ).strip(),
                    useyn=str(
                        row["useyn"]
                    ).strip()
                )

                result = insert_bank(
                    cur,
                    bank,
                    suffix=str(idx)
                )

                if result["result"] == "success":

                    success_count += 1

                else:

                    fail_count += 1

                    errors.append(
                        f"{idx + 2}행 : {result['message']}"
                    )

            except Exception as row_error:

                fail_count += 1

                errors.append(
                    f"{idx + 2}행 오류 : {str(row_error)}"
                )

        conn.commit()

        return {
            "result": "success",
            "message":
                f"업로드 완료 (성공:{success_count}, 실패:{fail_count})",
            "errors": errors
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