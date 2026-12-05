"""FastAPI 앱과 미들웨어 및 라우터를 구성한다."""

import asyncio
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse

from database import load_env_file
from middlewares import LoggingMiddleware
from routers.balance import router as balance_router
from routers.bank import router as bank_router
from routers.calendar import router as calendar_router
from routers.dart_financials import router as dart_financials_router
from routers.dividend import router as dividend_router
from routers.nation import router as nation_router
from routers.stock import router as stock_router
from routers.stock_price import router as stock_price_router
from routers.trade import router as trade_router
from routers.item_category import router as item_category_router
from routers.user_institution_input import router as user_institution_input_router
from services.stock_price_service import initialize_stock_price_schedule
from utils.stock_price_scheduler import run_stock_price_scheduler
from utils.upload_storage import UPLOAD_DIRECTORY

load_env_file()

@asynccontextmanager
async def lifespan(_app):
    """주가 스케줄러를 앱 수명 주기에 연결한다."""
    initialize_stock_price_schedule()
    scheduler_task = asyncio.create_task(run_stock_price_scheduler())
    try:
        yield
    finally:
        scheduler_task.cancel()
        try:
            await scheduler_task
        except asyncio.CancelledError:
            pass


app = FastAPI(lifespan=lifespan)


@app.exception_handler(HTTPException)
async def http_exception_handler(_request: Request, exc: HTTPException):
    """HTTP 예외를 프론트가 처리하기 쉬운 공통 응답 형식으로 변환한다."""
    message = exc.detail if isinstance(exc.detail, str) else "요청을 처리할 수 없습니다."
    return JSONResponse(
        status_code=exc.status_code,
        content={"result": "error", "message": message},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, _exc: Exception):
    """처리되지 않은 서버 오류의 상세 정보를 응답에서 숨긴다."""
    return JSONResponse(
        status_code=500,
        content={"result": "error", "message": "서버 내부 오류가 발생했습니다."},
    )

app.add_middleware(LoggingMiddleware)

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 저장된 첨부 파일을 브라우저에서 미리보기 위해 정적 경로로 노출한다.
UPLOAD_DIRECTORY.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIRECTORY), name="uploads")

app.include_router(bank_router)
app.include_router(nation_router)
app.include_router(stock_router)
app.include_router(stock_price_router)
app.include_router(trade_router)
app.include_router(dividend_router)
app.include_router(dart_financials_router)
app.include_router(calendar_router)
app.include_router(balance_router)
app.include_router(item_category_router)
app.include_router(user_institution_input_router)
