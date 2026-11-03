"""항목/상품 카테고리 API 라우터를 제공한다."""

from fastapi import APIRouter, HTTPException, Query
from datetime import datetime
import uuid

from database import get_conn
from schemas import (
    ItemCategoryCreate,
    ItemCategoryUpdate,
    ItemCategoryResponse,
)

router = APIRouter(prefix="/item-categories", tags=["Item Categories"])


@router.get("", response_model=list[ItemCategoryResponse])
async def get_item_categories(
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    cat_cd: str = "",
    cat_nm: str = "",
    useyn: str = "",
):
    """항목/상품 카테고리 목록을 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()

        where_clauses = []
        params = []

        if cat_cd:
            where_clauses.append("cat_cd LIKE %s")
            params.append(f"%{cat_cd}%")
        if cat_nm:
            where_clauses.append("cat_nm LIKE %s")
            params.append(f"%{cat_nm}%")
        if useyn:
            where_clauses.append("useyn = %s")
            params.append(useyn)

        where_sql = ""
        if where_clauses:
            where_sql = "WHERE " + " AND ".join(where_clauses)

        offset = (page - 1) * size
        params.extend([size, offset])

        cur.execute(f"""
            SELECT itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
            FROM itemCategories
            {where_sql}
            ORDER BY cat_cd
            LIMIT %s OFFSET %s
        """, params)

        rows = cur.fetchall()
        return [ItemCategoryResponse(**dict(row)) for row in rows]


@router.get("/{itemCat_no}", response_model=ItemCategoryResponse)
async def get_item_category(itemCat_no: str):
    """단일 항목/상품 카테고리를 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute("""
            SELECT itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
            FROM itemCategories
            WHERE itemCat_no = %s
        """, (itemCat_no,))
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")
        return ItemCategoryResponse(**dict(row))


@router.post("", response_model=ItemCategoryResponse)
async def create_item_category(data: ItemCategoryCreate):
    """항목/상품 카테고리를 등록한다."""

    with get_conn() as conn:
        cur = conn.cursor()

        # 중복 코드 체크
        cur.execute("SELECT 1 FROM itemCategories WHERE cat_cd = %s", (data.cat_cd,))
        if cur.fetchone():
            raise HTTPException(status_code=400, detail="이미 존재하는 카테고리 코드입니다.")

        itemCat_no = str(uuid.uuid4())
        cur.execute("""
            INSERT INTO itemCategories (itemCat_no, cat_cd, cat_nm, useyn)
            VALUES (%s, %s, %s, %s)
            RETURNING itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
        """, (itemCat_no, data.cat_cd, data.cat_nm, data.useyn))
        row = cur.fetchone()

        conn.commit()
        return ItemCategoryResponse(**dict(row))


@router.put("/{itemCat_no}", response_model=ItemCategoryResponse)
async def update_item_category(itemCat_no: str, data: ItemCategoryUpdate):
    """항목/상품 카테고리를 수정한다."""

    with get_conn() as conn:
        cur = conn.cursor()

        cur.execute("SELECT 1 FROM itemCategories WHERE itemCat_no = %s", (itemCat_no,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")

        # 중복 코드 체크 (자신 제외)
        cur.execute("SELECT 1 FROM itemCategories WHERE cat_cd = %s AND itemCat_no != %s",
                    (data.cat_cd, itemCat_no))
        if cur.fetchone():
            raise HTTPException(status_code=400, detail="이미 존재하는 카테고리 코드입니다.")

        cur.execute("""
            UPDATE itemCategories
            SET cat_cd = %s, cat_nm = %s, useyn = %s
            WHERE itemCat_no = %s
            RETURNING itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
        """, (data.cat_cd, data.cat_nm, data.useyn, itemCat_no))
        row = cur.fetchone()

        conn.commit()
        return ItemCategoryResponse(**dict(row))


@router.delete("/{itemCat_no}")
async def delete_item_category(itemCat_no: str):
    """항목/상품 카테고리를 삭제한다."""
    with get_conn() as conn:
        cur = conn.cursor()

        cur.execute("SELECT 1 FROM itemCategories WHERE itemCat_no = %s", (itemCat_no,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")

        cur.execute("DELETE FROM itemCategories WHERE itemCat_no = %s", (itemCat_no,))
        conn.commit()

        return {"message": "삭제되었습니다."}