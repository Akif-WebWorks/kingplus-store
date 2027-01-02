import type { Metadata } from "next";
import { listProducts, getPublicSettings } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "KingPlus — Premium Men's Clothing Brand in Pakistan",
  description:
    "Shop modern men's clothing online in Pakistan at KingPlus. Minimalist everyday essentials, sharp fits & seasonal drops with Cash on Delivery and 7-day easy exchange.",
  path: "/",
  keywords: [
    "KingPlus",
    "KingPlus menswear",
    "men's clothing brand in Pakistan",
    "online clothing store Pakistan",
    "men's fashion Pakistan",
    "minimalist menswear Pakistan",
    "smart casual wear for men",
    "everyday men's essentials Pakistan",
  ],
  image: "/images/editorial-irish.jpg",
  imageAlt: "KingPlus — Premium Men's Clothing Brand in Pakistan",
});

export default async function HomePage() {
  const [products, settings] = await Promise.all([
    listProducts(false),
    getPublicSettings(),
  ]);

  return <StorefrontClient initialProducts={products} settings={settings} />;
}
