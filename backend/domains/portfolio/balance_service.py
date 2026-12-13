"""잔고 조회 업무 로직을 제공한다."""

from database import database_connection
from .balance_sql import SELECT_BALANCE


def get_balance():
    """보유 종목별 잔고, 원가, 평가액과 배당을 조회한다."""
    with database_connection() as (_, cur):
        cur.execute(SELECT_BALANCE)
        return cur.fetchall()
