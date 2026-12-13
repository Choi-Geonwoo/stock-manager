"""기관별 자산 입력 API 라우트를 제공한다."""

from fastapi import APIRouter, Query

from schemas import (
    UserInstitutionInputBatchItem,
    UserInstitutionInputCreate,
    UserInstitutionInputResponse,
    UserInstitutionInputUpdate,
)
from . import user_institution_input_service

router = APIRouter(prefix="/user-institution-inputs", tags=["User Institution Inputs"])


@router.get("", response_model=list[UserInstitutionInputResponse])
async def get_user_institution_inputs(
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    bninfr_no: str = "",
    item_cat_no: str = "",
):
    """자산 입력 목록을 조회한다."""
    return user_institution_input_service.get_user_institution_inputs(
        page, size, bninfr_no, item_cat_no
    )


@router.get("/by-institution/{bninfr_no}", response_model=list[UserInstitutionInputResponse])
async def get_inputs_by_institution(bninfr_no: str):
    """특정 기관의 자산 입력 목록을 조회한다."""
    return user_institution_input_service.get_inputs_by_institution(bninfr_no)


@router.get("/snapshots", response_model=list[UserInstitutionInputResponse])
async def get_all_input_snapshots():
    """날짜별 자산 스냅샷 표시를 위해 전체 입력을 조회한다."""
    return user_institution_input_service.get_all_input_snapshots()


@router.get("/by-category/{item_cat_no}", response_model=list[UserInstitutionInputResponse])
async def get_inputs_by_category(item_cat_no: str):
    """특정 카테고리의 자산 입력 목록을 조회한다."""
    return user_institution_input_service.get_inputs_by_category(item_cat_no)


@router.get("/summary")
def get_imported_summary():
    """통합 시트 원본을 기간 순서대로 반환한다."""
    return user_institution_input_service.get_imported_summary()


@router.get("/{input_no}", response_model=UserInstitutionInputResponse)
async def get_user_institution_input(input_no: str):
    """단일 자산 입력을 조회한다."""
    return user_institution_input_service.get_user_institution_input(input_no)


@router.post("", response_model=UserInstitutionInputResponse)
async def create_user_institution_input(data: UserInstitutionInputCreate):
    """자산 입력을 등록한다."""
    return user_institution_input_service.create_user_institution_input(data)


@router.post("/batch", response_model=list[UserInstitutionInputResponse])
async def save_user_institution_inputs(data: list[UserInstitutionInputBatchItem]):
    """자산 입력을 일괄 등록하거나 수정한다."""
    return user_institution_input_service.save_user_institution_inputs(data)


@router.put("/{input_no}", response_model=UserInstitutionInputResponse)
async def update_user_institution_input(
    input_no: str,
    data: UserInstitutionInputUpdate,
):
    """자산 입력을 수정한다."""
    return user_institution_input_service.update_user_institution_input(input_no, data)


@router.delete("/{input_no}")
async def delete_user_institution_input(input_no: str):
    """자산 입력을 삭제한다."""
    return user_institution_input_service.delete_user_institution_input(input_no)
