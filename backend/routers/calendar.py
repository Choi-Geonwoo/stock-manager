"""배당 달력 관련 HTTP 요청을 처리하는 API 라우트를 제공한다."""

from fastapi import APIRouter, HTTPException

from database import get_conn
from sql.calendar_sql import SELECT_CALENDAR

router = APIRouter()


@router.get("/calendar/{yyyymm}")
def get_calendar(
    yyyymm: str
):
    """YYYYMM 형식의 연월에 해당하는 배당 일정을 조회한다.

    Args:
        yyyymm: 조회할 연월 (예: 202601)
    """

    conn = get_conn()

    try:
        with conn.cursor() as cur:

            cur.execute(
                SELECT_CALENDAR,
                (f"{yyyymm}%",)
            )

            rows = cur.fetchall()

            return {
                "data": rows,
                "total": len(rows)
            }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    finally:
        conn.close()