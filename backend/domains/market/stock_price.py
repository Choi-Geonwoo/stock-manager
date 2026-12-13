"""주가·환율 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from . import stock_price_service

router = APIRouter()


class StockPriceScheduleRequest(BaseModel):
    """주가 자동 갱신 주기 설정을 전달한다."""

    schedule_type: Literal["HOURLY_INTERVAL", "DAILY"]
    interval_hours: int = Field(5, ge=1, le=12)
    run_hour: int = Field(0, ge=0, le=23)
    run_minute: int = Field(55, ge=0, le=59)


class ScheduleSettings(StockPriceScheduleRequest):
    enabled: bool = True


@router.get("/stock-price/schedules")
def list_schedules():
    return stock_price_service.list_stock_price_schedules()


@router.post("/stock-price/schedules", status_code=201)
def create_schedule(request: ScheduleSettings):
    return stock_price_service.write_stock_price_schedule(request)


@router.put("/stock-price/schedules/{schedule_id}")
def edit_schedule(schedule_id: int, request: ScheduleSettings):
    return stock_price_service.write_stock_price_schedule(request, schedule_id)


@router.delete("/stock-price/schedules/{schedule_id}")
def delete_schedule(schedule_id: int):
    return stock_price_service.delete_stock_price_schedule(schedule_id)


@router.get("/stock-price/schedule")
def read_stock_price_schedule():
    """저장된 주가 자동 실행 주기를 반환한다."""
    return stock_price_service.get_stock_price_schedule() or {}


@router.put("/stock-price/schedule")
def update_stock_price_schedule(request: StockPriceScheduleRequest):
    """주가 자동 갱신 주기를 저장한다."""
    return stock_price_service.save_stock_price_schedule(
        request.schedule_type,
        request.interval_hours,
        request.run_hour,
        request.run_minute,
    )


@router.get("/stock-price")
def get_stock_prices(
    page: int = 1,
    size: int = 10,
    start_date: str = "",
    end_date: str = "",
    ntncd: str = "",
    stcknm: str = "",
):
    """기간·국가·종목 조건으로 주가를 조회한다."""
    return stock_price_service.get_stock_prices(
        page, size, start_date, end_date, ntncd, stcknm
    )


@router.post("/stock-price/sync")
def sync_stock_prices():
    """등록된 종목의 최신 시세를 조회해 저장한다."""
    return stock_price_service.sync_stock_prices()


@router.get("/exchange-rate/latest")
def get_latest_exchange_rate(base: str = "USD", target: str = "KRW"):
    """최신 환율을 조회한다."""
    return stock_price_service.get_latest_exchange_rate(base, target)


@router.get("/exchange-rate/history")
def get_exchange_rate_history(
    base: str = "USD",
    target: str = "KRW",
    page: int = 1,
    size: int = 10,
    start_date: str = "",
    end_date: str = "",
):
    """환율 이력을 조회한다."""
    return stock_price_service.get_exchange_rate_history(
        base, target, page, size, start_date, end_date
    )


@router.post("/exchange-rate/sync")
def sync_exchange_rate(base: str = "USD", target: str = "KRW"):
    """환율을 조회해 저장한다."""
    return stock_price_service.sync_exchange_rate(base, target)
