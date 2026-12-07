"""FastAPI entry point."""

import logging
import uuid
from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.core.logging import CORRELATION_HEADER, configure_logging, correlation_id_var
from app.routers import audit, auth, dashboard, patients, reports, scans, users

API_PREFIX = "/api"
logger = logging.getLogger(__name__)


def create_app() -> FastAPI:
    configure_logging()
    settings = get_settings()
    app = FastAPI(title="NeuroCare Screening Support API", docs_url="/api/docs")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def correlation_middleware(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        # Never trust a client-sent id as-is in logs: regenerate unless it is a valid UUID.
        incoming = request.headers.get(CORRELATION_HEADER, "")
        try:
            correlation_id = str(uuid.UUID(incoming))
        except ValueError:
            correlation_id = str(uuid.uuid4())
        token = correlation_id_var.set(correlation_id)
        try:
            response = await call_next(request)
        finally:
            correlation_id_var.reset(token)
        response.headers[CORRELATION_HEADER] = correlation_id
        return response

    register_error_handlers(app)

    for router in (
        auth.router,
        patients.router,
        scans.router,
        reports.router,
        users.router,
        audit.router,
        dashboard.router,
    ):
        app.include_router(router, prefix=API_PREFIX)

    @app.get("/health", include_in_schema=False)
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
