import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy notice"
      updated="10 December 2026"
      intro="This notice explains what the BD Blockchain AnchorPay sandbox stores, why, and how to remove it. It is a template for the live operator to adapt under Bangladesh's data-protection framework."
    >
      <section className="space-y-3">
        <h2>1. Data we store</h2>
        <ul>
          <li>Account data: name, email, password hash, role and merchant profile.</li>
          <li>Merchant data: legal name, business type, website, KYB status and a hash of the KYC package.</li>
          <li>Payment data: order reference, amount, fee, method, status, events and risk flags.</li>
          <li>Operational data: API key hashes, webhook delivery logs, audit logs and request IDs.</li>
        </ul>
        <p>
          The sandbox does not store full card numbers, CVVs or wallet PINs. Test card inputs are
          processed in memory by the simulator and are not persisted.
        </p>
      </section>

      <section className="space-y-3">
        <h2>2. Why we store it</h2>
        <p>
          To operate the sandbox, demonstrate the payment lifecycle, produce settlement proofs,
          prevent abuse and debug integrations. In production, the lawful basis and retention
          periods must be defined by the licensed operator.
        </p>
      </section>

      <section className="space-y-3">
        <h2>3. Sharing</h2>
        <p>
          Sandbox data is not sold. Webhook payloads are sent only to endpoints the merchant
          configures. In production, data may be shared with the acquiring bank, MFS provider,
          card scheme, regulator or auditor as required by law and scheme rules.
        </p>
      </section>

      <section className="space-y-3">
        <h2>4. Security</h2>
        <ul>
          <li>Passwords are hashed with Argon2; API keys are stored as SHA-256 hashes.</li>
          <li>Webhook payloads are signed with HMAC-SHA256.</li>
          <li>Card data is designed to stay out of merchant servers (hosted checkout scope).</li>
          <li>Access is role-based; admin actions are written to the audit log.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>5. Your choices</h2>
        <p>
          You can request export or deletion of your sandbox account and merchant data by emailing{" "}
          <a href="mailto:privacy@anchorpay.dev" className="text-teal-700">privacy@anchorpay.dev</a>.
          Audit and settlement records may be retained where required for dispute or regulatory
          purposes.
        </p>
      </section>

      <section className="space-y-3">
        <h2>6. Cookies and local storage</h2>
        <p>
          The dashboard stores a session token in local storage. No advertising or cross-site
          tracking cookies are used in the sandbox.
        </p>
      </section>
    </LegalPage>
  );
}
