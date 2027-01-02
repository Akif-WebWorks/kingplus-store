import type { Metadata } from "next";
import { listProducts, getPublicSettings } from "@/lib/db";
import { buildPageMetadata } from "@/lib/seo";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title:
    "KingPlus — Men's Shirts & Thermal Henleys Online in Pakistan",
  description:
    "Buy men's Irish Fabric Band Collar (Ban Collar) Shirts from Rs. 1,850 & Full Sleeve Thermal Waffle Henleys from Rs. 1,250 online in Pakistan. Cash on Delivery & 7-day easy exchange.",
  path: "/",
  keywords: [
    "men's clothing online Pakistan",
    "men's casual shirts online in Pakistan",
    "thermal henley Pakistan",
    "waffle knit henley Pakistan",
    "irish fabric shirt Pakistan",
    "band collar shirt Pakistan",
    "ban collar shirt for men",
    "KingPlus Pakistan",
    "KingPlus menswear",
    "full sleeve henley t-shirt Pakistan",
  ],
  image: "/images/editorial-irish.jpg",
  imageAlt: "KingPlus Menswear — Irish Fabric Band Collar Shirts & Thermal Henleys",
});

export default async function HomePage() {
  const [products, settings] = await Promise.all([
    listProducts(false),
    getPublicSettings(),
  ]);

  return <StorefrontClient initialProducts={products} settings={settings} />;
}
