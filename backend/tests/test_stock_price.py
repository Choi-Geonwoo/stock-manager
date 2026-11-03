"""주가 API의 환율 저장 흐름을 검증한다."""

import unittest
from unittest.mock import patch

from routers.stock_price import sync_exchange_rate


class FakeCursor:
    """실행한 SQL과 인자를 기록하는 테스트 커서."""

    def __init__(self):
        self.executed = []
        self.closed = False

    def execute(self, query, params=None):
        self.executed.append((query, params))

    def close(self):
        self.closed = True


class FakeConnection:
    """커밋과 롤백 호출을 기록하는 테스트 연결."""

    def __init__(self):
        self.test_cursor = FakeCursor()
        self.committed = False
        self.rolled_back = False
        self.closed = False

    def cursor(self):
        return self.test_cursor

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True

    def close(self):
        self.closed = True


class SyncExchangeRateTests(unittest.TestCase):
    """환율 조회 성공 및 실패 시 저장 동작을 확인한다."""

    def test_sync_saves_normalized_currency_pair(self):
        connection = FakeConnection()

        with (
            patch("routers.stock_price.get_conn", return_value=connection),
            patch(
                "routers.stock_price.fetch_exchange_rate",
                return_value=(1490.25, None),
            ) as fetch_rate,
        ):
            result = sync_exchange_rate(" usd ", " krw ")

        self.assertEqual(result["result"], "success")
        fetch_rate.assert_called_once_with("USD", "KRW")
        insert_params = connection.test_cursor.executed[-1][1]
        self.assertEqual(insert_params[1:4], ("USD", "KRW", 1490.25))
        self.assertTrue(connection.committed)
        self.assertTrue(connection.test_cursor.closed)
        self.assertTrue(connection.closed)

    def test_sync_rolls_back_when_rate_fetch_fails(self):
        connection = FakeConnection()

        with (
            patch("routers.stock_price.get_conn", return_value=connection),
            patch(
                "routers.stock_price.fetch_exchange_rate",
                return_value=(None, "환율 조회 실패"),
            ),
        ):
            result = sync_exchange_rate()

        self.assertEqual(result["result"], "error")
        self.assertEqual(len(connection.test_cursor.executed), 1)
        self.assertTrue(connection.rolled_back)
        self.assertFalse(connection.committed)


if __name__ == "__main__":
    unittest.main()
