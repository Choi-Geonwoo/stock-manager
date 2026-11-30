"""배당 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from typing import Optional

from fastapi import APIRouter, File, Form, UploadFile

from schemas import DividendCreate, DividendUpdate
from services import dividend_service

router = APIRouter()


@router.post("/dividend/upload")
async def upload_file(
    dlngymd: str = Form(...),
    alctndlngdsctn_no: str = Form(...),
    file: Optional[UploadFile] = File(None),
    filenm: Optional[str] = Form(None),
):
    """배당 첨부 파일과 파일 정보를 처리한다."""
    file_content = await file.read() if file and file.filename else None
    original_filename = file.filename if file and file.filename else None
    return dividend_service.upload_file(
        dlngymd,
        alctndlngdsctn_no,
        file_content,
        original_filename,
        filenm,
    )


@router.get("/dividend")
def get_dividends(
    page: int = 1,
    size: int = 10,
    year: str = "",
    month: str = "",
    bank: str = "",
    stock: str = "",
):
    """필터 조건과 페이지 정보로 배당 내역을 조회한다."""
    return dividend_service.get_dividends(page, size, year, month, bank, stock)


@router.post("/dividend")
def create_dividend(data: DividendCreate):
    """배당 내역을 등록한다."""
    return dividend_service.create_dividend(data)


@router.put("/dividend/update")
def update_dividend(data: DividendUpdate):
    """배당 내역을 수정한다."""
    return dividend_service.update_dividend(data)


@router.delete("/dividend/{id}")
def delete_dividend(id: str):
    """배당 내역을 삭제한다."""
    return dividend_service.delete_dividend(id)


@router.delete("/dividend/reset")
def reset_dividend():
    """배당 내역을 전체 초기화한다."""
    return dividend_service.reset_dividend()


@router.get("/dividend/monthly")
def get_dividend_monthly(
    year: str = "",
    month: str = "",
    bank: str = "",
    stock: str = "",
):
    """조건에 맞는 월별 거래금액을 조회한다."""
    return dividend_service.get_dividend_monthly(year, month, bank, stock)
