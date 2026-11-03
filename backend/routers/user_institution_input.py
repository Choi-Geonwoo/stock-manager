"""자산 입력(사용자 기관별 입력) API 라우터를 제공한다."""

from fastapi import APIRouter, HTTPException, Query
from typing import Optional
from datetime import datetime

from database import get_conn
from schemas import (
    UserInstitutionInputCreate,
    UserInstitutionInputUpdate,
    UserInstitutionInputResponse,
)

router = APIRouter(prefix="/user-institution-inputs", tags=["User Institution Inputs"])


@router.get("", response_model=list[UserInstitutionInputResponse])
async def get_user_institution_inputs(
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    user_id: str = "",
    bninfr_no: str = "",
    item_cat_no: str = "",
    reg_year: str = "",
):
    """자산 입력 목록을 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()

        where_clauses = []
        params = []

        if user_id:
            where_clauses.append("ui.user_id LIKE ?")
            params.append(f"%{user_id}%")
        if bninfr_no:
            where_clauses.append("ui.bninfr_no = ?")
            params.append(bninfr_no)
        if item_cat_no:
            where_clauses.append("ui.item_cat_no = ?")
            params.append(item_cat_no)
        if reg_year:
            where_clauses.append("ui.reg_year = ?")
            params.append(reg_year)

        where_sql = ""
        if where_clauses:
            where_sql = "WHERE " + " AND ".join(where_clauses)

        offset = (page - 1) * size
        params.extend([size, offset])

        cur.execute(f"""
            SELECT 
                ui.input_no,
                ui.user_id,
                ui.bninfr_no,
                b.bnnm,
                ui.item_cat_no,
                ic.cat_nm as category_name,
                ui.input_value,
                ui.reg_year,
                ui.base_date,
                ui.display_order,
                ui.regday,
                ui.mdfcnday
            FROM userInstitutionInputs ui
            LEFT JOIN bninfr b ON ui.bninfr_no = b.bninfr_no
            LEFT JOIN itemCategories ic ON ui.item_cat_no = ic.itemCat_no
            {where_sql}
            ORDER BY ui.reg_year DESC, ui.display_order, ui.regday DESC
            LIMIT ? OFFSET ?
        """, params)

        rows = cur.fetchall()
        return [UserInstitutionInputResponse(**dict(row)) for row in rows]


@router.get("/by-institution/{bninfr_no}", response_model=list[UserInstitutionInputResponse])
async def get_inputs_by_institution(
    bninfr_no: str,
    user_id: str = "",
    reg_year: str = "",
):
    """특정 기관의 자산 입력 목록을 조회한다 (카드 그리드용)."""
    with get_conn() as conn:
        cur = conn.cursor()

        where_clauses = ["ui.bninfr_no = ?"]
        params = [bninfr_no]

        if user_id:
            where_clauses.append("ui.user_id = ?")
            params.append(user_id)
        if reg_year:
            where_clauses.append("ui.reg_year = ?")
            params.append(reg_year)

        where_sql = "WHERE " + " AND ".join(where_clauses)

        cur.execute(f"""
            SELECT 
                ui.input_no,
                ui.user_id,
                ui.bninfr_no,
                b.bnnm,
                ui.item_cat_no,
                ic.cat_nm as category_name,
                ui.input_value,
                ui.reg_year,
                ui.base_date,
                ui.display_order,
                ui.regday,
                ui.mdfcnday
            FROM userInstitutionInputs ui
            LEFT JOIN bninfr b ON ui.bninfr_no = b.bninfr_no
            LEFT JOIN itemCategories ic ON ui.item_cat_no = ic.itemCat_no
            {where_sql}
            ORDER BY ui.reg_year DESC, ui.display_order, ui.regday DESC
        """, params)

        rows = cur.fetchall()
        return [UserInstitutionInputResponse(**dict(row)) for row in rows]


@router.get("/by-category/{item_cat_no}", response_model=list[UserInstitutionInputResponse])
async def get_inputs_by_category(
    item_cat_no: str,
    user_id: str = "",
    reg_year: str = "",
):
    """특정 카테고리의 자산 입력 목록을 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()

        where_clauses = ["ui.item_cat_no = ?"]
        params = [item_cat_no]

        if user_id:
            where_clauses.append("ui.user_id = ?")
            params.append(user_id)
        if reg_year:
            where_clauses.append("ui.reg_year = ?")
            params.append(reg_year)

        where_sql = "WHERE " + " AND ".join(where_clauses)

        cur.execute(f"""
            SELECT 
                ui.input_no,
                ui.user_id,
                ui.bninfr_no,
                b.bnnm,
                ui.item_cat_no,
                ic.cat_nm as category_name,
                ui.input_value,
                ui.reg_year,
                ui.base_date,
                ui.display_order,
                ui.regday,
                ui.mdfcnday
            FROM userInstitutionInputs ui
            LEFT JOIN bninfr b ON ui.bninfr_no = b.bninfr_no
            LEFT JOIN itemCategories ic ON ui.item_cat_no = ic.itemCat_no
            {where_sql}
            ORDER BY ui.reg_year DESC, ui.display_order, ui.regday DESC
        """, params)

        rows = cur.fetchall()
        return [UserInstitutionInputResponse(**dict(row)) for row in rows]


@router.get("/{input_no}", response_model=UserInstitutionInputResponse)
async def get_user_institution_input(input_no: str):
    """단일 자산 입력을 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute("""
            SELECT 
                ui.input_no,
                ui.user_id,
                ui.bninfr_no,
                b.bnnm,
                ui.item_cat_no,
                ic.cat_nm as category_name,
                ui.input_value,
                ui.reg_year,
                ui.base_date,
                ui.display_order,
                ui.regday,
                ui.mdfcnday
            FROM userInstitutionInputs ui
            LEFT JOIN bninfr b ON ui.bninfr_no = b.bninfr_no
            LEFT JOIN itemCategories ic ON ui.item_cat_no = ic.itemCat_no
            WHERE ui.input_no = ?
        """, (input_no,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")
        return UserInstitutionInputResponse(**dict(row))


@router.post("", response_model=UserInstitutionInputResponse)
async def create_user_institution_input(data: UserInstitutionInputCreate):
    """자산 입력을 등록한다."""
    import uuid

    with get_conn() as conn:
        cur = conn.cursor()

        input_no = str(uuid.uuid4())
        now = datetime.now().isoformat()

        cur.execute("""
            INSERT INTO userInstitutionInputs (
                input_no, user_id, bninfr_no, item_cat_no, input_value,
                reg_year, base_date, display_order, regday, mdfcnday
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (input_no, data.user_id, data.bninfr_no, data.item_cat_no, data.input_value,
              data.reg_year, data.base_date, data.display_order, now, now))

        conn.commit()

        # 생성된 데이터 조회 (조인 포함)
        cur.execute("""
            SELECT 
                ui.input_no,
                ui.user_id,
                ui.bninfr_no,
                b.bnnm,
                ui.item_cat_no,
                ic.cat_nm as category_name,
                ui.input_value,
                ui.reg_year,
                ui.base_date,
                ui.display_order,
                ui.regday,
                ui.mdfcnday
            FROM userInstitutionInputs ui
            LEFT JOIN bninfr b ON ui.bninfr_no = b.bninfr_no
            LEFT JOIN itemCategories ic ON ui.item_cat_no = ic.itemCat_no
            WHERE ui.input_no = ?
        """, (input_no,))
        row = cur.fetchone()
        return UserInstitutionInputResponse(**dict(row))


@router.put("/{input_no}", response_model=UserInstitutionInputResponse)
async def update_user_institution_input(input_no: str, data: UserInstitutionInputUpdate):
    """자산 입력을 수정한다."""
    with get_conn() as conn:
        cur = conn.cursor()

        cur.execute("SELECT 1 FROM userInstitutionInputs WHERE input_no = ?", (input_no,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")

        now = datetime.now().isoformat()
        cur.execute("""
            UPDATE userInstitutionInputs
            SET user_id = ?, bninfr_no = ?, item_cat_no = ?, input_value = ?,
                reg_year = ?, base_date = ?, display_order = ?, mdfcnday = ?
            WHERE input_no = ?
        """, (data.user_id, data.bninfr_no, data.item_cat_no, data.input_value,
              data.reg_year, data.base_date, data.display_order, now, input_no))

        conn.commit()

        # 수정된 데이터 조회 (조인 포함)
        cur.execute("""
            SELECT 
                ui.input_no,
                ui.user_id,
                ui.bninfr_no,
                b.bnnm,
                ui.item_cat_no,
                ic.cat_nm as category_name,
                ui.input_value,
                ui.reg_year,
                ui.base_date,
                ui.display_order,
                ui.regday,
                ui.mdfcnday
            FROM userInstitutionInputs ui
            LEFT JOIN bninfr b ON ui.bninfr_no = b.bninfr_no
            LEFT JOIN itemCategories ic ON ui.item_cat_no = ic.itemCat_no
            WHERE ui.input_no = ?
        """, (input_no,))
        row = cur.fetchone()
        return UserInstitutionInputResponse(**dict(row))


@router.delete("/{input_no}")
async def delete_user_institution_input(input_no: str):
    """자산 입력을 삭제한다."""
    with get_conn() as conn:
        cur = conn.cursor()

        cur.execute("SELECT 1 FROM userInstitutionInputs WHERE input_no = ?", (input_no,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="자산 입력을 찾을 수 없습니다.")

        cur.execute("DELETE FROM userInstitutionInputs WHERE input_no = ?", (input_no,))
        conn.commit()

        return {"message": "삭제되었습니다."}