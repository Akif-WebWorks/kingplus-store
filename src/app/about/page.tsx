import type { Metadata } from "next";
import Link from "next/link";
import { getPublicSettings } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";
import { InfoPageShell } from "@/components/InfoPageShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "About KingPlus — Minimalist Men's Clothing Brand in Pakistan",
  description:
    "Learn about KingPlus menswear in Pakistan — pocket-free Irish Fabric Band Collar Shirts & waffle-knit Thermal Henleys with Cash on Delivery and 7-day easy exchange.",
  path: "/about",
  keywords: [
    "KingPlus Pakistan",
    "About KingPlus menswear",
    "Pakistani menswear brand",
    "minimalist clothing Pakistan",
  ],
});

export default async function AboutPage() {
  const settings = await getPublicSettings();

  return (
    <InfoPageShell
      eyebrow="Our Story · Made in Pakistan"
      title="About KingPlus"
      subtitle="The Right Choice! Tailored simplicity, clean drape, and honest direct-to-customer pricing across Pakistan."
      brandName={settings.brandName}
      tagline={settings.tagline}
      whatsappNumber={settings.whatsappNumber}
      supportEmail={settings.supportEmail}
    >
      <h2>Built for Everyday Confidence</h2>
      <p>
        <strong>KingPlus</strong> was created with one simple goal: remove the
        clutter from everyday menswear and focus on clean silhouettes, reliable
        fabrics, and effortless sizing at honest prices.
      </p>
      <p>
        Whether it is our pocket-free{" "}
        <strong>Irish Fabric Band-Collar Shirts</strong> or our heavyweight
        waffle-knit <strong>Thermal Fabric Henleys</strong>, every garment is
        selected, checked, and packed carefully before it leaves our studio.
      </p>

      <h2>What We Stand For</h2>
      <ul>
        <li>
          <strong>Thoughtful Fabric &amp; Fit:</strong> Breathable Irish
          linen-cotton blends and soft pre-shrunk combed cotton Henleys designed
          for Pakistan&apos;s weather.
        </li>
        <li>
          <strong>Honest Bundle Pricing:</strong> Transparent PKR pricing with
          value mix-and-match packs and free delivery on orders of Rs. 5,000 or
          more.
        </li>
        <li>
          <strong>Interactive Transparency:</strong> View front, back, side,
          and model angles before you order so you know exactly what arrives at
          your doorstep.
        </li>
        <li>
          <strong>Hassle-Free Nationwide Service:</strong> Cash on Delivery all
          over Pakistan paired with a 7-day easy exchange policy.
        </li>
      </ul>

      <h2>Explore Our Racks</h2>
      <p>
        Ready to upgrade your rotation? Browse our{" "}
        <Link href="/collections/irish" className="kp-inline-link">
          Irish Fabric Shirts
        </Link>{" "}
        and{" "}
        <Link href="/collections/thermal" className="kp-inline-link">
          Thermal Fabric Henleys
        </Link>{" "}
        or reach out on our{" "}
        <Link href="/contact" className="kp-inline-link">
          Contact Us
        </Link>{" "}
        page anytime.
      </p>
    </InfoPageShell>
  );
}
