"""항목·상품 카테고리 API 라우터를 제공한다."""

from fastapi import APIRouter, Query

from schemas import ItemCategoryCreate, ItemCategoryResponse, ItemCategoryUpdate
from services import item_category_service

router = APIRouter(prefix="/item-categories", tags=["Item Categories"])


@router.get("", response_model=list[ItemCategoryResponse])
async def get_item_categories(
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    cat_cd: str = "",
    cat_nm: str = "",
    useyn: str = "",
):
    """항목·상품 카테고리 목록을 조회한다."""
    return item_category_service.get_item_categories(page, size, cat_cd, cat_nm, useyn)


@router.get("/{itemCat_no}", response_model=ItemCategoryResponse)
async def get_item_category(itemCat_no: str):
    """단일 항목·상품 카테고리를 조회한다."""
    return item_category_service.get_item_category(itemCat_no)


@router.post("", response_model=ItemCategoryResponse)
async def create_item_category(data: ItemCategoryCreate):
    """항목·상품 카테고리를 등록한다."""
    return item_category_service.create_item_category(data)


@router.put("/{itemCat_no}", response_model=ItemCategoryResponse)
async def update_item_category(itemCat_no: str, data: ItemCategoryUpdate):
    """항목·상품 카테고리를 수정한다."""
    return item_category_service.update_item_category(itemCat_no, data)


@router.delete("/{itemCat_no}")
async def delete_item_category(itemCat_no: str):
    """항목·상품 카테고리를 삭제한다."""
    return item_category_service.delete_item_category(itemCat_no)
