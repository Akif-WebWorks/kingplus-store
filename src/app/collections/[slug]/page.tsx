import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listProducts, getPublicSettings } from "@/lib/db";
import {
  StorefrontClient,
  type CollectionFilter,
} from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

const COLLECTION_META: Record<
  Exclude<CollectionFilter, "all">,
  { title: string; description: string }
> = {
  irish: {
    title: "Irish Fabric Shirts — KingPlus",
    description:
      "Mandarin band-collar Irish Fabric Shirts with a sleek pocket-free front. Hover for back view and order Cash on Delivery all over Pakistan.",
  },
  thermal: {
    title: "Thermal Fabric Henleys — KingPlus",
    description:
      "Heavyweight waffle-knit Thermal Henleys in 6 shades. Mix-and-match 3-pack (Rs. 3,499) and 6-pack (Rs. 5,999, Free Delivery) bundles all over Pakistan.",
  },
};

function parseSlug(slug: string): Exclude<CollectionFilter, "all"> | null {
  const normalized = slug.toLowerCase();
  if (normalized === "irish") return "irish";
  if (normalized === "thermal") return "thermal";
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const key = parseSlug(slug);
  if (!key) {
    return { title: "Collection Not Found — KingPlus" };
  }
  return COLLECTION_META[key];
}

export default async function CollectionSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const filter = parseSlug(slug);
  if (!filter) {
    notFound();
  }

  const [products, settings] = await Promise.all([
    listProducts(false),
    getPublicSettings(),
  ]);

  return (
    <StorefrontClient
      initialProducts={products}
      settings={settings}
      collectionFilter={filter}
      isCollectionPage
    />
  );
}
