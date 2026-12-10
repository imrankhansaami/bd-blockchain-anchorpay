# BD Blockchain AnchorPay Python SDK

```bash
pip install -e packages/sdk-python
```

```python
import os
from anchorpay import AnchorPay

anchorpay = AnchorPay(
    api_key=os.environ["ANCHORPAY_KEY"],
    # Local API: http://localhost:8000/api/v1
    base_url="https://api.bdblockchainanchorpay.dev/v1",
)

payment = anchorpay.create_payment(
    reference="ORD-1042",
    amount_minor=480_000,
    description="Handwoven saree",
    customer_name="Ayesha Rahman",
    customer_email="ayesha@example.com",
    idempotency_key="order-1042-attempt-1",
)

print(payment["checkout_url"])
```

## Methods

- `create_payment(...)`, `get_payment(id)`, `list_payments(...)`
- `refund_payment(id, amount_minor=None, reason=None)`
- `create_payment_link(...)`
- `list_settlements(...)`, `get_settlement(id)`, `get_settlement_proof(settlement_id, payment_id)`
- `get_balance()`
- `create_escrow(...)`, `get_escrow(id)`, `release_escrow(id)`, `refund_escrow(id)`

Errors raise `AnchorPayError` with `status` and `code`. Amounts are integer minor
units (poisha for BDT). The package/module name remains `anchorpay` for compatibility.
