"""데이터베이스 테이블 초기화 스크립트 (SQLite용)."""

import sqlite3
from contextlib import closing
from datetime import datetime
from pathlib import Path

DB = Path(__file__).resolve().parents[1] / "stock.db"


# SQL 로그를 출력할 인터셉터 함수 정의
def sql_logger_callback(sql_statement):
    """SQLite가 실행하는 SQL 문을 정리해 로그로 출력한다."""
    now = datetime.now()
    timestamp = f"({now.strftime('%Y%m%d_%H%M%S')}_{str(now.microsecond)[:3]})"
    clean_sql = " ".join(sql_statement.split())
    if clean_sql:
        print(f"[{timestamp}] [SQL] {clean_sql}")


def get_conn():
    """SQL 실행 추적 콜백이 연결된 SQLite 연결을 생성한다."""
    conn = sqlite3.connect(DB)
    conn.set_trace_callback(sql_logger_callback)
    conn.row_factory = sqlite3.Row
    return conn


with closing(get_conn()) as conn, conn:
    cur = conn.cursor()

    # 다중 연결 환경의 읽기 동시성과 잠금 대기를 관리한다.
    cur.execute("PRAGMA journal_mode=WAL;")
    cur.execute("PRAGMA busy_timeout=5000;")
    # 참조 무결성을 적용해 연결되지 않은 키가 저장되지 않도록 한다.
    cur.execute("PRAGMA foreign_keys=ON;")

    # 기준정보 테이블은 거래 데이터가 참조하므로 먼저 생성한다.
    cur.execute("""
    CREATE TABLE IF NOT EXISTS bninfr (
        bninfr_no TEXT PRIMARY KEY,
        bncd TEXT UNIQUE,
        bnnm TEXT NOT NULL,
        useyn TEXT DEFAULT 'Y',
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS ntninfo (
        ntninfo_no TEXT PRIMARY KEY,
        ntncd TEXT UNIQUE,
        ntnnm TEXT NOT NULL,
        useyn TEXT DEFAULT 'Y',
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS stckinfo (
        stckinfo_no TEXT PRIMARY KEY,
        ntncd TEXT,
        stcktea TEXT UNIQUE,
        stcknm TEXT NOT NULL,
        alctn TEXT,
        useyn TEXT DEFAULT 'Y',
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ntncd) REFERENCES ntninfo(ntncd)
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS stckdlngdsctn (
        stckdlngdsctn_no TEXT PRIMARY KEY,
        dlngymd TEXT,
        bncd TEXT,
        stcktea TEXT,
        dlngamt INTEGER,
        clsf TEXT,
        byngyn TEXT,
        stckcnt INTEGER,
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bncd) REFERENCES bninfr(bncd),
        FOREIGN KEY (stcktea) REFERENCES stckinfo(stcktea)
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS alctndlngdsctn (
        alctndlngdsctn_no TEXT PRIMARY KEY,
        bncd TEXT,
        stcktea TEXT,
        dlngymd TEXT,
        dlngamt INTEGER,
        dvdnd REAL,
        filenm TEXT,
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bncd) REFERENCES bninfr(bncd),
        FOREIGN KEY (stcktea) REFERENCES stckinfo(stcktea)
    )
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS fileinfo (
        fileinfo_no TEXT PRIMARY KEY,
        alctndlngdsctn_no TEXT,
        filenm TEXT,
        path TEXT,
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (alctndlngdsctn_no) REFERENCES alctndlngdsctn(alctndlngdsctn_no)
    )
    """)

    # 항목/상품 카테고리
    cur.execute("""
    CREATE TABLE IF NOT EXISTS itemCategories (
        itemCat_no VARCHAR(36) NOT NULL,
        cat_cd VARCHAR(30) NOT NULL,
        cat_nm VARCHAR(50) NOT NULL,
        useyn CHAR(1) DEFAULT 'Y' NULL,
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        CONSTRAINT item_categories_cat_cd_key UNIQUE (cat_cd),
        CONSTRAINT item_categories_pkey PRIMARY KEY (itemCat_no)
    )
    """)

    # 이전 테이블의 데이터를 새 스키마로 옮기고, 기존 테이블은 보존한다.
    cur.execute("""
    SELECT 1
    FROM sqlite_master
    WHERE type = 'table' AND name = 'item_categories'
    """)
    if cur.fetchone():
        cur.execute("""
        INSERT OR IGNORE INTO itemCategories (itemCat_no, cat_cd, cat_nm, useyn, regday)
        SELECT item_category_no, category_code, category_name, useyn, regday
        FROM item_categories
        """)

    # 자산 입력 (사용자 기관별 입력)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS userInstitutionInputs (
        input_no VARCHAR(36) NOT NULL,
        bninfr_no VARCHAR(36) NOT NULL,
        item_cat_no VARCHAR(36) NOT NULL,
        input_value VARCHAR(255) NOT NULL,
        base_date DATE,
        display_order INT DEFAULT 0,
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT user_institution_inputs_pkey PRIMARY KEY (input_no),
        CONSTRAINT fk_inputs_bninfr FOREIGN KEY (bninfr_no) REFERENCES bninfr(bninfr_no) ON DELETE RESTRICT,
        CONSTRAINT fk_inputs_category FOREIGN KEY (item_cat_no) REFERENCES itemCategories(itemCat_no) ON DELETE RESTRICT
    )
    """)

    cur.execute("PRAGMA table_info(userInstitutionInputs)")
    input_columns = {row["name"] for row in cur.fetchall()}
    for legacy_column in ("user_id", "reg_year"):
        if legacy_column in input_columns:
            cur.execute(f"ALTER TABLE userInstitutionInputs DROP COLUMN {legacy_column}")

print("SQLite 테이블 생성 및 성능 최적화 옵션 적용 완료")
