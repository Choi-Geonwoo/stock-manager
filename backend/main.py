"""FastAPI 앱과 미들웨어 및 라우터를 구성한다."""

import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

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

env_path = Path(__file__).resolve().parent.parent / ".env"
if env_path.exists():
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))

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

