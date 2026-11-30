"""저장된 한국 시간에 주가와 환율을 자동으로 갱신한다."""

import asyncio
import logging
from datetime import datetime
from zoneinfo import ZoneInfo

from services.stock_price_service import (
    claim_stock_price_schedule_run,
    get_stock_price_schedule,
    sync_stock_prices,
)

SEOUL_TIMEZONE = ZoneInfo("Asia/Seoul")
logger = logging.getLogger("stock_manager.stock_price.scheduler")


def is_schedule_due(schedule, now: datetime) -> bool:
    """저장된 실행 설정이 현재 한국 시간의 분에 해당하는지 판단한다."""
    if not schedule:
        return False

    run_minute = schedule.get("run_minute")
    if now.minute != run_minute:
        return False

    schedule_type = schedule.get("schedule_type")
    if schedule_type == "HOURLY_INTERVAL":
        interval_hours = schedule.get("interval_hours")
        return (
            isinstance(interval_hours, int)
            and 1 <= interval_hours <= 12
            and now.hour % interval_hours == 0
        )
    if schedule_type == "DAILY":
        return now.hour == schedule.get("run_hour")
    return False


async def run_stock_price_scheduler():
    """저장된 시간 간격 또는 매일 지정 시각에 주가와 환율을 갱신한다."""
    while True:
        try:
            now = datetime.now(SEOUL_TIMEZONE)
            schedule = await asyncio.to_thread(get_stock_price_schedule)
            if not schedule:
                await asyncio.sleep(1)
                continue

            run_slot = now.replace(second=0, microsecond=0, tzinfo=None)
            if is_schedule_due(schedule, now) and await asyncio.to_thread(
                claim_stock_price_schedule_run,
                schedule["schedule_type"],
                run_slot,
            ):
                result = await asyncio.to_thread(sync_stock_prices)
                if result.get("result") != "success":
                    logger.warning(
                        "자동 갱신 실패: %s",
                        result.get("message", "알 수 없는 오류"),
                    )
                else:
                    logger.info(
                        "자동 갱신 완료: %s",
                        result.get("message", ""),
                    )
            await asyncio.sleep(1)
        except asyncio.CancelledError:
            raise
        except Exception as error:
            logger.exception("스케줄 확인/실행 오류")
            await asyncio.sleep(60)
