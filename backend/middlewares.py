"""요청·응답 로깅 미들웨어를 제공한다."""

import time
from datetime import datetime
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware

class LoggingMiddleware(BaseHTTPMiddleware):
    """요청과 응답 정보를 공통 형식으로 로그에 남긴다."""

    async def dispatch(self, request: Request, call_next):
        """요청을 전달하고 처리 상태와 소요 시간을 기록한다."""
        now = datetime.now()
        timestamp = f"({now.strftime('%Y%m%d_%H%M%S')}_{str(now.microsecond)[:3]})"
        start_time = time.time()
        print("□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■")
        print(f"[{timestamp}] [REQ] {request.method} {request.url.path}")

        response = await call_next(request)

        process_time = (time.time() - start_time) * 1000
        print(f"[{timestamp}] [RES] {request.method} {request.url.path} - Status: {response.status_code} ({process_time:.2f}ms)")
        print("□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■□■")
        return response