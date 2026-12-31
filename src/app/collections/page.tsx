import type { Metadata } from "next";
import { listProducts, getPublicSettings } from "@/lib/db";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections — KingPlus",
  description:
    "Explore KingPlus Irish Fabric Band-Collar Shirts and Thermal Fabric Henleys. Interactive 3D studio rack with Cash on Delivery all over Pakistan.",
};

export default async function CollectionsPage() {
  const [products, settings] = await Promise.all([
    listProducts(false),
    getPublicSettings(),
  ]);

  return (
    <StorefrontClient
      initialProducts={products}
      settings={settings}
      collectionFilter="all"
      isCollectionPage
    />
  );
}
