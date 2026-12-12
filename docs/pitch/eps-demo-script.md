# EPS × AnchorPay — live demo and talk track

**Audience:** EPS founder and one technical/ops lead  
**Ask:** a 30-day technical collaboration, not a procurement decision  
**Positioning:** an add-on settlement and audit layer beside the EPS gateway, not a replacement  
**Language:** English delivery, with a Bangla summary at the end

> This is a private technical proposal. The EPS name is used for context only; no endorsement
> or partnership is implied.

---

## Before the meeting

Open these in separate tabs:

1. **Pitch page:** `/pitch/eps`
2. **Hosted checkout:** `/checkout/demo_checkout_001` — card `4242 4242 4242 4242`, any future expiry, any CVV
3. **Proof verifier:** `/verify` — the static preview preloads a real keccak256 proof
4. **Invoice:** `/invoice/demo`
5. **Channels & EMI:** `/#payment-methods`
6. **Full stack (optional):** run `docker compose up --build` or the API + web + Hardhat commands
   from the README; merchant `merchant@anchorpay.dev` / `Merchant123!`, admin
   `admin@anchorpay.dev` / `Admin123!`

Check that the proof verifier shows **“Verified in your browser”** before the call. On the static
preview the on-chain status is **simulated** by design; the local stack can anchor on Hardhat.

---

## 10-minute run sheet

### 0:00–1:30 — Frame the conversation

> “EPS already moves the money. I’m not here to replace the gateway, the licence or the merchant
> relationship. I want to add one layer: a proof that a settlement batch is complete and was not
> changed after the fact.”

Show the **pitch page**:

- Keep: EPS gateway, checkout, brand, acquiring, merchant relationships.
- Add: sidecar ledger, one Merkle root per batch, a public verifier.
- Pilot: 30 days, one batch, no production traffic.

### 1:30–3:00 — The gap

> “The payment is digital. The evidence is still a spreadsheet, a bank statement and an inbox.
> When a merchant disputes a payout, three teams reconstruct the same batch from three systems.
> That is the cost I want to remove.”

Use the three “gap” cards: reconciliation, disputes, new products (escrow/cross-border).

### 3:00–5:30 — The live demo

1. **Checkout:** open `/checkout/demo_checkout_001`; pay with the sandbox card. Point out the
   methods: cards, bKash, Nagad, Rocket, bank and Bangla QR.
2. **Proof:** open `/verify`; show the preloaded proof. Walk through:
   - the leaf commits to the payment,
   - the proof path hashes to the root,
   - the browser recomputes it without calling the API,
   - customer data is not in the proof.
3. **Invoice:** open `/invoice/demo`; show the invoice, print/save-PDF and the pay link.
4. **Channels:** open `/#payment-methods`; show the EMI calculator and Bangla QR.

> “The customer experience does not change. The merchant gets a receipt they can verify. The
> bank and auditor get the same receipt.”

### 5:30–7:30 — How the layer works

Show the **“One payment. Four proofs.”** flow on the pitch page:

1. EPS checkout captures the payment.
2. A sidecar ledger posts the double-entry journal.
3. The settlement batch gets a Merkle root.
4. The root is anchored on a permissioned chain; the merchant, bank and auditor verify it.

Key lines:

- “No customer row ever goes on-chain. Only hashes and the batch root.”
- “The chain is permissioned. No public token, no stablecoin, no crypto custody.”
- “If EPS disappears tomorrow, the merchant still has a verifiable receipt.”

### 7:30–9:00 — The pilot

Show the 30-day plan:

- Week 1: mirror one historical settlement batch through a webhook/file.
- Week 2: reconcile the double-entry journal against the EPS batch.
- Week 3: anchor the Merkle root on a permissioned test chain.
- Week 4: hand over the verifier and review the numbers.

What we need from EPS:

- one ops/settlement engineer for a weekly 45-minute review,
- one historical batch and its bank reference,
- a sandbox merchant and an NDA.

Success metrics:

- 100% of batch items reconciled,
- proof verified in under 5 seconds,
- zero customer rows on-chain,
- no production traffic or customer data required.

### 9:00–10:00 — The ask and next step

> “This is a technical collaboration, not a purchase order. Give us one batch and one engineer
> for 30 days. If the proof does not reconcile, you walk away with a documented result and no
> production dependency.”

Close with:

- “Which settlement batch would be the least risky to start with?”
- “Who on your side owns reconciliation today?”
- “Can we book the week-one working session before we leave?”

---

## Objection handling

**“Is this crypto?”**  
No. There is no public token, no exchange, no custody and no retail crypto. The chain is a
permissioned audit ledger for batch roots; customer data stays off-chain.

**“Do we have to replace our gateway?”**  
No. EPS keeps the checkout, brand, acquiring and merchant relationship. AnchorPay runs beside it
as a settlement/audit layer.

**“Why a chain instead of a database?”**  
A shared database has one administrator. A permissioned chain gives the merchant, bank and
auditor the same append-only root and the ability to verify independently. The proof is portable
and does not depend on trusting one operator’s export.

**“What about Bangladesh Bank and PCI DSS?”**  
The production model is a licensed PSO/PSP or a partnership with EPS’s existing licence, bank and
MFS agreements, and PCI DSS validation. The sandbox is a reference implementation; it does not
claim a licence. Card data stays in the hosted checkout; only hashes and settlement totals touch
the chain.

**“How much does it cost?”**  
The 30-day pilot is scoped as a technical collaboration. Commercial terms are discussed only
after the batch reconciles. No production traffic means no acquiring or scheme fees.

**“What if it fails?”**  
The pilot ends with a written reconciliation report. EPS keeps the data and the learning, and
there is no production dependency to unwind.

**“Why now?”**  
Escrow, cross-border and marketplace payouts all need a shared settlement record. Adding the
proof layer now makes those products easier to sell to banks and auditors later.

---

## Bangla summary

- ইপিএসের গেটওয়ে, চেকআউট, ব্র্যান্ড ও অ্যাকোয়ারিং অপরিবর্তিত থাকবে।
- প্রতিটি সেটেলমেন্ট ব্যাচের জন্য ডাবল-এন্ট্রি লেজার ও মার্কল প্রুফ যোগ হবে।
- মার্চেন্ট, ব্যাংক ও অডিটর একটি পাবলিক ভেরিফায়ার দিয়ে প্রুফ যাচাই করতে পারবেন।
- কোনো পাবলিক টোকেন বা ক্রিপ্টো কাস্টডি নেই; গ্রাহক ডেটা অফ-চেইন থাকবে।
- ৩০ দিনের টেকনিক্যাল পাইলট—একটি ব্যাচ, কোনো প্রোডাকশন ট্রাফিক ছাড়াই।

---

## One-line close

> “EPS already moves the money. Let’s make the settlement something the merchant, the bank and the
> auditor can prove.”
