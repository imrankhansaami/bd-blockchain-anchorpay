import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Refund policy" };

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refund & settlement policy"
      updated="10 December 2026"
      intro="A clear refund policy is a trust product. This template defines the sandbox behaviour and the questions a live operator must answer in its merchant agreement."
    >
      <section className="space-y-3">
        <h2>1. Merchant-initiated refunds</h2>
        <p>
          A merchant can refund a captured payment in full or in part from the dashboard or API.
          The fee is reversed proportionally. The refund is posted to the double-entry ledger and
          the payment status becomes <span className="mono">refunded</span> or{" "}
          <span className="mono">partially_refunded</span>.
        </p>
      </section>

      <section className="space-y-3">
        <h2>2. Timelines</h2>
        <ul>
          <li>Sandbox: the ledger posts immediately; the UI reflects the new balance.</li>
          <li>Card refunds: typically 3–10 business days depending on the issuer.</li>
          <li>MFS refunds: typically 1–5 business days depending on the wallet.</li>
          <li>Bank transfers: typically 1–3 business days after bank processing.</li>
        </ul>
        <p>
          These are targets, not guarantees. The live operator must publish the actual timelines in
          its merchant agreement and customer-facing policy.
        </p>
      </section>

      <section className="space-y-3">
        <h2>3. Chargebacks</h2>
        <p>
          Card chargebacks follow the scheme rules. The merchant is responsible for evidence and
          for the disputed amount if the case is lost. The gateway may place a reserve or debit the
          merchant payable balance. Escrow disputes are resolved by an authorised arbiter.
        </p>
      </section>

      <section className="space-y-3">
        <h2>4. Settlement</h2>
        <p>
          A settlement batch groups eligible captured payments. Once anchored and paid, the
          merchant payable balance is reduced. A refund after payout can create a negative balance,
          which is recovered from future settlements or the merchant reserve.
        </p>
      </section>

      <section className="space-y-3">
        <h2>5. Onboarding fees</h2>
        <p>
          This sandbox has no onboarding fee. A live operator should disclose any setup fee,
          whether it is refundable, and whether it is credited against future volume. The policy
          must be shown before payment, not after.
        </p>
      </section>

      <section className="space-y-3">
        <h2>6. How to request a refund</h2>
        <p>
          Use the payment detail in the merchant dashboard, the refund API, or email{" "}
          <a href="mailto:support@anchorpay.dev" className="text-teal-700">support@anchorpay.dev</a>{" "}
          with the payment ID, amount and reason. Include the merchant reference to avoid duplicate
          refunds.
        </p>
      </section>
    </LegalPage>
  );
}
