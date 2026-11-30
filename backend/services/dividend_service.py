"""배당 내역의 업무 로직을 제공한다."""

import logging
import os
import uuid
from datetime import datetime
from typing import Optional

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
from sql.fileinfo_sql import COUNT_FILEINFO, INSERT_FILEINFO, UPDATE_FILEINFO
from utils.utils import clean_filter

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
logger = logging.getLogger("stock_manager.dividend")


def _normalize_date(value: Optional[str]) -> str:
    """날짜 입력에서 구분자를 제거해 DB 저장 형식으로 정규화한다."""
    if value is None:
        return ""
    return str(value).replace("-", "").replace("/", "")


def upload_file(
    dlngymd: str,
    alctndlngdsctn_no: str,
    file_content: bytes | None = None,
    original_filename: Optional[str] = None,
    filenm: Optional[str] = None,
):
    """배당 첨부 파일을 저장하고 파일 정보를 등록하거나 갱신한다."""
    file_path = None
    filename_to_save = None
    normalized_date = _normalize_date(dlngymd)

    if file_content is not None and original_filename:
        folder = os.path.join(UPLOAD_DIR, normalized_date[:4], normalized_date[4:6])
        os.makedirs(folder, exist_ok=True)
        safe_filename = os.path.basename(original_filename)
        file_path = os.path.join(folder, safe_filename)
        with open(file_path, "wb") as saved_file:
            saved_file.write(file_content)
        filename_to_save = safe_filename

    if not filename_to_save and filenm:
        filename_to_save = os.path.basename(filenm)

    conn = get_conn()
    cur = conn.cursor()
    try:
        if not filename_to_save:
            return {"result": "success", "message": "파일 없음, 정보만 유지"}

        cur.execute(COUNT_FILEINFO, (alctndlngdsctn_no,))
        row = cur.fetchone()
        exists = (
            row.get("count", 0) > 0 if isinstance(row, dict) else row[0] > 0
        ) if row else False

        if exists:
            cur.execute(
                UPDATE_FILEINFO,
                (filename_to_save, file_path, alctndlngdsctn_no),
            )
        else:
            cur.execute(
                INSERT_FILEINFO,
                (
                    str(uuid.uuid4()),
                    alctndlngdsctn_no,
                    filename_to_save,
                    file_path,
                ),
            )

        conn.commit()
        return {"result": "success", "filename": filename_to_save, "path": file_path}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": f"DB 처리 실패: {str(error)}"}
    finally:
        cur.close()
        conn.close()


def get_dividends(
    page: int = 1,
    size: int = 10,
    year: str = "",
    month: str = "",
    bank: str = "",
    stock: str = "",
):
    """필터 조건과 페이지 정보로 배당 내역을 조회한다."""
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
        cur.execute(COUNT_TOTAL_DIVIDENDS, params)
        total = cur.fetchone()["count"]
        offset = (page - 1) * size
        cur.execute(SELECT_DIVIDENDS, (*params, size, offset))
        return {"data": cur.fetchall(), "total": total, "page": page, "size": size}
    except Exception:
        logger.exception("배당 조회 오류")
        return {"data": [], "total": 0, "page": page, "size": size}
    finally:
        cur.close()
        conn.close()


def create_dividend(data: DividendCreate):
    """배당 내역을 등록한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        custom_key = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
        cur.execute(COUNT_DIVIDEND, (custom_key,))
        if cur.fetchone()["count"] > 0:
            return {"result": "fail", "message": "이미 존재"}

        cur.execute(
            INSERT_DIVIDEND,
            (
                custom_key,
                data.bncd,
                data.stcktea,
                _normalize_date(data.dlngymd),
                data.dlngamt,
                data.dvdnd,
                data.filenm or "",
            ),
        )
        conn.commit()
        return {
            "result": "success",
            "message": "등록완료",
            "alctndlngdsctn_no": custom_key,
        }
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def update_dividend(data: DividendUpdate):
    """배당 내역과 첨부 정보를 수정한다."""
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
                data.alctndlngdsctn_no,
            ),
        )
        conn.commit()
        return {"result": "success", "message": "수정완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def delete_dividend(dividend_id: str):
    """식별자에 해당하는 배당 내역을 삭제한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(DELETE_DIVIDEND, (dividend_id,))
        conn.commit()
        return {"result": "삭제완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def reset_dividend():
    """배당 내역을 전체 초기화한다."""
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute(RESET_DIVIDEND)
        conn.commit()
        return {"result": "초기화완료"}
    except Exception as error:
        conn.rollback()
        return {"result": "error", "message": str(error)}
    finally:
        cur.close()
        conn.close()


def get_dividend_monthly(
    year: str = "",
    month: str = "",
    bank: str = "",
    stock: str = "",
):
    """연도·월·은행·종목 조건으로 월별 거래금액을 조회한다."""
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
        cur.execute(SELECT_MONTHLY, params)
        return {"data": cur.fetchall()}
    except Exception:
        logger.exception("월별 차트 조회 오류")
        return {"data": []}
    finally:
        cur.close()
        conn.close()
