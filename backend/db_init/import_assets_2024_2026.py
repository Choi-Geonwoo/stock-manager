"""2024~2026 통합자산 원본 전용. 기본 실행은 검증 후 롤백하고 --apply로 확정한다."""
import argparse
import calendar
import re
from collections import Counter
from datetime import date
from pathlib import Path
from uuid import uuid4

from openpyxl import load_workbook
from psycopg2.extras import execute_values

from database import database_connection
from domains.bank.bank_sql import INSERT_BANK

NEW_BANKS = {"카카오뱅크": "04", "케이뱅크": "05", "하나은행": "06",
             "카카오페이": "07", "서울페이": "08"}
EXPECTED = {2024: 329, 2025: 449, 2026: 448}


def check(ok, detail):
    if not ok:
        raise ValueError(detail)


def sheet_amount(value):
    if isinstance(value, (float, int)):
        check(int(value) == value, value)
        return int(value)
    return int(str(value).split("|")[0].replace("₩", "").replace(",", "").strip())


def extract():
    result = {}
    for year, count in EXPECTED.items():
        path = Path(__file__).resolve().parents[1] / "tests" / f"통합자산_{year}년.xlsx"
        book = load_workbook(path, data_only=True, read_only=True)
        for month in range(1, 13):
            name = {2024: f"2024-{month:02}", 2025: f"{month:02}", 2026: f"{month:02}월"}[year]
            grid = list(book[name].iter_rows(max_row=37, max_col=18, values_only=True))
            headers = [idx for idx, row in enumerate(grid)
                       if row[0] in ("NH나무증권", "우리은행")]
            check(len(headers) == 2, (year, name, headers))
            for idx, header in enumerate(headers):
                day = date(year, month, calendar.monthrange(year, month)[1] if idx else 1)
                raw = grid[header-1][0]
                if day == date(2025, 2, 28):
                    check(raw == "02월29일", raw)
                elif day == date(2025, 5, 1):
                    check(str(raw).startswith("2025-05-30"), raw)
                else:
                    check(str(raw).startswith(day.isoformat()) or raw == day.strftime("%Y년%m월%d일"), (day, raw))
                total = 0
                blocks = [header, header + 6] if year == 2026 else [header]
                for h in blocks:
                    for col in range(0, 12 if year == 2026 else 18, 2):
                        bank = grid[h][col]
                        if year == 2026 and h == 7 and col == 10 and not bank:
                            bank = grid[29][col]
                        if not bank or bank == "고정":
                            continue
                        if bank == "NH나무증권":
                            bank = "나무증권"
                        for order in range(1, 5):
                            cat, amount = grid[h+order][col:col+2]
                            if amount in (None, "") or (not cat and amount == 0):
                                continue
                            if not cat and day == date(2026, 4, 30) and bank == "카카오뱅크" and amount == 6008:
                                cat = "미분류"
                            key = day, bank, cat
                            check(cat and key not in result, key)
                            result[key] = (sheet_amount(amount), order)
                            total += result[key][0]
                original = sheet_amount(grid[blocks[-1]+6][10 if year == 2026 else 8])
                # 두 수식에서 빠진 메리츠증권 세부 금액
                adjustment = 193498 if day in (date(2025, 1, 31), date(2025, 2, 1)) else 0
                check(total == original + adjustment, (day, total, original))
        book.close()
        check(sum(d.year == year for d, _, _ in result) == count, year)
    return result


def read_existing(cur, days):
    cur.execute("""
        SELECT u.base_date, b.bnnm, c.cat_nm, u.input_value, u.display_order
        FROM userInstitutionInputs u
        LEFT JOIN bninfr b ON u.bninfr_no=b.bninfr_no
        LEFT JOIN itemCategories c ON u.item_cat_no=c.itemCat_no
        WHERE u.base_date = ANY(%s)
    """, (days,))
    existing = {}
    for row in cur.fetchall():
        key = row["base_date"], row["bnnm"], row["cat_nm"]
        check(key not in existing, key)
        existing[key] = (sheet_amount(row["input_value"]), row["display_order"])
    return existing


def run(apply):
    source = extract()
    days = sorted({k[0] for k in source})
    check(len(days) == 72, "기준일 누락")
    with database_connection() as (conn, cur):
        cur.execute("SET LOCAL lock_timeout = '5s'")
        cur.execute("SELECT pg_advisory_xact_lock(731942861)")
        cur.execute("LOCK TABLE bninfr, itemCategories, userInstitutionInputs IN SHARE ROW EXCLUSIVE MODE")
        cur.execute("SELECT bninfr_no, bncd, bnnm FROM bninfr WHERE delyn='N' AND useyn='Y'")
        records = cur.fetchall()
        banks = {r["bnnm"]: r["bninfr_no"] for r in records}
        check(len(banks) == len(records), "기관명 중복")
        if "NH나무증권" in banks:
            check("나무증권" not in banks, "나무증권 중복")
            banks["나무증권"] = banks.pop("NH나무증권")
            cur.execute("UPDATE bninfr SET bnnm='나무증권', mdfcnday=now() WHERE bninfr_no=%s",
                        (banks["나무증권"],))
        for name, code in NEW_BANKS.items():
            if name not in banks:
                cur.execute("SELECT 1 FROM bninfr WHERE bncd=%s OR bnnm=%s", (code, name))
                check(not cur.fetchone(), name)
                banks[name] = str(uuid4())
                cur.execute(INSERT_BANK, (banks[name], code, name, "Y"))
        cur.execute("SELECT itemcat_no, cat_nm, cat_cd, useyn FROM itemCategories")
        records = cur.fetchall()
        cats = {r["cat_nm"]: r["itemcat_no"] for r in records if r["useyn"] == "Y"}
        check(len(cats) == len(records), "비활성 또는 중복 카테고리 확인 필요")
        seq = max((int(r["cat_cd"][3:]) for r in records if re.fullmatch(r"CAT\d+", r["cat_cd"])), default=0)
        for category in dict.fromkeys(k[2] for k in source):
            if category not in cats:
                seq += 1
                cats[category] = str(uuid4())
                cur.execute("INSERT INTO itemCategories(itemCat_no,cat_cd,cat_nm,useyn) VALUES (%s,%s,%s,'Y')",
                            (cats[category], f"CAT{seq:03}", category))
        existing = read_existing(cur, days)
        for key, value in existing.items():
            check(source.get(key) == value, ("기존 내역 충돌", key))
        inserts = [(str(uuid4()), banks[b], cats[c], str(amount), day, order)
                   for (day, b, c), (amount, order) in source.items() if (day, b, c) not in existing]
        if inserts:
            execute_values(cur, """INSERT INTO userInstitutionInputs
                (input_no,bninfr_no,item_cat_no,input_value,base_date,display_order) VALUES %s""", inserts)
        check(read_existing(cur, days) == source, "저장 후 대조 실패")
        print(Counter(d.year for d, _, _ in source), len(days), len(banks), len(cats), "insert", len(inserts))
        if apply:
            conn.commit()
            print("COMMIT")
        else:
            conn.rollback()
            print("ROLLBACK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    run(parser.parse_args().apply)
