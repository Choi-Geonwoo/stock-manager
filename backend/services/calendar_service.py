"""배당 달력 조회 업무 로직을 제공한다."""

from fastapi import HTTPException

from database import get_conn
from sql.calendar_sql import SELECT_CALENDAR


def get_calendar(yyyymm: str):
    """YYYYMM 형식의 연월에 해당하는 배당 일정을 조회한다."""
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute(SELECT_CALENDAR, (f"{yyyymm}%",))
            rows = cur.fetchall()
            return {"data": rows, "total": len(rows)}
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    finally:
        conn.close()
