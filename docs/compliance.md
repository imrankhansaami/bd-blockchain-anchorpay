# Compliance notes

> This is a product/engineering checklist, not legal advice. Confirm every item with Bangladesh
> Bank, BSEC where relevant, and qualified Bangladeshi counsel before going live.

## 1. Licensing perimeter

| Model | What it is | Capital / constraints |
|---|---|---|
| **PSO** (Payment System Operator) | Operates payment infrastructure / merchant acquiring / switching; cannot issue e-money | Baseline BDT 50 lakh under the 2014 procedure; draft PSO Regulation 2025 proposes service-based minimums (e.g. BDT 1 crore for digital merchant acquiring) and ongoing capital |
| **PSP** (Payment Service Provider) | Provides payment services directly, may issue e-money / instruments; settles through a bank | BDT 20 crore under the 2014 procedure; draft e-money rules retain ~BDT 20 crore and add a dedicated issuer category |
| **MFS** | Mobile financial services / e-money at scale | Bank/FI/government entity must hold 51%+ and control the board |
| **Bank partnership** | Use a licensed PSO/PSP/bank's rails | Fastest path for a software-first team; contract must define fund flow, settlement, chargebacks and data |

Key rules to design around:

- The **Payment and Settlement Systems Act, 2024** is the governing Act.
- A PSO cannot issue e-money; settlement must run through a scheduled bank.
- Draft PSO rules require a **Trust and Settlement Account (TSA)** covering outstanding merchant
  liabilities, with personal liability for directors/CEO/treasury officer on shortfalls.
- Draft rules require merchant KYC, written settlement agreements and settlement within **five
  working days**.
- 11 PSOs held valid licences as of 2026; the market is consolidating.

## 2. Crypto and blockchain

- **Crypto is effectively prohibited for retail use.** Bangladesh Bank FE Circular No. 24
  (15 Sep 2022) and the consolidated FEPD circular (29 Oct 2026) treat virtual assets/currencies
  as outside FERA 1947; facilitating exchange, transfer, trading or investment can be a cognizable
  offence with up to **7 years' imprisonment**.
- There is **no VASP licensing regime, no stablecoin regime, and no licensed crypto exchange**.
- The **National Blockchain Policy of Bangladesh 2026** promotes **permissioned/consortium**
  blockchain for government and enterprise (National Blockchain Infrastructure, sandbox) and
  explicitly leaves crypto trading to Bangladesh Bank and tokenized securities to BSEC.
- Therefore BD Blockchain AnchorPay uses a **permissioned settlement/audit ledger** and a **sandbox escrow
  token**. It does not accept, custody or settle crypto; it does not issue a public stablecoin.

## 3. Card and payment security

- PCI DSS: hosted checkout keeps PAN out of merchant servers (SAQ-A scope); the gateway itself
  needs the appropriate SAQ/ROC. Do not store CVV under any circumstance.
- 3-D Secure / issuer authentication for card payments.
- Tokenization for saved cards; never store raw PAN.
- Fraud controls: velocity, value, BIN/country, device fingerprint, blocklists, manual review.
- Chargeback workflow with evidence capture and scheme deadlines.
- Key management: API keys, webhook secrets and chain keys in a KMS/HSM.

## 4. Data protection

Bangladesh's 2025 data-governance framework (National Data Governance Ordinance, Personal Data
Protection Ordinance, Cyber Safety Ordinance) imposes purpose limitation, consent, security and
breach obligations. Practical steps:

- Collect the minimum KYC/payment data needed.
- Encrypt KYC documents at rest; restrict access to ops roles.
- Document retention: payment/ledger records for statutory periods; KYC per AML rules; marketing
  data shorter.
- Support data-subject requests (access, correction, deletion where lawful).
- Log access to sensitive records.
- Keep production data out of sandboxes.

## 5. Marketplace escrow

- The fiat leg should sit in a **Trust and Settlement Account** or a client-money arrangement
  approved by the bank/regulator.
- The on-chain escrow is a **state mirror**, not the legal source of funds.
- Terms must define:
  - when funds are considered received;
  - release conditions and timing;
  - dispute evidence and arbiter decision;
  - refunds, partial refunds and fees;
  - what happens if the seller disappears or the buyer abuses disputes.
- Consumer protection law and agency/trust law may apply; have counsel review the flow.
- Do not call the escrow "guaranteed" unless the legal structure supports it.

## 6. Cross-border

- Outward remittance/FX requires an **Authorised Dealer (AD) bank** and Bangladesh Bank approvals.
- The sandbox quote screen is not a live FX quote; production needs:
  - corridor partner/KYB;
  - beneficiary sanctions screening;
  - purpose code and invoice/contract;
  - FX rate source and markup disclosure;
  - settlement via the AD bank;
  - reporting to Bangladesh Bank/BFIU as required.
- Stablecoin legs may be legal in the counterparty jurisdiction but **not** for the Bangladesh leg;
  structure the corridor with licensed institutions only.

## 7. AML/CFT and sanctions

- Customer/merchant due diligence (CDD/EDD), beneficial ownership, PEP and sanctions screening.
- Transaction monitoring rules and STR filing to BFIU.
- Record keeping for the statutory period.
- Suspicious activity escalation and account freeze procedure.
- Chain analytics are not a substitute for regulated AML controls.

## 8. Consumer protection and disclosures

- Publish fees, FX markup, settlement timelines and refund timelines **before** payment.
- Provide Bangla and English policies.
- Give a receipt with a reference and a support channel.
- Explain chargeback rights and escrow dispute steps.
- Do not advertise "instant" settlement if the bank payout is T+1.
- Do not use "bank-grade" or "licensed" claims without evidence.

## 9. Go-live evidence pack

- Licence/partner agreement and board approvals.
- Fund-flow diagram and TSA reconciliation.
- PCI DSS attestation and network diagram.
- AML/CFT policy, risk assessment and screening vendor.
- Data-protection impact assessment.
- Penetration test and remediation closure.
- Incident response plan and status page.
- Merchant agreement, refund policy and privacy notice.
- Chain governance document, key ceremony and node list.
- Pilot scope, success metrics and rollback plan.

## 10. Sources to verify

- Bangladesh Bank Payment Systems Department: https://www.bb.org.bd/en/index.php/financialsystems/paysystems
- Payment and Settlement Systems Act, 2024
- Draft PSO Regulation 2025: https://www.bb.org.bd/aboutus/draftguinotification/guideline/PSO_Regulation.pdf
- FE Circular No. 24 (2022) and the consolidated FEPD circular (Oct 2026)
- National Blockchain Policy of Bangladesh 2026 (ICT Division)
- PCI DSS 4.0.1
- Bangladesh Personal Data Protection Ordinance, 2025 (and related ordinances)
