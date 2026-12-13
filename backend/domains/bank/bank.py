"""은행·증권 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter, File, UploadFile

from schemas import BankCreate
from . import bank_service

router = APIRouter()


@router.post("/bank")
def create_bank(data: BankCreate):
    """은행 정보를 등록한다."""
    return bank_service.create_bank(data)


@router.get("/bank")
def get_banks():
    """은행·증권 목록을 조회한다."""
    return bank_service.get_banks()


@router.get("/bank/search")
def search_bank(
    field: str = "",
    keyword: str = "",
    bncd: str = "",
    bnnm: str = "",
    useyn: str = "",
):
    """검색 조건에 맞는 은행·증권을 조회한다."""
    return bank_service.search_bank(field, keyword, bncd, bnnm, useyn)


@router.delete("/bank/{bank_id}")
def delete_bank(bank_id: str):
    """식별자로 은행·증권 항목을 삭제한다."""
    return bank_service.delete_bank(bank_id)


@router.delete("/bank/reset")
def reset_bank():
    """은행·증권 목록을 초기화한다."""
    return bank_service.reset_bank()


@router.post("/bank/excel/upload")
async def upload_bank_excel(file: UploadFile = File(...)):
    """엑셀 파일에서 은행·증권 정보를 등록한다."""
    return bank_service.upload_bank_excel(file.file)


@router.put("/bank/{record_id}")
def update_bank(record_id: str, data: BankCreate):
    return bank_service.update_bank(record_id, data)
