"""업로드 파일의 외부 저장 경로를 검증한다."""

import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from domains.dividend import dividend_service
from utils.upload_storage import get_upload_directory


class FakeCursor:
    """파일 정보 저장 쿼리를 기록하는 테스트 커서."""

    def __init__(self):
        self.executed = []

    def execute(self, query, params):
        self.executed.append((query, params))

    def fetchone(self):
        return {"count": 0}

    def close(self):
        pass


class FakeConnection:
    """업로드 서비스가 사용하는 DB 연결 대역."""

    def __init__(self):
        self.test_cursor = FakeCursor()

    def cursor(self):
        return self.test_cursor

    def commit(self):
        pass

    def rollback(self):
        pass

    def close(self):
        pass


class UploadStorageTests(unittest.TestCase):
    """설정 경로와 실제 업로드 파일 위치를 검증한다."""

    def test_environment_path_overrides_default(self):
        with tempfile.TemporaryDirectory() as upload_dir:
            with patch.dict(os.environ, {"UPLOAD_DIR": upload_dir}):
                self.assertEqual(get_upload_directory(), Path(upload_dir))

    def test_wsl_defaults_to_windows_upload_directory(self):
        with patch.dict(os.environ, {"WSL_DISTRO_NAME": "Ubuntu"}, clear=True):
            with (
                patch("utils.upload_storage.os.name", "posix"),
                patch("utils.upload_storage.Path.is_dir", return_value=True),
            ):
                self.assertEqual(
                    get_upload_directory(),
                    Path("/mnt/c/Temp/uploads"),
                )

    def test_dividend_file_is_written_to_configured_directory(self):
        with tempfile.TemporaryDirectory() as upload_dir:
            connection = FakeConnection()
            with (
                patch.object(dividend_service, "UPLOAD_DIRECTORY", Path(upload_dir)),
                patch.object(dividend_service, "get_conn", return_value=connection),
            ):
                result = dividend_service.upload_file(
                    "2026-06-05",
                    "dividend-1",
                    b"receipt",
                    "receipt.pdf",
                )

            expected_path = Path(upload_dir) / "2026" / "06" / "receipt.pdf"
            self.assertEqual(result["path"], str(expected_path))
            self.assertEqual(expected_path.read_bytes(), b"receipt")
            self.assertEqual(connection.test_cursor.executed[1][1][-1], str(expected_path))


if __name__ == "__main__":
    unittest.main()
