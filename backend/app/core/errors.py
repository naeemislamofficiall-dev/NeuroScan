"""One error shape for the whole API. Raw errors and stack traces never reach the client."""

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.logging import correlation_id_var

logger = logging.getLogger(__name__)

GENERIC_MESSAGES = {
    400: "The request could not be processed.",
    401: "Please log in to continue.",
    403: "You do not have permission to do this.",
    404: "Not found.",
    422: "Some fields are invalid.",
    423: "Account is temporarily locked.",
    501: "This feature is not available yet.",
}
DEFAULT_MESSAGE = "Something went wrong. Please try again."


class ApiError(Exception):
    def __init__(self, status_code: int, code: str, message: str | None = None) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message or GENERIC_MESSAGES.get(status_code, DEFAULT_MESSAGE)


def not_implemented() -> ApiError:
    return ApiError(501, "not_implemented")


def _body(status_code: int, code: str, message: str) -> JSONResponse:
    content = {
        "error": {
            "code": code,
            "message": message,
            "correlation_id": correlation_id_var.get(),
        }
    }
    return JSONResponse(status_code=status_code, content=content)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError) -> JSONResponse:
        return _body(exc.status_code, exc.code, exc.message)

    @app.exception_handler(StarletteHTTPException)
    async def _http_error(_: Request, exc: StarletteHTTPException) -> JSONResponse:
        message = GENERIC_MESSAGES.get(exc.status_code, DEFAULT_MESSAGE)
        return _body(exc.status_code, "http_error", message)

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_: Request, __: RequestValidationError) -> JSONResponse:
        return _body(422, "validation_error", GENERIC_MESSAGES[422])

    @app.exception_handler(Exception)
    async def _unhandled(_: Request, exc: Exception) -> JSONResponse:
        logger.error("unhandled error", exc_info=exc)
        return _body(500, "internal_error", DEFAULT_MESSAGE)
