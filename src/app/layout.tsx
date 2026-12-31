import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getPublicSettings } from "@/lib/db";
import { MetaPixel } from "@/components/MetaPixel";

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
  title: "KingPlus — Irish Fabric Shirts & Thermal Henleys",
  description:
    "Explore KingPlus Irish Fabric Band-Collar Shirts and Thermal Fabric Henleys on our interactive studio rack. Cash on Delivery all over Pakistan & 7-day easy exchange.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
  try {
    const s = await getPublicSettings();
    pixelId = s.metaPixelId || pixelId;
  } catch {
    // Allow boot gracefully even if DB env vars are still being configured
  }

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <head>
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
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('kingplus_theme_v1');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <MetaPixel pixelId={pixelId} />
        {children}
      </body>
    </html>
  );
}
