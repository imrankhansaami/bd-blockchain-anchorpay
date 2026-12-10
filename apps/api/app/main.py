from __future__ import annotations

import asyncio
import logging
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import SessionLocal, init_db
from app.errors import AppError
from app.routers import (
    admin,
    auth,
    checkout,
    dashboard,
    escrows,
    fx,
    merchants,
    payments,
    public,
    settlements,
    webhooks,
)
from app.services import chain

logger = logging.getLogger("anchorpay")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")


async def _webhook_worker() -> None:
    from app.services import webhooks as webhook_service

    while True:
        await asyncio.sleep(max(settings.webhook_poll_seconds, 2))
        try:
            await asyncio.to_thread(_process_webhooks, webhook_service)
        except Exception as exc:  # noqa: BLE001
            logger.warning("webhook worker error: %s", exc)


def _process_webhooks(webhook_service) -> None:
    db = SessionLocal()
    try:
        webhook_service.process_pending(db)
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    if settings.seed_demo_data:
        from app.seed import seed_all

        db = SessionLocal()
        try:
            seed_all(db)
        except Exception as exc:  # noqa: BLE001
            db.rollback()
            logger.warning("demo seed skipped: %s", exc)
        finally:
            db.close()

    worker = None
    if settings.webhook_worker_enabled:
        worker = asyncio.create_task(_webhook_worker())
    app.state.webhook_worker = worker
    yield
    if worker is not None:
        worker.cancel()
        try:
            await worker
        except asyncio.CancelledError:
            pass


app = FastAPI(
    title="BD Blockchain AnchorPay API",
    version="1.0.0",
    description=(
        "Merchant payment gateway for Bangladesh and cross-border corridors, with "
        "double-entry settlement and permissioned on-chain proof anchors."
    ),
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID", "X-AnchorPay-Signature"],
)


@app.middleware("http")
async def request_context(request: Request, call_next):
    request_id = request.headers.get("x-request-id") or f"req_{uuid.uuid4().hex[:16]}"
    started = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Response-Time-Ms"] = f"{(time.perf_counter() - started) * 1000:.1f}"
    return response


@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "code": exc.code},
    )


app.include_router(auth.router, prefix="/api")
app.include_router(merchants.router, prefix="/api")
app.include_router(payments.router, prefix="/api")
app.include_router(payments.v1, prefix="/api")
app.include_router(checkout.checkout, prefix="/api")
app.include_router(checkout.links, prefix="/api")
app.include_router(settlements.router, prefix="/api")
app.include_router(settlements.v1, prefix="/api")
app.include_router(escrows.router, prefix="/api")
app.include_router(escrows.v1, prefix="/api")
app.include_router(webhooks.router, prefix="/api")
app.include_router(fx.router, prefix="/api")
app.include_router(fx.payouts, prefix="/api")
app.include_router(fx.v1, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(public.router, prefix="/api")


@app.get("/")
def root() -> dict:
    return {
        "name": "BD Blockchain AnchorPay API",
        "version": "1.0.0",
        "status": "ok",
        "docs": "/docs",
        "chain": chain.chain.health(),
    }


@app.get("/health")
def health() -> dict:
    from sqlalchemy import text

    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        database = "ok"
    except Exception as exc:  # noqa: BLE001
        database = f"error: {exc}"
    finally:
        db.close()
    chain_health = chain.chain.health()
    healthy = database == "ok" and (chain_health["healthy"] or chain_health["mode"] == "simulated")
    return {
        "status": "ok" if healthy else "degraded",
        "database": database,
        "chain": chain_health,
        "environment": settings.env,
    }
