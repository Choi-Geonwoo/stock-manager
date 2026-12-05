"""기준정보 등록 헬퍼의 중복 처리와 저장 인자를 검증한다."""

import unittest

from utils.reference_data import insert_unique_master_data
from utils.api_response import error, success


class FakeCursor:
    """등록 헬퍼의 SQL 실행 인자를 기록하는 테스트 커서."""

    def __init__(self, existing_count):
        """조회 결과로 반환할 기존 코드 개수를 지정한다."""
        self.existing_count = existing_count
        self.executed = []

    def execute(self, query, params):
        """실행 요청과 인자를 테스트 기록에 저장한다."""
        self.executed.append((query, params))

    def fetchone(self):
        """설정된 기존 코드 개수를 딕셔너리로 반환한다."""
        return {"count": self.existing_count}


class InsertUniqueMasterDataTests(unittest.TestCase):
    """기준정보 중복 검사와 저장 인자 구성을 검증한다."""

    def test_duplicate_code_skips_insert(self):
        """중복 코드에서는 INSERT를 실행하지 않는다."""
        cursor = FakeCursor(existing_count=1)

        result = insert_unique_master_data(
            cursor,
            key="key-1",
            code="KR",
            name="Korea",
            useyn="Y",
            count_query="count",
            insert_query="insert",
        )

        self.assertEqual(result, {"result": "fail", "message": "KR 이미 존재"})
        self.assertEqual(cursor.executed, [("count", ("KR",))])

    def test_new_code_is_cleaned_before_insert(self):
        """신규 코드의 저장값을 정규화해 INSERT에 전달한다."""
        cursor = FakeCursor(existing_count=0)

        result = insert_unique_master_data(
            cursor,
            key="key-1",
            code="KR",
            name=None,
            useyn="0",
            count_query="count",
            insert_query="insert",
        )

        self.assertEqual(result, {"result": "success"})
        self.assertEqual(
            cursor.executed,
            [
                ("count", ("KR",)),
                ("insert", ("key-1", "KR", "", "")),
            ],
        )


class ApiResponseTests(unittest.TestCase):
    """프론트·백엔드 공통 응답 규칙을 검증한다."""

    def test_success_response_has_common_fields(self):
        self.assertEqual(
            success("저장 완료", saved_count=1),
            {
                "result": "success",
                "message": "저장 완료",
                "saved_count": 1,
            },
        )

    def test_error_response_has_common_fields(self):
        self.assertEqual(
            error("삭제 실패"),
            {"result": "error", "message": "삭제 실패"},
        )


if __name__ == "__main__":
    unittest.main()
