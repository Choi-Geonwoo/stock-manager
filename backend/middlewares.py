"""요청·응답 로깅 미들웨어를 제공한다."""

import logging
import time

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger("stock_manager.http")


class LoggingMiddleware(BaseHTTPMiddleware):
    """요청을 전달하고 처리 상태와 소요 시간을 기록한다."""

    async def dispatch(self, request: Request, call_next):
        started_at = time.perf_counter()
        response = await call_next(request)
        elapsed_ms = (time.perf_counter() - started_at) * 1000
        logger.info(
            "%s %s -> %s (%.2fms)",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
        )
        return response