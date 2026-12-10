from __future__ import annotations

import json
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


class AnchorPayError(Exception):
    """An error returned by the BD Blockchain AnchorPay API."""

    def __init__(self, message: str, status: int, code: str | None = None):
        super().__init__(message)
        self.status = status
        self.code = code


class AnchorPay:
    """Synchronous BD Blockchain AnchorPay API client.

    Amounts are integer minor units (poisha for BDT). Use idempotency keys on
    payment creation so retries never double-charge.
    """

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://api.bdblockchainanchorpay.dev/v1",
        timeout: int = 30,
    ):
        if not api_key:
            raise ValueError("api_key is required")
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def _request(
        self,
        method: str,
        path: str,
        body: dict[str, Any] | None = None,
        idempotency_key: str | None = None,
    ) -> Any:
        headers = {
            "X-API-Key": self.api_key,
            "Accept": "application/json",
        }
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        if idempotency_key:
            headers["Idempotency-Key"] = idempotency_key

        request = Request(
            f"{self.base_url}{path}",
            data=data,
            headers=headers,
            method=method,
        )
        try:
            with urlopen(request, timeout=self.timeout) as response:
                raw = response.read().decode("utf-8")
                return json.loads(raw) if raw else None
        except HTTPError as exc:
            raw = exc.read().decode("utf-8")
            payload: dict[str, Any] = {}
            try:
                payload = json.loads(raw) if raw else {}
            except json.JSONDecodeError:
                payload = {"detail": raw}
            raise AnchorPayError(
                payload.get("detail", f"Request failed with {exc.code}"),
                exc.code,
                payload.get("code"),
            ) from exc
        except URLError as exc:
            raise AnchorPayError(f"Network error: {exc.reason}", 0, "network_error") from exc

    @staticmethod
    def _query(params: dict[str, Any] | None) -> str:
        if not params:
            return ""
        cleaned = {key: value for key, value in params.items() if value is not None}
        return f"?{urlencode(cleaned)}" if cleaned else ""

    def create_payment(
        self,
        *,
        reference: str,
        amount_minor: int,
        currency: str = "BDT",
        description: str | None = None,
        customer_name: str | None = None,
        customer_email: str | None = None,
        customer_phone: str | None = None,
        success_url: str | None = None,
        cancel_url: str | None = None,
        metadata: dict[str, Any] | None = None,
        idempotency_key: str | None = None,
    ) -> dict[str, Any]:
        body = {
            "reference": reference,
            "amount_minor": amount_minor,
            "currency": currency,
            "description": description,
            "customer_name": customer_name,
            "customer_email": customer_email,
            "customer_phone": customer_phone,
            "success_url": success_url,
            "cancel_url": cancel_url,
            "metadata": metadata or {},
        }
        return self._request(
            "POST",
            "/payments",
            {key: value for key, value in body.items() if value is not None},
            idempotency_key,
        )

    def get_payment(self, payment_id: str) -> dict[str, Any]:
        return self._request("GET", f"/payments/{payment_id}")

    def list_payments(self, **params: Any) -> dict[str, Any]:
        return self._request("GET", f"/payments{self._query(params)}")

    def refund_payment(
        self,
        payment_id: str,
        amount_minor: int | None = None,
        reason: str | None = None,
    ) -> dict[str, Any]:
        body = {"amount_minor": amount_minor, "reason": reason}
        return self._request(
            "POST",
            f"/payments/{payment_id}/refund",
            {key: value for key, value in body.items() if value is not None},
        )

    def create_payment_link(self, **payload: Any) -> dict[str, Any]:
        return self._request("POST", "/payment-links", payload)

    def create_settlement(self, speed: str = "t1") -> dict[str, Any]:
        return self._request("POST", "/settlements", {"speed": speed})

    def list_settlements(self, **params: Any) -> dict[str, Any]:
        return self._request("GET", f"/settlements{self._query(params)}")

    def get_settlement(self, settlement_id: str) -> dict[str, Any]:
        return self._request("GET", f"/settlements/{settlement_id}")

    def get_settlement_proof(self, settlement_id: str, payment_id: str) -> dict[str, Any]:
        return self._request(
            "GET", f"/settlements/{settlement_id}/proof/{payment_id}"
        )

    def get_balance(self) -> dict[str, Any]:
        return self._request("GET", "/balance")

    def create_escrow(self, **payload: Any) -> dict[str, Any]:
        return self._request("POST", "/escrows", payload)

    def get_escrow(self, escrow_id: str) -> dict[str, Any]:
        return self._request("GET", f"/escrows/{escrow_id}")

    def release_escrow(self, escrow_id: str) -> dict[str, Any]:
        return self._request("POST", f"/escrows/{escrow_id}/release")

    def refund_escrow(self, escrow_id: str) -> dict[str, Any]:
        return self._request("POST", f"/escrows/{escrow_id}/refund", {})
