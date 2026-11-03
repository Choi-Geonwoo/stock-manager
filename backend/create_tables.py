"""데이터베이스 테이블 초기화 스크립트를 제공한다."""

from database import get_conn

with get_conn() as conn:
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
        bncd TEXT UNIQUE,               -- 거래 테이블에서 참조하기 위해 UNIQUE 설정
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
        ntncd TEXT UNIQUE,              -- 주식정보에서 참조하기 위해 UNIQUE 설정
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

    cur.execute("""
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

    cur.execute("""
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

    cur.execute("""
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
        user_id VARCHAR(100) NOT NULL,
        bninfr_no VARCHAR(36) NOT NULL,
        item_cat_no VARCHAR(36) NOT NULL,
        input_value VARCHAR(255) NOT NULL,
        reg_year VARCHAR(4),
        base_date DATE,
        display_order INT DEFAULT 0,
        regday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        mdfcnday TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT user_institution_inputs_pkey PRIMARY KEY (input_no),
        CONSTRAINT fk_inputs_bninfr FOREIGN KEY (bninfr_no) REFERENCES bninfr(bninfr_no) ON DELETE RESTRICT,
        CONSTRAINT fk_inputs_category FOREIGN KEY (item_cat_no) REFERENCES itemCategories(itemCat_no) ON DELETE RESTRICT
    )
    """)

print("SQLite 테이블 생성 및 성능 최적화 옵션 적용 완료")