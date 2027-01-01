import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listProducts, getPublicSettings } from "@/lib/db";
import { slugify } from "@/lib/format";
import type { Product } from "@/lib/types";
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
      "Mandarin band-collar Irish Fabric Shirts with a sleek pocket-free front in 6 shades. 3-pack (Rs. 5,100) and 6-pack (Rs. 9,000, Free Delivery) all over Pakistan.",
  },
  thermal: {
    title: "Thermal Fabric Henleys — KingPlus",
    description:
      "Heavyweight waffle-knit Thermal Henleys in 10 shades. Mix-and-match 3-pack (Rs. 3,499) and 6-pack (Rs. 5,999, Free Delivery) bundles all over Pakistan.",
  },
};

function parseSlug(slug: string): Exclude<CollectionFilter, "all"> | null {
  const normalized = slug.toLowerCase();
  if (normalized === "irish") return "irish";
  if (normalized === "thermal") return "thermal";
  return null;
}

function isIrishProduct(p: Product): boolean {
  return (
    p.id.startsWith("kp-irish-") ||
    p.collectionName.toLowerCase().includes("irish")
  );
}

function resolveColorParam(raw: string | string[] | undefined): string {
  if (!raw) return "";
  const val = Array.isArray(raw) ? raw[0] : raw;
  return val.trim();
}

function matchProductByColor(
  products: Product[],
  filter: Exclude<CollectionFilter, "all">,
  colorParam: string
): Product | null {
  const raw = colorParam.trim();
  if (!raw) return null;
  const targetSlug = slugify(raw);
  const lower = raw.toLowerCase();

  const pool = products.filter((p) =>
    filter === "irish" ? isIrishProduct(p) : !isIrishProduct(p)
  );

  return (
    pool.find((p) => slugify(p.colorName) === targetSlug) ||
    pool.find((p) => p.id.toLowerCase() === lower) ||
    pool.find((p) => p.slug.toLowerCase() === lower) ||
    pool.find(
      (p) =>
        slugify(p.id.replace(/^kp-(henley|irish)-/, "")) === targetSlug
    ) ||
    null
  );
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string | string[] }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const key = parseSlug(slug);
  if (!key) {
    return { title: "Collection Not Found — KingPlus" };
  }

  const colorParam = resolveColorParam(sp.color);
  if (colorParam) {
    try {
      const products = await listProducts(false);
      const matched = matchProductByColor(products, key, colorParam);
      if (matched) {
        const title = `${matched.name} - ${matched.colorName} | KingPlus`;
        const imageUrl = matched.frontImage.startsWith("http")
          ? matched.frontImage
          : `https://kingplus.store${matched.frontImage}`;
        return {
          title,
          description: matched.description,
          openGraph: {
            title,
            description: matched.description,
            url: `https://kingplus.store/collections/${key}?color=${slugify(matched.colorName)}`,
            images: [{ url: imageUrl, alt: `${matched.name} - ${matched.colorName}` }],
          },
        };
      }
    } catch {
      // Fallback to collection metadata
    }
  }

  return COLLECTION_META[key];
}

export default async function CollectionSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string | string[] }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const filter = parseSlug(slug);
  if (!filter) {
    notFound();
  }

  const [products, settings] = await Promise.all([
    listProducts(false),
    getPublicSettings(),
  ]);

  const colorParam = resolveColorParam(sp.color);
  const matched = matchProductByColor(products, filter, colorParam);

  const inStock = matched
    ? Object.values(matched.stock).some((qty) => Number(qty) > 0)
    : false;
  const productJsonLd = matched
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        sku: matched.id,
        name: `${matched.name} - ${matched.colorName}`,
        description: matched.description,
        color: matched.colorName,
        image: matched.frontImage.startsWith("http")
          ? matched.frontImage
          : `https://kingplus.store${matched.frontImage}`,
        brand: {
          "@type": "Brand",
          name: settings.brandName || "KingPlus",
        },
        offers: {
          "@type": "Offer",
          url: `https://kingplus.store/collections/${filter}?color=${slugify(matched.colorName)}`,
          priceCurrency: "PKR",
          price: matched.pricePkr,
          availability: inStock
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/NewCondition",
        },
      }
    : null;

  return (
    <>
      {productJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <StorefrontClient
        initialProducts={products}
        settings={settings}
        collectionFilter={filter}
        isCollectionPage
        initialProductId={matched?.id}
      />
    </>
  );
}
