"""기관별 자산 입력의 업무 로직을 제공한다."""

import uuid
from datetime import datetime

from fastapi import HTTPException

from database import database_connection
from schemas import (
    UserInstitutionInputBatchItem,
    UserInstitutionInputCreate,
    UserInstitutionInputResponse,
    UserInstitutionInputUpdate,
)

INPUT_SELECT = """
    SELECT
        ui.input_no,
        ui.bninfr_no,
        b.bnnm,
        ui.item_cat_no,
        ic.cat_nm AS category_name,
        ui.input_value,
        ui.base_date,
        ui.display_order,
        ui.regday,
        ui.mdfcnday
    FROM userInstitutionInputs ui
    LEFT JOIN bninfr b ON ui.bninfr_no = b.bninfr_no
    LEFT JOIN itemCategories ic ON ui.item_cat_no = ic.itemCat_no
"""


def _read_inputs(cur, sql_suffix, params=None):
    """조회 결과를 자산 입력 응답 목록으로 변환한다."""
    cur.execute(INPUT_SELECT + sql_suffix, params)
    return [UserInstitutionInputResponse(**dict(row)) for row in cur.fetchall()]


def _read_input(cur, input_no: str):
    """식별자로 자산 입력을 조회하고 값이 없으면 404를 반환한다."""
    cur.execute(INPUT_SELECT + " WHERE ui.input_no = %s", (input_no,))
    row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")
    return UserInstitutionInputResponse(**dict(row))


def _insert_input(cur, data, now):
    """자산 입력을 등록하고 새 식별자를 반환한다."""
    input_no = str(uuid.uuid4())
    cur.execute(
        """
        INSERT INTO userInstitutionInputs (
            input_no, bninfr_no, item_cat_no, input_value,
            base_date, display_order, regday, mdfcnday
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """,
        (
            input_no, data.bninfr_no, data.item_cat_no, data.input_value,
            data.base_date, data.display_order, now, now,
        ),
    )
    return input_no


def _update_input(cur, input_no, data, now):
    """자산 입력을 수정하고 변경된 행의 수를 반환한다."""
    cur.execute(
        """
        UPDATE userInstitutionInputs
        SET bninfr_no = %s, item_cat_no = %s, input_value = %s,
            base_date = %s, display_order = %s, mdfcnday = %s
        WHERE input_no = %s
        """,
        (
            data.bninfr_no, data.item_cat_no, data.input_value,
            data.base_date, data.display_order, now, input_no,
        ),
    )
    return cur.rowcount


def get_user_institution_inputs(
    page: int = 1,
    size: int = 10,
    bninfr_no: str = "",
    item_cat_no: str = "",
):
    """기관·카테고리 조건으로 자산 입력을 조회한다."""
    where_clauses = []
    params = []
    if bninfr_no:
        where_clauses.append("ui.bninfr_no = %s")
        params.append(bninfr_no)
    if item_cat_no:
        where_clauses.append("ui.item_cat_no = %s")
        params.append(item_cat_no)

    where_sql = f" WHERE {' AND '.join(where_clauses)}" if where_clauses else ""
    params.extend([size, (page - 1) * size])
    with database_connection() as (_, cur):
        return _read_inputs(
            cur,
            where_sql
            + " ORDER BY ui.base_date DESC NULLS LAST, ui.display_order, ui.regday DESC"
            + " LIMIT %s OFFSET %s",
            params,
        )


def get_inputs_by_institution(bninfr_no: str):
    """특정 기관의 자산 입력 목록을 조회한다."""
    with database_connection() as (_, cur):
        return _read_inputs(
            cur,
            " WHERE ui.bninfr_no = %s"
            + " ORDER BY ui.item_cat_no, ui.display_order, ui.base_date",
            (bninfr_no,),
        )


def get_imported_summary():
    with database_connection() as (_, cur):
        cur.execute("""SELECT period, institutions, total, change_amount, change_rate
                       FROM asset_summary_import ORDER BY period""")
        return cur.fetchall()


def get_all_input_snapshots():
    """날짜별 자산 스냅샷을 위해 전체 입력을 조회한다."""
    with database_connection() as (_, cur):
        return _read_inputs(
            cur,
            " ORDER BY ui.base_date DESC NULLS LAST, ui.bninfr_no,"
            + " ui.display_order, ui.regday"
        )


def get_inputs_by_category(item_cat_no: str):
    """특정 카테고리의 자산 입력 목록을 조회한다."""
    with database_connection() as (_, cur):
        return _read_inputs(
            cur,
            " WHERE ui.item_cat_no = %s"
            + " ORDER BY ui.bninfr_no, ui.display_order, ui.base_date",
            (item_cat_no,),
        )


def get_user_institution_input(input_no: str):
    """단일 자산 입력을 조회한다."""
    with database_connection() as (_, cur):
        return _read_input(cur, input_no)


def create_user_institution_input(data: UserInstitutionInputCreate):
    """자산 입력을 등록한다."""
    with database_connection() as (conn, cur):
        input_no = _insert_input(cur, data, datetime.now())
        saved = _read_input(cur, input_no)
        conn.commit()
        return saved


def save_user_institution_inputs(data: list[UserInstitutionInputBatchItem]):
    """자산 입력을 한 트랜잭션으로 저장하고 요청 순서대로 반환한다."""
    if not data:
        return []

    now = datetime.now()
    with database_connection() as (conn, cur):
        saved_input_nos = []
        for item in data:
            input_no = item.input_no
            if not input_no:
                input_no = _insert_input(cur, item, now)
            elif not _update_input(cur, input_no, item, now):
                raise HTTPException(status_code=404, detail="수정할 자산 입력을 찾을 수 없습니다.")
            saved_input_nos.append(input_no)

        saved = {
            row.input_no: row
            for row in _read_inputs(cur, " WHERE ui.input_no = ANY(%s)", (saved_input_nos,))
        }
        result = [saved[input_no] for input_no in saved_input_nos]
        conn.commit()
        return result


def update_user_institution_input(input_no: str, data: UserInstitutionInputUpdate):
    """자산 입력을 수정한다."""
    with database_connection() as (conn, cur):
        if not _update_input(cur, input_no, data, datetime.now()):
            raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")
        saved = _read_input(cur, input_no)
        conn.commit()
        return saved


def delete_user_institution_input(input_no: str):
    """자산 입력을 삭제한다."""
    with database_connection() as (conn, cur):
        cur.execute("DELETE FROM userInstitutionInputs WHERE input_no = %s", (input_no,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")
        conn.commit()
        return {"message": "삭제되었습니다."}
