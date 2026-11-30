"""기관별 자산 입력의 업무 로직을 제공한다."""

import uuid
from datetime import datetime

from fastapi import HTTPException

from database import get_conn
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


def _read_input(cur, input_no: str):
    cur.execute(INPUT_SELECT + " WHERE ui.input_no = %s", (input_no,))
    row = cur.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")
    return UserInstitutionInputResponse(**dict(row))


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
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            INPUT_SELECT
            + where_sql
            + " ORDER BY ui.base_date DESC NULLS LAST, ui.display_order, ui.regday DESC"
            + " LIMIT %s OFFSET %s",
            params,
        )
        return [UserInstitutionInputResponse(**dict(row)) for row in cur.fetchall()]


def get_inputs_by_institution(bninfr_no: str):
    """특정 기관의 자산 입력 목록을 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            INPUT_SELECT
            + " WHERE ui.bninfr_no = %s"
            + " ORDER BY ui.item_cat_no, ui.display_order, ui.base_date",
            (bninfr_no,),
        )
        return [UserInstitutionInputResponse(**dict(row)) for row in cur.fetchall()]


def get_all_input_snapshots():
    """날짜별 자산 스냅샷을 위해 전체 입력을 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            INPUT_SELECT
            + " ORDER BY ui.base_date DESC NULLS LAST, ui.bninfr_no,"
            + " ui.display_order, ui.regday"
        )
        return [UserInstitutionInputResponse(**dict(row)) for row in cur.fetchall()]


def get_inputs_by_category(item_cat_no: str):
    """특정 카테고리의 자산 입력 목록을 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            INPUT_SELECT
            + " WHERE ui.item_cat_no = %s"
            + " ORDER BY ui.bninfr_no, ui.display_order, ui.base_date",
            (item_cat_no,),
        )
        return [UserInstitutionInputResponse(**dict(row)) for row in cur.fetchall()]


def get_user_institution_input(input_no: str):
    """단일 자산 입력을 조회한다."""
    with get_conn() as conn:
        return _read_input(conn.cursor(), input_no)


def create_user_institution_input(data: UserInstitutionInputCreate):
    """자산 입력을 등록한다."""
    input_no = str(uuid.uuid4())
    now = datetime.now()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO userInstitutionInputs (
                input_no, bninfr_no, item_cat_no, input_value,
                base_date, display_order, regday, mdfcnday
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                input_no,
                data.bninfr_no,
                data.item_cat_no,
                data.input_value,
                data.base_date,
                data.display_order,
                now,
                now,
            ),
        )
        conn.commit()
        return _read_input(cur, input_no)


def save_user_institution_inputs(data: list[UserInstitutionInputBatchItem]):
    """자산 입력 카드 데이터를 한 트랜잭션으로 등록하거나 수정한다."""
    now = datetime.now()
    with get_conn() as conn:
        cur = conn.cursor()
        saved_input_nos = []
        for item in data:
            if item.input_no:
                cur.execute(
                    "SELECT 1 FROM userInstitutionInputs WHERE input_no = %s",
                    (item.input_no,),
                )
                if not cur.fetchone():
                    raise HTTPException(status_code=404, detail="수정할 자산 입력을 찾을 수 없습니다.")
                input_no = item.input_no
                cur.execute(
                    """
                    UPDATE userInstitutionInputs
                    SET bninfr_no = %s, item_cat_no = %s, input_value = %s,
                        base_date = %s, display_order = %s, mdfcnday = %s
                    WHERE input_no = %s
                    """,
                    (
                        item.bninfr_no,
                        item.item_cat_no,
                        item.input_value,
                        item.base_date,
                        item.display_order,
                        now,
                        input_no,
                    ),
                )
            else:
                input_no = str(uuid.uuid4())
                cur.execute(
                    """
                    INSERT INTO userInstitutionInputs (
                        input_no, bninfr_no, item_cat_no, input_value,
                        base_date, display_order, regday, mdfcnday
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        input_no,
                        item.bninfr_no,
                        item.item_cat_no,
                        item.input_value,
                        item.base_date,
                        item.display_order,
                        now,
                        now,
                    ),
                )
            saved_input_nos.append(input_no)

        conn.commit()
        return [_read_input(cur, input_no) for input_no in saved_input_nos]


def update_user_institution_input(input_no: str, data: UserInstitutionInputUpdate):
    """자산 입력을 수정한다."""
    now = datetime.now()
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            UPDATE userInstitutionInputs
            SET bninfr_no = %s, item_cat_no = %s, input_value = %s,
                base_date = %s, display_order = %s, mdfcnday = %s
            WHERE input_no = %s
            """,
            (
                data.bninfr_no,
                data.item_cat_no,
                data.input_value,
                data.base_date,
                data.display_order,
                now,
                input_no,
            ),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")
        conn.commit()
        return _read_input(cur, input_no)


def delete_user_institution_input(input_no: str):
    """자산 입력을 삭제한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute("DELETE FROM userInstitutionInputs WHERE input_no = %s", (input_no,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")
        conn.commit()
        return {"message": "삭제되었습니다."}
