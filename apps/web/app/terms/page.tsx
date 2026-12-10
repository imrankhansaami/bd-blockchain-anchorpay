import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Sandbox terms"
      updated="10 December 2026"
      intro="These terms cover the BD Blockchain AnchorPay reference implementation and sandbox. They are not a substitute for a live merchant agreement, which must be issued by the licensed operator."
    >
      <section className="space-y-3">
        <h2>1. What this is</h2>
        <p>
          BD Blockchain AnchorPay is a product and technology reference implementation for a merchant payment
          gateway, settlement ledger and permissioned proof anchor. The sandbox is provided for
          evaluation, development and demonstration. It is not a licensed payment service and does
          not move real money.
        </p>
      </section>

      <section className="space-y-3">
        <h2>2. Live operation</h2>
        <p>
          A live deployment requires a Bangladesh Bank Payment System Operator (PSO) or Payment
          Service Provider (PSP) licence, or an agreement with a licensed partner, plus bank and
          MFS acquiring agreements, PCI DSS validation and applicable data-protection compliance.
          Do not use the sandbox to collect real customer card data.
        </p>
      </section>

      <section className="space-y-3">
        <h2>3. Acceptable use</h2>
        <ul>
          <li>Do not use the sandbox for unlawful, fraudulent, gambling, adult or sanctioned activity.</li>
          <li>Do not attempt to move real funds, tokens or customer data through the demo.</li>
          <li>Do not probe, overload or reverse-engineer the service except with written permission.</li>
          <li>Do not represent the sandbox as a licensed payment service.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2>4. No warranty</h2>
        <p>
          The software is provided “as is”, without warranties of merchantability, fitness for a
          particular purpose, uptime or regulatory approval. Settlement proofs demonstrate
          inclusion in an anchored batch; they do not prove that a bank transfer occurred.
        </p>
      </section>

      <section className="space-y-3">
        <h2>5. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, the authors are not liable for indirect,
          incidental, special or consequential damages, loss of profits, or regulatory penalties
          arising from use of the sandbox.
        </p>
      </section>

      <section className="space-y-3">
        <h2>6. Contact</h2>
        <p>
          Questions: <a href="mailto:legal@anchorpay.dev" className="text-teal-700">legal@anchorpay.dev</a>.
          Governing law: Bangladesh, subject to the live operator&apos;s agreement.
        </p>
      </section>
    </LegalPage>
  );
}
