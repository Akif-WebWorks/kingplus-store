import type { Metadata } from "next";
import Link from "next/link";
import { getPublicSettings } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";
import { InfoPageShell } from "@/components/InfoPageShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "7-Day Return & Exchange Policy | KingPlus Pakistan",
  description:
    "Read KingPlus's easy 7-day size and defect exchange policy for all Irish Shirts and Thermal Henleys delivered Cash on Delivery across Pakistan.",
  path: "/return-policy",
  keywords: [
    "KingPlus return policy",
    "KingPlus exchange policy Pakistan",
    "7 day size exchange menswear Pakistan",
  ],
});

export default async function ReturnPolicyPage() {
  const settings = await getPublicSettings();

  return (
    <InfoPageShell
      eyebrow="Customer Promise · 7-Day Guarantee"
      title="Return & Exchange Policy"
      subtitle="Wrong size or received a damaged item? Our 7-day easy exchange policy keeps every order stress-free."
      brandName={settings.brandName}
      tagline={settings.tagline}
      whatsappNumber={settings.whatsappNumber}
      supportEmail={settings.supportEmail}
    >
      <h2>7-Day Easy Exchange Window</h2>
      <p>
        You may request a <strong>size exchange</strong> or{" "}
        <strong>replacement for a defective/wrong item</strong> within{" "}
        <strong>7 calendar days</strong> of receiving your parcel anywhere in
        Pakistan.
      </p>

      <h2>Eligibility Conditions</h2>
      <ul>
        <li>The garment must be unused, unwashed, and odor-free.</li>
        <li>Original KingPlus tags, buttons, and packaging must remain intact.</li>
        <li>You must provide your <strong>Order Code</strong> and clear photos/video of the item if reporting a defect.</li>
      </ul>

      <h2>How to Request an Exchange</h2>
      <ol>
        <li>
          Message our team via{" "}
          <Link href="/contact" className="kp-inline-link">
            WhatsApp Support
          </Link>{" "}
          with your <strong>Order Code</strong> (e.g. <code>KP-1001</code>) and
          the size or replacement you need.
        </li>
        <li>Our team verifies stock and confirms your exchange request within 24 hours.</li>
        <li>
          Once the original piece is received and inspected, we dispatch your
          replacement parcel promptly.
        </li>
      </ol>

      <h2>Shipping Charges on Exchanges</h2>
      <ul>
        <li>
          <strong>Damaged or Wrong Item Sent:</strong> KingPlus covers 100% of
          return and replacement delivery charges.
        </li>
        <li>
          <strong>Change of Size / Preference:</strong> Standard courier return
          and re-dispatch charges (Rs. 250) are paid by the customer.
        </li>
      </ul>

      <h2>Non-Exchangeable Items</h2>
      <p>
        Items that show signs of wear, washing, alteration, perfume stains, or
        missing tags cannot be accepted for exchange.
      </p>
    </InfoPageShell>
  );
}
