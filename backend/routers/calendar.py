"""배당 달력 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter

from services.calendar_service import get_calendar as fetch_calendar

router = APIRouter()


@router.get("/calendar/{yyyymm}")
def get_calendar(yyyymm: str):
    """연월에 해당하는 배당 일정을 조회한다."""
    return fetch_calendar(yyyymm)
