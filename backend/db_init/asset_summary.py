"""통합 시트의 원본 집계는 수정 가능한 월별 자산과 분리한다."""

CREATE_ASSET_SUMMARY = """
CREATE TABLE IF NOT EXISTS asset_summary_import (
    period DATE PRIMARY KEY,
    institutions JSONB NOT NULL,
    total BIGINT NOT NULL,
    change_amount BIGINT,
    change_rate DOUBLE PRECISION
)
"""
