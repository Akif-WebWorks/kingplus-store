import type { Metadata } from "next";
import Script from "next/script";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getPublicSettings } from "@/lib/db";
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo";
import { DEFAULT_WHATSAPP_NUMBER, SOCIAL_LINKS } from "@/lib/social";
import { MetaPixel } from "@/components/MetaPixel";
import { TikTokPixel } from "@/components/TikTokPixel";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "KingPlus — Men's Shirts & Thermal Henleys Online in Pakistan",
    template: "%s",
  },
  description:
    "Shop KingPlus men's Irish Fabric Band Collar Shirts & Thermal Waffle Henley T-Shirts online in Pakistan. Tailored fit, mix-and-match packs, Cash on Delivery all over Pakistan & 7-day easy exchange.",
  keywords: [
    "KingPlus",
    "KingPlus menswear",
    "men's shirts online in Pakistan",
    "thermal henley Pakistan",
    "band collar shirt Pakistan",
    "ban collar shirt Pakistan",
    "irish fabric shirt Pakistan",
    "waffle knit henley Pakistan",
    "casual shirts for men Pakistan",
    "full sleeve henley t-shirt Pakistan",
  ],
  openGraph: {
    type: "website",
    locale: "en_PK",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: "KingPlus — Men's Shirts & Thermal Henleys Online in Pakistan",
    description:
      "Shop minimalist Irish Fabric Band Collar Shirts & full-sleeve Thermal Waffle Henleys online in Pakistan with Cash on Delivery & 7-day easy exchange.",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: "KingPlus Menswear — Irish Fabric Shirts & Thermal Henleys",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "KingPlus — Men's Shirts & Thermal Henleys Online in Pakistan",
    description:
      "Shop minimalist Irish Fabric Band Collar Shirts & Thermal Waffle Henleys online in Pakistan with Cash on Delivery.",
    images: [DEFAULT_OG_IMAGE],
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
  const tiktokPixelId =
    process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || "DCSA8FRC77U8PGS3HD0G";
  let whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  let brandName = "KingPlus";
  let supportEmail = "orders@kingplus.pk";
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
  try {
    const s = await getPublicSettings();
    pixelId = s.metaPixelId || pixelId;
    whatsappNumber = s.whatsappNumber || whatsappNumber;
    brandName = s.brandName || brandName;
    supportEmail = s.supportEmail || supportEmail;
  } catch {
    // Allow boot gracefully even if DB env vars are still being configured
  }

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brandName,
    url: SITE_URL,
    logo: `${SITE_URL}/images/kingplus-logo.png`,
    email: supportEmail,
    telephone: `+${(whatsappNumber || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, "")}`,
    sameAs: SOCIAL_LINKS.map((s) => s.href),
    areaServed: "PK",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      areaServed: "PK",
      availableLanguage: ["English", "Urdu"],
    },
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brandName,
    alternateName: "KingPlus Menswear",
    url: SITE_URL,
  };

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta
          name="facebook-domain-verification"
          content="npx5mpleva3t6nh9fz0qnnz0logog9"
        />
        <link
          rel="preload"
          as="image"
          href="/images/products/henley-rust-front.webp?v=10"
          type="image/webp"
          fetchPriority="high"
        />
        <link
          rel="preload"
          as="image"
          href="/images/kingplus-logo.webp?v=10"
          type="image/webp"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kingplus_theme_v1');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <MetaPixel pixelId={pixelId} />
        <TikTokPixel pixelId={tiktokPixelId} />
        {gaMeasurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaMeasurementId}');`}
            </Script>
          </>
        ) : null}
        {children}
        <FloatingWhatsApp whatsappNumber={whatsappNumber} brandName={brandName} />
      </body>
    </html>
  );
}
