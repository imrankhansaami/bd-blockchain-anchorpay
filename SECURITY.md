# Security policy

## Reporting

Email `security@anchorpay.dev` with a description, reproduction steps and impact. Do not open a
public issue for a suspected vulnerability. We aim to acknowledge within 2 business days.

## Scope

- API authentication and authorization
- Payment state machine and idempotency
- Ledger integrity
- Settlement Merkle proofs and chain adapter
- Checkout card-data handling
- Webhook signing and replay
- Smart contracts

## Out of scope

- Denial of service through unrealistic traffic
- Social engineering
- Vulnerabilities in the sandbox's fake bank/MFS behavior
- Browser extensions that modify page HTML

## Safe harbor

Good-faith research on the local sandbox is welcome. Do not access other users' data, move real
funds, or test against production without written permission. This repository is a reference
implementation and has not been certified for live payment processing.
