"""주식 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter

from schemas import StockCreate, StockUpdate
from services import stock_service

router = APIRouter()


@router.get("/stock")
def get_stocks(
    page: int = 1,
    size: int = 10,
    ntncd: str = "",
    stcktea: str = "",
    alctn: str = "",
    stcknm: str = "",
    useyn: str = "",
):
    """검색 조건과 페이지 정보로 종목 목록을 조회한다."""
    return stock_service.get_stocks(page, size, ntncd, stcktea, alctn, stcknm, useyn)


@router.post("/stock")
def create_stock(data: StockCreate):
    """종목을 등록한다."""
    return stock_service.create_stock(data)


@router.put("/stock/{id}")
def update_stock(id: str, data: StockUpdate):
    """종목 정보를 수정한다."""
    return stock_service.update_stock(id, data)


@router.delete("/stock/{id}")
def delete_stock(id: str):
    """종목을 삭제한다."""
    return stock_service.delete_stock(id)


@router.delete("/stock/reset")
def reset_stock():
    """주식 기준정보를 전체 초기화한다."""
    return stock_service.reset_stock()
