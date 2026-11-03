"""fileinfo_sql 기능에서 사용하는 SQL 문장을 정의한다."""

# =========================================================
# fileinfo 테이블 구조 동기화 쿼리
# =========================================================

COUNT_FILEINFO = """
SELECT COUNT(*) as count 
FROM fileinfo 
WHERE alctndlngdsctn_no = %s
"""

INSERT_FILEINFO = """
INSERT INTO fileinfo (fileinfo_no, alctndlngdsctn_no, filenm, path, delyn) 
VALUES (%s, %s, %s, %s, 'N')
"""

UPDATE_FILEINFO = """
UPDATE fileinfo 
SET filenm = %s, path = %s, mdfcnday = CURRENT_TIMESTAMP
WHERE alctndlngdsctn_no = %s
"""