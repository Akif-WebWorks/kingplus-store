import { listProducts, getPublicSettings } from "@/lib/db";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, settings] = await Promise.all([
    listProducts(false),
    getPublicSettings(),
  ]);

  return <StorefrontClient initialProducts={products} settings={settings} />;
}
