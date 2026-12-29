import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";

export const metadata: Metadata = {
  title: "Privacy Policy (Kenya DPA 2019)",
  description: "How SafariCargo (Demo) handles personal data under the Kenya Data Protection Act, 2019.",
};

export default function PrivacyPage() {
  return (
    <PublicShell>
      <main id="main-content" className="mx-auto max-w-3xl space-y-6 px-4 py-10 text-sm leading-relaxed text-[var(--color-ink)]">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-steel)]">
            Kenya Data Protection Act, 2019 · Demo Notice
          </span>
          <h1 className="mt-1 text-3xl font-bold text-[var(--color-navy)]">Privacy Policy</h1>
          <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-canvas)] p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-bold text-[var(--color-navy)]">1. Who we are</h2>
          <p>
            SafariCargo (Demo) is a demonstration road-freight operations platform based in Nairobi, Kenya. Contact email: <strong>hello@safaricargo.example</strong>. Street address and phone: To be added.
          </p>

          <h2 className="pt-3 text-base font-bold text-[var(--color-navy)]">2. Personal data we collect</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Quote requests:</strong> name or company name, phone number, optional email, and cargo route details.</li>
            <li><strong>Shipment dispatch records:</strong> customer contact details, assigned driver, truck plate, status timestamps, and uploaded shipping documents (invoices, customs papers, proof of delivery).</li>
            <li><strong>Staff and driver accounts:</strong> work email, phone number, role, and salted cryptographic password hashes.</li>
          </ul>

          <h2 className="pt-3 text-base font-bold text-[var(--color-navy)]">3. Lawful basis & public tracking privacy</h2>
          <p>
            We process quote requests based on your explicit consent and shipment records to perform freight delivery services. Public shipment tracking displays only the route corridor, border post, and status timeline — never customer names, phone numbers, driver identities, or fees. We do not use third-party advertising cookies or behavioral analytics.
          </p>

          <h2 className="pt-3 text-base font-bold text-[var(--color-navy)]">4. Retention & your rights under Kenya DPA 2019</h2>
          <p>
            Sample quotes expire after 7 days and are retained for up to 90 days. Completed shipment and tax records are kept for up to 7 years. Under the Data Protection Act, 2019, you may request access to, correction of, or deletion of your personal data by emailing <strong>hello@safaricargo.example</strong>, or lodge a complaint with the Office of the Data Protection Commissioner (ODPC) in Kenya.
          </p>
        </section>
      </main>
    </PublicShell>
  );
}
