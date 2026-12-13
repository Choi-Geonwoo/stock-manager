"""거래 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from typing import Optional

from fastapi import APIRouter

from schemas import TradeCreate, TradeUpdate
from . import trade_service

router = APIRouter()


@router.get("/trade")
def get_trades(page: int = 1, size: int = 10):
    """거래 내역과 전체 건수를 페이지 단위로 조회한다."""
    return trade_service.get_trades(page, size)


@router.post("/trade")
def create_trade(data: TradeCreate):
    """거래 내역을 등록한다."""
    return trade_service.create_trade(data)


@router.post("/trade/batch")
def create_trades(rows: list[TradeCreate]):
    return trade_service.create_trades(rows)


@router.put("/trade")
def update_trade(data: TradeUpdate):
    """거래 내역을 수정한다."""
    return trade_service.update_trade(data)


@router.delete("/trade/{id}")
def delete_trade(id: str):
    """거래 내역을 삭제한다."""
    return trade_service.delete_trade(id)


@router.delete("/trade/reset")
def reset_trade():
    """거래 내역을 전체 초기화한다."""
    return trade_service.reset_trade()


@router.get("/trade/search")
def search_trades(
    page: int = 1,
    size: int = 10,
    startDate: Optional[str] = None,
    endDate: Optional[str] = None,
    bncd: Optional[str] = None,
    stcktea: Optional[str] = None,
    stcknm: Optional[str] = None,
    clsf: Optional[str] = None,
    byngyn: Optional[str] = None,
):
    """조건에 맞는 거래 내역을 검색한다."""
    return trade_service.search_trades(
        page, size, startDate, endDate, bncd, stcktea, stcknm, clsf, byngyn
    )
