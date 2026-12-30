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
  title: "KingPlus — Thermal Fabric Henley | Interactive 3D Rack Store",
  description:
    "Explore the KingPlus Winter Thermal Fabric Henley collection on our interactive studio clothes rack. 280 GSM combed cotton waffle knit, nationwide Cash on Delivery & 7-day easy exchange.",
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
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body>
        <MetaPixel pixelId={pixelId} />
        {children}
      </body>
    </html>
  );
}
