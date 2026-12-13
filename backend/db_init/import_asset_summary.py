"""2026년 통합 시트의 월별 원본을 검증한다. --apply 사용 시에만 확정한다."""
import argparse
from datetime import date
from pathlib import Path

from openpyxl import load_workbook
from psycopg2.extras import Json, execute_values

from database import database_connection
from db_init.asset_summary import CREATE_ASSET_SUMMARY


def extract():
    path = Path(__file__).resolve().parents[1] / "tests" / "통합자산_2026년.xlsx"
    book = load_workbook(path, read_only=True, data_only=True)
    try:
        rows = list(book["통합"].iter_rows(min_row=2, max_col=14, values_only=True))
    finally:
        book.close()
    banks = rows[0][1:11]
    if len(set(banks)) != 10 or rows[0][11:] != ("합계", "증감", "증감률"):
        raise ValueError("통합 시트 열 구성이 변경되었습니다.")
    records = []
    for row in rows[1:]:
        if not any(row) or row[0].year == 2022:
            continue
        period = row[0].date()
        total, delta, rate = row[11:]
        if total != int(total):
            raise ValueError(period)
        if records:
            previous = records[-1][2]
            if total - previous != delta or abs(delta / previous - rate) > 1e-8:
                raise ValueError(f"{period} 증감 검증 실패")
        elif delta == "-":
            delta = None
        records.append((period, dict(zip(banks, row[1:11])), int(total), delta, rate))
    if [r[0] for r in records] != [
        date(y, m, 1) for y in (2024, 2025, 2026) for m in range(1, 13)
    ]:
        raise ValueError("통합 시트 기간 확인 필요")
    return records


def run(apply):
    rows = extract()
    with database_connection() as (conn, cur):
        cur.execute(CREATE_ASSET_SUMMARY)
        execute_values(cur, """
            INSERT INTO asset_summary_import
                (period, institutions, total, change_amount, change_rate)
            VALUES %s ON CONFLICT (period) DO NOTHING
        """, [(period, Json(banks), *values) for period, banks, *values in rows])
        print("inserted", cur.rowcount)
        cur.execute("""SELECT period, institutions, total, change_amount, change_rate
                       FROM asset_summary_import WHERE period = ANY(%s) ORDER BY period""",
                    ([r[0] for r in rows],))
        if [tuple(row.values()) for row in cur.fetchall()] != rows:
            raise ValueError("기존 기록과 원본이 다릅니다.")
        if apply:
            conn.commit()
        else:
            conn.rollback()
        print("verified", len(rows), "commit" if apply else "rollback")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    run(parser.parse_args().apply)
