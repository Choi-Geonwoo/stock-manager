"""항목·상품 카테고리의 업무 로직을 제공한다."""

import uuid

from fastapi import HTTPException

from database import get_conn
from schemas import ItemCategoryCreate, ItemCategoryResponse, ItemCategoryUpdate


def get_item_categories(
    page: int = 1,
    size: int = 10,
    cat_cd: str = "",
    cat_nm: str = "",
    useyn: str = "",
):
    """카테고리 목록을 조회한다."""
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

        where_sql = "WHERE " + " AND ".join(where_clauses) if where_clauses else ""
        params.extend([size, (page - 1) * size])
        cur.execute(
            f"""
            SELECT itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
            FROM itemCategories
            {where_sql}
            ORDER BY cat_cd
            LIMIT %s OFFSET %s
            """,
            params,
        )
        return [ItemCategoryResponse(**dict(row)) for row in cur.fetchall()]


def get_item_category(item_cat_no: str):
    """단일 카테고리를 조회한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
            FROM itemCategories
            WHERE itemCat_no = %s
            """,
            (item_cat_no,),
        )
        row = cur.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")
        return ItemCategoryResponse(**dict(row))


def create_item_category(data: ItemCategoryCreate):
    """카테고리를 등록하고 다음 카테고리 코드를 생성한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute("SELECT pg_advisory_xact_lock(%s)", (731942861,))
        cur.execute("""
            SELECT COALESCE(MAX(SUBSTRING(cat_cd FROM '^CAT([0-9]+)$')::BIGINT), 0) + 1
                AS next_number
            FROM itemCategories
            WHERE cat_cd ~ '^CAT[0-9]+$'
        """)
        next_number = cur.fetchone()["next_number"]
        cat_cd = f"CAT{next_number:03d}"
        item_cat_no = str(uuid.uuid4())
        cur.execute(
            """
            INSERT INTO itemCategories (itemCat_no, cat_cd, cat_nm, useyn)
            VALUES (%s, %s, %s, %s)
            RETURNING itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
            """,
            (item_cat_no, cat_cd, data.cat_nm, data.useyn),
        )
        row = cur.fetchone()
        conn.commit()
        return ItemCategoryResponse(**dict(row))


def update_item_category(item_cat_no: str, data: ItemCategoryUpdate):
    """카테고리 이름과 사용 여부를 수정한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            "SELECT 1 FROM itemCategories WHERE itemCat_no = %s",
            (item_cat_no,),
        )
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")

        cur.execute(
            """
            UPDATE itemCategories
            SET cat_nm = %s, useyn = %s
            WHERE itemCat_no = %s
            RETURNING itemCat_no AS "itemCat_no", cat_cd, cat_nm, useyn, regday
            """,
            (data.cat_nm, data.useyn, item_cat_no),
        )
        row = cur.fetchone()
        conn.commit()
        return ItemCategoryResponse(**dict(row))


def delete_item_category(item_cat_no: str):
    """카테고리를 삭제한다."""
    with get_conn() as conn:
        cur = conn.cursor()
        cur.execute(
            "SELECT 1 FROM itemCategories WHERE itemCat_no = %s",
            (item_cat_no,),
        )
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없습니다.")
        cur.execute("DELETE FROM itemCategories WHERE itemCat_no = %s", (item_cat_no,))
        conn.commit()
        return {"message": "삭제되었습니다."}
