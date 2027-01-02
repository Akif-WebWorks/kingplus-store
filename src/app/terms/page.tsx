import type { Metadata } from "next";
import Link from "next/link";
import { getPublicSettings } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";
import { InfoPageShell } from "@/components/InfoPageShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms & Conditions | KingPlus Pakistan",
  description:
    "Terms and conditions for shopping Irish Fabric Shirts and Thermal Henleys on kingplus.store — PKR pricing, Cash on Delivery, shipping timelines, and exchanges in Pakistan.",
  path: "/terms",
});

export default async function TermsPage() {
  const settings = await getPublicSettings();

  return (
    <InfoPageShell
      eyebrow="Legal · Updated January 2027"
      title="Terms & Conditions"
      subtitle="Clear, straightforward terms for shopping with KingPlus across Pakistan."
      brandName={settings.brandName}
      tagline={settings.tagline}
      whatsappNumber={settings.whatsappNumber}
      supportEmail={settings.supportEmail}
    >
      <h2>1. General</h2>
      <p>
        By accessing or placing an order on <strong>kingplus.store</strong>, you
        agree to these Terms &amp; Conditions. We may update these terms from
        time to time as collections and policies evolve.
      </p>

      <h2>2. Pricing &amp; Currency</h2>
      <p>
        All prices are displayed in Pakistani Rupees (<strong>Rs. / PKR</strong>
        ). Standard delivery is <strong>Rs. 250</strong> nationwide and{" "}
        <strong>FREE on orders of Rs. 5,000 or more</strong> (including the
        6-Pack Thermal Henley, 3-Pack Irish Fabric Shirt, and 6-Pack Irish
        Fabric Shirt bundles).
      </p>

      <h2>3. Order Confirmation &amp; COD</h2>
      <p>
        Cash on Delivery (COD) orders may be confirmed via WhatsApp, email, or
        phone call prior to dispatch. KingPlus reserves the right to cancel
        unconfirmed, duplicate, or incomplete orders.
      </p>

      <h2>4. Product Color Disclaimer</h2>
      <p>
        Due to differences in studio lighting, camera sensors, and phone/monitor
        display settings, actual garment color may vary slightly from the photos
        shown on screen.
      </p>

      <h2>5. Delivery Timelines</h2>
      <p>
        Major cities (Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad)
        typically receive orders within <strong>2–4 working days</strong>.
        Outstation areas may take <strong>4–6 working days</strong>. Weather,
        public holidays, or courier delays are outside our direct control.
      </p>

      <h2>6. Exchanges &amp; Returns</h2>
      <p>
        All exchanges are governed by our{" "}
        <Link href="/return-policy" className="kp-inline-link">
          Return &amp; Exchange Policy
        </Link>
        .
      </p>

      <h2>7. Governing Law</h2>
      <p>
        These terms are governed by the laws of the Islamic Republic of
        Pakistan. For any questions, reach us on our{" "}
        <Link href="/contact" className="kp-inline-link">
          Contact Us
        </Link>{" "}
        page.
      </p>
    </InfoPageShell>
  );
}
