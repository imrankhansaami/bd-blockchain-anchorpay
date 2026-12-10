from __future__ import annotations


class AppError(Exception):
    def __init__(self, status_code: int, detail: str, code: str | None = None):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail
        self.code = code or "error"


class NotFoundError(AppError):
    def __init__(self, detail: str = "Resource not found"):
        super().__init__(404, detail, "not_found")


class ConflictError(AppError):
    def __init__(self, detail: str = "Conflict"):
        super().__init__(409, detail, "conflict")


class ValidationError(AppError):
    def __init__(self, detail: str = "Invalid request"):
        super().__init__(422, detail, "validation_error")


class AuthError(AppError):
    def __init__(self, detail: str = "Not authenticated"):
        super().__init__(401, detail, "unauthorized")


class ForbiddenError(AppError):
    def __init__(self, detail: str = "Forbidden"):
        super().__init__(403, detail, "forbidden")
