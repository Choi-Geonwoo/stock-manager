"""배당 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form
from database import get_conn
from schemas import DividendCreate, DividendUpdate
from sql.dividend_sql import (
    COUNT_DIVIDEND,
    COUNT_TOTAL_DIVIDENDS,
    DELETE_DIVIDEND,
    INSERT_DIVIDEND,
    RESET_DIVIDEND,
    SELECT_DIVIDENDS,
    SELECT_MONTHLY,
    UPDATE_DIVIDEND,
)
from sql.fileinfo_sql import COUNT_FILEINFO, UPDATE_FILEINFO, INSERT_FILEINFO

from datetime import datetime
from utils.utils import clean_filter
import os
import uuid

router = APIRouter()

UPLOAD_DIR = "uploads"

os.makedirs(
    UPLOAD_DIR,
    exist_ok=True
)


def _normalize_date(value: Optional[str]) -> str:
    """날짜 입력에서 구분자를 제거해 DB 저장 형식으로 정규화한다."""
    if value is None:
        return ""
    return str(value).replace("-", "").replace("/", "")


@router.post("/dividend/upload")
async def upload_file(
    dlngymd: str = Form(...),
    alctndlngdsctn_no: str = Form(...),
    file: Optional[UploadFile] = File(None),
    filenm: Optional[str] = Form(None), 
):
    """배당 첨부 파일을 저장하고 파일 정보를 등록하거나 갱신한다."""
    file_path = None
    filename_to_save = None

    normalized_date = _normalize_date(dlngymd)

    if file and file.filename:
        folder = os.path.join(
            UPLOAD_DIR,
            normalized_date[:4],
            normalized_date[4:6],
        )
        os.makedirs(folder, exist_ok=True)
        safe_filename = os.path.basename(file.filename)
        file_path = os.path.join(folder, safe_filename)
        
        with open(file_path, "wb") as f:
            f.write(await file.read())
        
        filename_to_save = safe_filename

    if not filename_to_save and filenm:
        filename_to_save = os.path.basename(filenm)

    conn = get_conn()
    cur = conn.cursor()
    
    try:
        # 요청에 첨부 정보가 없으면 기존 파일 레코드를 덮어쓰지 않는다.
        if not filename_to_save:
            return {"result": "success", "message": "파일 없음, 정보만 유지"}

        cur.execute(COUNT_FILEINFO, (alctndlngdsctn_no,))
        row = cur.fetchone()
        exists = (row.get("count", 0) > 0 if isinstance(row, dict) else row[0] > 0) if row else False

        if exists:
            cur.execute(UPDATE_FILEINFO, (filename_to_save, file_path, alctndlngdsctn_no))
        else:
            new_uuid = str(uuid.uuid4())
            cur.execute(INSERT_FILEINFO, (new_uuid, alctndlngdsctn_no, filename_to_save, file_path))
            
        conn.commit()
        return {"result": "success", "filename": filename_to_save, "path": file_path}
        
    except Exception as e:
        conn.rollback()
        return {"result": "error", "message": f"DB 처리 실패: {str(e)}"}
    finally:
        cur.close()
        conn.close()


@router.get("/dividend")
def get_dividends(
    page: int = 1,
    size: int = 10,
    year: str = "",
    month: str = "",
    bank: str = "",
    stock: str = ""
):
    """필터 조건과 페이지 정보로 배당 내역을 조회한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:
        print(f"DEBUG: year={year}, month={month}, bank={bank}, stock={stock}")
        params = (
            clean_filter(year),
            clean_filter(year),
            clean_filter(month),
            clean_filter(month),
            clean_filter(bank),
            clean_filter(bank),
            clean_filter(stock),
            clean_filter(stock),
        )
        print(f"DEBUG: params={params}")
        cur.execute(
            COUNT_TOTAL_DIVIDENDS,
            params
        )

        total = cur.fetchone()["count"]

        offset = (page - 1) * size

        cur.execute(
            SELECT_DIVIDENDS,
            (
                *params,
                size,
                offset
            )
        )

        rows = cur.fetchall()

        return {
            "data": rows,
            "total": total,
            "page": page,
            "size": size
        }

    except Exception as e:

        print("배당 조회 오류 :", e)

        return {
            "data": [],
            "total": 0,
            "page": page,
            "size": size
        }

    finally:

        cur.close()
        conn.close()


@router.post("/dividend")
def create_dividend(
    data: DividendCreate
):
    """배당 내역을 등록하고 새 식별자를 반환한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        custom_key = (
            datetime.now()
            .strftime(
                "%Y%m%d_%H%M%S_%f"
            )
        )

        cur.execute(
            COUNT_DIVIDEND,
            (custom_key,)
        )

        if cur.fetchone()["count"] > 0:

            return {
                "result": "fail",
                "message": "이미 존재"
            }

        cur.execute(
            INSERT_DIVIDEND,
            (
                custom_key,
                data.bncd,
                data.stcktea,
                _normalize_date(data.dlngymd),
                data.dlngamt,
                data.dvdnd,
                data.filenm or ""
            )
        )

        conn.commit()

        return {
            "result": "success",
            "message": "등록완료",
            "alctndlngdsctn_no": custom_key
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


@router.put("/dividend/update")
def update_dividend(
    data: DividendUpdate
):
    """식별자에 해당하는 배당 내역과 첨부 정보를 수정한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            UPDATE_DIVIDEND,
            (
                data.bncd,
                data.stcktea,
                _normalize_date(data.dlngymd),
                data.dlngamt,
                data.dvdnd,
                data.filenm or "",
                data.alctndlngdsctn_no
            )
        )

        conn.commit()

        return {
            "result": "success",
            "message": "수정완료"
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


@router.delete("/dividend/{id}")
def delete_dividend(
    id: str
):
    """식별자에 해당하는 배당 내역을 삭제한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            DELETE_DIVIDEND,
            (id,)
        )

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


@router.delete("/dividend/reset")
def reset_dividend():
    """배당 내역을 전체 초기화한다."""

    conn = get_conn()
    cur = conn.cursor()

    try:

        cur.execute(
            RESET_DIVIDEND
        )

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




@router.get("/dividend/monthly")
def get_dividend_monthly(
    year: str = "",
    month: str = "",
    bank: str = "",
    stock: str = ""
):
    """연도·월·은행·종목 조건으로 월별 배당 데이터를 조회한다."""
    conn = get_conn()
    cur = conn.cursor()

    try:
        params = (
            clean_filter(year),
            clean_filter(year),
            clean_filter(month),
            clean_filter(month),
            clean_filter(bank),
            clean_filter(bank),
            clean_filter(stock),
            clean_filter(stock),
        )

        cur.execute(
            SELECT_MONTHLY,
            params
        )

        rows = cur.fetchall()

        return {
            "data": rows
        }

    except Exception as e:
        print("월별 차트 조회 오류 :", e)

        return {
            "data": []
        }

    finally:
        cur.close()
        conn.close()