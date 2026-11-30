"""OpenDART 자료의 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter

from services.dart_financials_service import get_dart_financials

router = APIRouter()


@router.get("/dart/financials")
def read_dart_financials(
    stock_code: str,
    year: int | None = None,
    reprt_code: str = "11011",
):
    """사업연도·보고서 기준으로 배당 및 주요 재무 계정을 조회한다."""
    return get_dart_financials(stock_code, year, reprt_code)
