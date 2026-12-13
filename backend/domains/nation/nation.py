"""국가 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter, File, UploadFile

from schemas import NationCreate
from . import nation_service

router = APIRouter()


@router.get("/nation")
def get_nations(ntncd: str = "", ntnnm: str = "", useyn: str = ""):
    """국가 코드·명·사용 여부 조건으로 국가 목록을 조회한다."""
    return nation_service.get_nations(ntncd, ntnnm, useyn)


@router.post("/nation")
def create_nation(data: NationCreate):
    """국가 정보를 등록한다."""
    return nation_service.create_nation(data)


@router.delete("/nation/{id}")
def delete_nation(id: str):
    """식별자에 해당하는 국가 정보를 삭제한다."""
    return nation_service.delete_nation(id)


@router.delete("/nation/reset")
def reset_nation():
    """국가 기준정보를 전체 초기화한다."""
    return nation_service.reset_nation()


@router.post("/nation/excel/upload")
async def upload_nation_excel(file: UploadFile = File(...)):
    """엑셀 파일에서 국가 정보를 등록한다."""
    return nation_service.upload_nation_excel(file.file)


@router.put("/nation/{record_id}")
def update_nation(record_id: str, data: NationCreate):
    return nation_service.update_nation(record_id, data)
