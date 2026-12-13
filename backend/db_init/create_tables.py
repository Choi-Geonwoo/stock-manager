"""데이터베이스 테이블 초기화 스크립트를 제공한다."""

from database import database_connection, ensure_table
from db_init.asset_summary import CREATE_ASSET_SUMMARY
from domains.market.stock_price_service import ensure_stock_price_schedule_table
from domains.market.stock_price_sql import CREATE_EXCHANGE_RATE, CREATE_STOCK_MARKET_PRICE

with database_connection() as (conn, cur):
    ensure_table(cur, "bninfr", """
    CREATE TABLE IF NOT EXISTS bninfr (
        bninfr_no TEXT PRIMARY KEY,
        bncd TEXT UNIQUE,               -- 거래 테이블에서 참조하기 위해 UNIQUE 설정
        bnnm TEXT NOT NULL,
        useyn TEXT DEFAULT 'Y',
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    ensure_table(cur, "ntninfo", """
    CREATE TABLE IF NOT EXISTS ntninfo (
        ntninfo_no TEXT PRIMARY KEY,
        ntncd TEXT UNIQUE,              -- 주식정보에서 참조하기 위해 UNIQUE 설정
        ntnnm TEXT NOT NULL,
        useyn TEXT DEFAULT 'Y',
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    ensure_table(cur, "stckinfo", """
    CREATE TABLE IF NOT EXISTS stckinfo (
        stckinfo_no TEXT PRIMARY KEY,
        ntncd TEXT,
        stcktea TEXT UNIQUE,            -- 거래 테이블에서 참조할 주식 단축코드(티커) UNIQUE
        stcknm TEXT NOT NULL,
        alctn TEXT,
        useyn TEXT DEFAULT 'Y',
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (ntncd) REFERENCES ntninfo(ntncd) -- 국가정보 외래키 연결
    )
    """)

    ensure_table(cur, "stckdlngdsctn", """
    CREATE TABLE IF NOT EXISTS stckdlngdsctn (
        stckdlngdsctn_no TEXT PRIMARY KEY,
        dlngymd TEXT,
        bncd TEXT,
        stcktea TEXT,
        dlngamt INTEGER,                -- TEXT에서 INTEGER(금액)로 변경
        clsf TEXT,
        byngyn TEXT,
        stckcnt INTEGER,                -- TEXT에서 INTEGER(수량)로 변경
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bncd) REFERENCES bninfr(bncd),      -- 은행 외래키
        FOREIGN KEY (stcktea) REFERENCES stckinfo(stcktea) -- 주식 외래키
    )
    """)

    ensure_table(cur, "alctndlngdsctn", """
    CREATE TABLE IF NOT EXISTS alctndlngdsctn (
        alctndlngdsctn_no TEXT PRIMARY KEY,
        bncd TEXT,
        stcktea TEXT,
        dlngymd TEXT,
        dlngamt INTEGER,                -- TEXT에서 INTEGER로 변경
        dvdnd REAL,                     -- 배당률/배당금 계산을 위해 REAL(실수) 혹은 INTEGER로 변경
        filenm TEXT,
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (bncd) REFERENCES bninfr(bncd),
        FOREIGN KEY (stcktea) REFERENCES stckinfo(stcktea)
    )
    """)

    ensure_table(cur, "fileinfo", """
    CREATE TABLE IF NOT EXISTS fileinfo (
        fileinfo_no TEXT PRIMARY KEY,
        alctndlngdsctn_no TEXT,
        filenm TEXT,
        path TEXT,
        delyn TEXT DEFAULT 'N',
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (alctndlngdsctn_no) REFERENCES alctndlngdsctn(alctndlngdsctn_no) -- 배당내역 외래키
    )
    """)

    # 항목/상품 카테고리
    ensure_table(cur, "itemcategories", """
    CREATE TABLE IF NOT EXISTS itemCategories (
        itemCat_no VARCHAR(36) NOT NULL,
        cat_cd VARCHAR(30) NOT NULL,
        cat_nm VARCHAR(50) NOT NULL,
        useyn CHAR(1) DEFAULT 'Y' NULL,
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        UNIQUE (cat_cd),
        PRIMARY KEY (itemCat_no)
    )
    """)

    cur.execute("SELECT to_regclass('item_categories') AS legacy_table")
    if cur.fetchone()["legacy_table"]:
        cur.execute("""
        INSERT INTO itemCategories (itemCat_no, cat_cd, cat_nm, useyn, regday)
        SELECT item_category_no, category_code, category_name, useyn, regday
        FROM item_categories
        ON CONFLICT DO NOTHING
        """)

    # 자산 입력 (사용자 기관별 입력)
    ensure_table(cur, "userinstitutioninputs", """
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

    ensure_table(cur, "asset_summary_import", CREATE_ASSET_SUMMARY)
    ensure_table(cur, "stock_market_price", CREATE_STOCK_MARKET_PRICE)
    ensure_table(cur, "exchange_rate", CREATE_EXCHANGE_RATE)
    ensure_stock_price_schedule_table(cur)
    conn.commit()

print("PostgreSQL tables initialized.")
