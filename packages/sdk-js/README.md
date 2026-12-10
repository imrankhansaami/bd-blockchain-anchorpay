# @anchorpay/node

Typed Node.js SDK for the BD Blockchain AnchorPay merchant API.

```bash
npm install @anchorpay/node
```

```ts
import { AnchorPay } from "@anchorpay/node";

const anchorpay = new AnchorPay({
  apiKey: process.env.ANCHORPAY_KEY!,
  // Local API: http://localhost:8000/api/v1
  baseUrl: "https://api.bdblockchainanchorpay.dev/v1",
});

const payment = await anchorpay.createPayment(
  {
    reference: "ORD-1042",
    amount_minor: 480_000,
    description: "Handwoven saree",
    customer_name: "Ayesha Rahman",
    customer_email: "ayesha@example.com",
  },
  "order-1042-attempt-1",
);

console.log(payment.checkout_url);
```

## Methods

- `createPayment(input, idempotencyKey?)`
- `getPayment(id)`, `listPayments(params)`, `refundPayment(id, input)`
- `createPaymentLink(input)`
- `listSettlements()`, `getSettlement(id)`, `getSettlementProof(settlementId, paymentId)`
- `getBalance()`
- `createEscrow(input)`, `getEscrow(id)`, `releaseEscrow(id)`, `refundEscrow(id)`

Errors throw `AnchorPayError` with `status` and `code`. Amounts are integer minor units
(poisha for BDT). Always pass an idempotency key on payment creation in production.
