"""국가 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

import pandas as pd
from fastapi import APIRouter, UploadFile, File
from fastapi import HTTPException, status

from database import get_conn
from schemas import NationCreate
from utils.date_util import DateTimeUtil
from utils.utils import clean_filter
from sql.nation_sql import (
    INSERT_NATION,
    SELECT_NATIONS,
    DELETE_NATION,
    RESET_NATION,
    COUNT_NATION
)
from utils.reference_data import insert_unique_master_data

router = APIRouter()


def insert_nation(
    cur,
    data: NationCreate,
    suffix: str = ""
):
    """국가 코드를 중복 검사해 등록하며, 업로드 행 번호로 생성 키를 구분한다."""
    custom_key = (
        DateTimeUtil
        .generate_custom_key()
    )

    if suffix:
        custom_key = (
            f"{custom_key}_{suffix}"
        )

    return insert_unique_master_data(
        cur,
        key=custom_key,
        code=data.ntncd,
        name=data.ntnnm,
        useyn=data.useyn,
        count_query=COUNT_NATION,
        insert_query=INSERT_NATION,
    )


@router.get("/nation")
def get_nations(
    ntncd: str = "",
    ntnnm: str = "",
    useyn: str = ""
):
    """국가 코드·명·사용 여부 조건으로 국가 목록을 조회한다."""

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

        cur.execute(
            SELECT_NATIONS,
            params
        )

        return cur.fetchall()

    finally:

        cur.close()
        conn.close()


@router.post("/nation")
def create_nation(
    data: NationCreate
):
    """국가 정보를 등록하고 중복 코드 오류를 반환한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        result = insert_nation(
            cur,
            data
        )

        if (
            result["result"]
            != "success"
        ):
            conn.rollback()

            raise HTTPException(
                status_code=
                    status
                    .HTTP_400_BAD_REQUEST,
                detail=
                    result["message"]
            )

        conn.commit()

        return {
            "result": "success",
            "message": "등록완료"
        }

    except HTTPException as he:
        raise he

    except Exception as e:

        conn.rollback()

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    finally:

        cur.close()
        conn.close()


@router.delete("/nation/{id}")
def delete_nation(
    id: str
):
    """식별자에 해당하는 국가 정보를 삭제한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            DELETE_NATION,
            (id,)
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


@router.delete("/nation/reset")
def reset_nation():
    """국가 기준정보를 전체 초기화한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            RESET_NATION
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


@router.post(
    "/nation/excel/upload"
)
async def upload_nation_excel(
    file: UploadFile = File(...)
):
    """필수 열을 확인하고 국가 정보를 엑셀에서 중복 검사해 등록한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        df = pd.read_excel(
            file.file
        )

        required_columns = [
            "ntninfono",
            "ntncd",
            "ntnnm",
            "useyn"
        ]

        for col in required_columns:

            if (
                col
                not in df.columns
            ):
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

                nation = (
                    NationCreate(
                        ntninfono=str(
                            row["ntninfono"]
                        ).strip(),
                        ntncd=str(
                            row["ntncd"]
                        ).strip(),
                        ntnnm=str(
                            row["ntnnm"]
                        ).strip(),
                        useyn=str(
                            row["useyn"]
                        ).strip()
                    )
                )

                result = (
                    insert_nation(
                        cur,
                        nation,
                        suffix=str(idx)
                    )
                )

                if (
                    result["result"]
                    == "success"
                ):
                    success_count += 1

                else:
                    fail_count += 1

                    errors.append(
                        f"{idx + 2}행: "
                        f"{result['message']}"
                    )

            except Exception as row_error:

                fail_count += 1

                errors.append(
                    f"{idx + 2}행 오류: "
                    f"{str(row_error)}"
                )

        conn.commit()

        return {
            "result": "success",
            "message":
                f"업로드 완료 "
                f"(성공: {success_count}, "
                f"실패: {fail_count})",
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