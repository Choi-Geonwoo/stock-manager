"""주가 API의 환율 저장 흐름을 검증한다."""

import asyncio
import unittest
from datetime import datetime
from unittest.mock import AsyncMock, patch

from domains.market.stock_price_service import (
    claim_stock_price_schedule_run,
    list_stock_price_schedules,
    save_stock_price_schedule,
    sync_exchange_rate,
    sync_stock_prices,
)
from domains.market.stock_price_sql import UPSERT_STOCK_PRICE_SCHEDULE
from domains.market.stock_price_scheduler import (
    SEOUL_TIMEZONE,
    is_schedule_due,
    run_stock_price_scheduler,
)


class FakeCursor:
    """실행한 SQL과 인자를 기록하는 테스트 커서."""

    def __init__(self):
        self.executed = []
        self.closed = False

    def execute(self, query, params=None):
        self.executed.append((query, params))

    def fetchone(self):
        return {"table_name": self.executed[-1][1][0]}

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
            patch("domains.market.stock_price_service.get_conn", return_value=connection),
            patch(
                "domains.market.stock_price_service.fetch_exchange_rate",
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
            patch("domains.market.stock_price_service.get_conn", return_value=connection),
            patch(
                "domains.market.stock_price_service.fetch_exchange_rate",
                return_value=(None, "환율 조회 실패"),
            ),
        ):
            result = sync_exchange_rate()

        self.assertEqual(result["result"], "error")
        self.assertEqual(len(connection.test_cursor.executed), 1)
        self.assertTrue(connection.rolled_back)
        self.assertFalse(connection.committed)


class SaveStockPriceScheduleTests(unittest.TestCase):
    """주가 스케줄 변경 사항이 DB에 커밋되는지 확인한다."""

    def test_save_daily_schedule_persists_selected_time(self):
        connection = FakeConnection()

        with patch("domains.market.stock_price_service.get_conn", return_value=connection):
            result = save_stock_price_schedule("DAILY", 5, 8, 30)

        query, params = connection.test_cursor.executed[-1]
        self.assertEqual(query, UPSERT_STOCK_PRICE_SCHEDULE)
        self.assertEqual(params[2:], ("DAILY", None, 8, 30))
        self.assertEqual(result["run_hour"], 8)
        self.assertEqual(result["run_minute"], 30)
        self.assertTrue(connection.committed)

    def test_save_hourly_schedule_persists_interval_and_minute(self):
        connection = FakeConnection()

        with patch("domains.market.stock_price_service.get_conn", return_value=connection):
            result = save_stock_price_schedule("HOURLY_INTERVAL", 3, 0, 15)

        query, params = connection.test_cursor.executed[-1]
        self.assertEqual(query, UPSERT_STOCK_PRICE_SCHEDULE)
        self.assertEqual(params[0], 3 * 60 * 60)
        self.assertEqual(params[2:], ("HOURLY_INTERVAL", 3, None, 15))
        self.assertEqual(result["interval_hours"], 3)
        self.assertEqual(result["run_minute"], 15)
        self.assertTrue(connection.committed)


class IsScheduleDueTests(unittest.TestCase):
    """저장된 주기에 따라 현재 시각의 자동 실행 여부를 검증한다."""

    def test_daily_schedule_runs_at_the_saved_time(self):
        schedule = {
            "schedule_type": "DAILY",
            "run_hour": 8,
            "run_minute": 30,
        }

        self.assertTrue(
            is_schedule_due(schedule, datetime(2026, 11, 30, 8, 30, tzinfo=SEOUL_TIMEZONE))
        )
        self.assertFalse(
            is_schedule_due(schedule, datetime(2026, 11, 30, 8, 31, tzinfo=SEOUL_TIMEZONE))
        )

    def test_hourly_schedule_runs_on_interval_and_saved_minute(self):
        schedule = {
            "schedule_type": "HOURLY_INTERVAL",
            "interval_hours": 3,
            "run_minute": 15,
        }

        self.assertTrue(
            is_schedule_due(schedule, datetime(2026, 11, 30, 9, 15, tzinfo=SEOUL_TIMEZONE))
        )
        self.assertFalse(
            is_schedule_due(schedule, datetime(2026, 11, 30, 10, 15, tzinfo=SEOUL_TIMEZONE))
        )

    def test_missing_or_invalid_schedule_is_not_due(self):
        self.assertFalse(is_schedule_due(None, datetime(2026, 11, 30, 9, 15)))
        self.assertFalse(
            is_schedule_due(
                {"schedule_type": "HOURLY_INTERVAL", "interval_hours": 0, "run_minute": 15},
                datetime(2026, 11, 30, 9, 15),
            )
        )


class StockPriceSchedulerTests(unittest.IsolatedAsyncioTestCase):
    """스케줄 시간이 도래하면 시세 갱신을 호출하는지 확인한다."""

    async def test_scheduler_claims_due_slot_and_syncs_prices(self):
        schedule = {
            "schedule_type": "DAILY",
            "run_hour": 8,
            "run_minute": 30,
        }
        sync_result = {"result": "success", "message": "updated"}

        async def run_in_thread(function, *args):
            if function is list_stock_price_schedules:
                return [
                    dict(schedule, schedule_id=1),
                    dict(schedule, schedule_id=2, enabled=False),
                    dict(schedule, schedule_id=3, schedule_type="HOURLY_INTERVAL", interval_hours=2),
                ]
            if function is claim_stock_price_schedule_run:
                self.assertEqual(args[0], [1, 3])
                return True
            if function is sync_stock_prices:
                return sync_result
            self.fail(f"Unexpected scheduled function: {function}")

        with (
            patch("domains.market.stock_price_scheduler.datetime") as clock,
            patch("domains.market.stock_price_scheduler.asyncio.to_thread", side_effect=run_in_thread) as run_thread,
            patch(
                "domains.market.stock_price_scheduler.asyncio.sleep",
                new=AsyncMock(side_effect=asyncio.CancelledError),
            ),
        ):
            clock.now.return_value = datetime(
                2026,
                11,
                30,
                8,
                30,
                15,
                tzinfo=SEOUL_TIMEZONE,
            )
            with self.assertRaises(asyncio.CancelledError):
                await run_stock_price_scheduler()

        self.assertEqual(run_thread.await_count, 3)


if __name__ == "__main__":
    unittest.main()
