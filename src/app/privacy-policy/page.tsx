import type { Metadata } from "next";
import { getPublicSettings } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";
import { InfoPageShell } from "@/components/InfoPageShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy | KingPlus Pakistan",
  description:
    "How KingPlus (kingplus.store) collects, protects, and uses customer information for Cash on Delivery orders and support across Pakistan.",
  path: "/privacy-policy",
});

export default async function PrivacyPolicyPage() {
  const settings = await getPublicSettings();
  const email = settings.supportEmail || "orders@kingplus.store";

  return (
    <InfoPageShell
      eyebrow="Legal · Updated December 2026"
      title="Privacy Policy"
      subtitle="Your trust matters to us. Here is how we collect, protect, and use your information at kingplus.store."
      brandName={settings.brandName}
      tagline={settings.tagline}
      whatsappNumber={settings.whatsappNumber}
      supportEmail={email}
    >
      <h2>1. Information We Collect</h2>
      <p>
        When you place a Cash on Delivery order or browse{" "}
        <strong>kingplus.store</strong>, we may collect:
      </p>
      <ul>
        <li>Your full name, phone / WhatsApp number, and optional email address.</li>
        <li>Delivery city, street address, and optional order instructions.</li>
        <li>Selected product sizes, colors, quantities, and order history.</li>
        <li>Basic browser/session data (e.g. shopping bag, dark/light theme preference, and analytics cookies).</li>
      </ul>

      <h2>2. How We Use Your Information</h2>
      <ul>
        <li>To confirm, pack, and deliver your orders via courier across Pakistan.</li>
        <li>To send order confirmations and dispatch tracking updates by WhatsApp or email.</li>
        <li>To assist with exchanges, size swaps, and customer support requests.</li>
        <li>To improve store performance and measure advertising effectiveness.</li>
      </ul>

      <h2>3. Cookies &amp; Advertising Tools</h2>
      <p>
        We may use standard cookies and Meta Pixel / Conversions API to measure
        store visits, cart actions, and completed purchases so we can show more
        relevant collections and avoid wasting ads on irrelevant audiences. You
        may disable cookies anytime inside your browser settings.
      </p>

      <h2>4. Data Sharing &amp; Security</h2>
      <p>
        We <strong>never sell or rent</strong> your personal information. Order
        details are shared only with trusted courier partners and messaging
        services solely to fulfill and confirm your order.
      </p>

      <h2>5. Your Rights &amp; Contact</h2>
      <p>
        If you would like your stored order contact information updated or
        removed, please email{" "}
        <a href={`mailto:${email}`} className="kp-inline-link">
          {email}
        </a>{" "}
        or contact us via WhatsApp.
      </p>
    </InfoPageShell>
  );
}
