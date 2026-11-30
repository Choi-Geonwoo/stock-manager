"""잔고 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter

from services.balance_service import get_balance as fetch_balance

router = APIRouter()


@router.get("/balance")
def get_balance():
    """보유 종목별 잔고를 조회한다."""
    return fetch_balance()
