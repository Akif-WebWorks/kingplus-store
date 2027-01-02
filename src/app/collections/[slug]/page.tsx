import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listProducts, getPublicSettings } from "@/lib/db";
import { slugify } from "@/lib/format";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import type { Product } from "@/lib/types";
import {
  StorefrontClient,
  type CollectionFilter,
} from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

const COLLECTION_META: Record<
  Exclude<CollectionFilter, "all">,
  {
    name: string;
    title: string;
    description: string;
    keywords: string[];
    image: string;
    imageAlt: string;
  }
> = {
  irish: {
    name: "Irish Fabric Shirts",
    title:
      "Irish Fabric Band Collar (Ban Collar) Shirts in Pakistan | KingPlus",
    description:
      "Shop men's Irish Fabric Band Collar (Ban Collar) Shirts online in Pakistan — no front pocket, 6 shades. Single Rs. 1,850, 3-Pack Rs. 5,100 & 6-Pack Rs. 9,000 Free Delivery.",
    keywords: [
      "irish fabric shirt Pakistan",
      "band collar shirt Pakistan",
      "ban collar shirt for men Pakistan",
      "mandarin collar shirt Pakistan",
      "collar neck shirt no pocket",
      "smart casual shirts for men Pakistan",
      "irish linen cotton shirt Pakistan",
      "mens plain shirts online Pakistan",
    ],
    image: "/images/editorial-irish.jpg",
    imageAlt: "KingPlus Irish Fabric Band Collar Shirts in Pakistan",
  },
  thermal: {
    name: "Thermal Fabric Henleys",
    title:
      "Thermal Waffle Henley Shirts for Men in Pakistan | Full Sleeve | KingPlus",
    description:
      "Buy full sleeve Thermal Waffle Henley T-Shirts online in Pakistan in 10 solid shades. Single Rs. 1,250, 3-Pack Rs. 3,499 & 6-Pack Rs. 5,999 with Free Delivery & COD.",
    keywords: [
      "thermal henley Pakistan",
      "waffle henley shirt Pakistan",
      "full sleeve henley t-shirt Pakistan",
      "henley neck t-shirt men Pakistan",
      "winter henley shirts Pakistan",
      "waffle knit t-shirt Pakistan",
      "thermal shirt for men Pakistan",
      "solid plain henley Pakistan",
    ],
    image: "/images/products/henley-rust-front.png",
    imageAlt: "KingPlus Full Sleeve Thermal Waffle Henley Shirts in Pakistan",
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
      (p) => slugify(p.id.replace(/^kp-(henley|irish)-/, "")) === targetSlug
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
    return buildPageMetadata({
      title: "Collection Not Found — KingPlus",
      description: "Requested collection could not be found.",
      path: `/collections/${slug}`,
      noIndex: true,
    });
  }

  const colorParam = resolveColorParam(sp.color);
  if (colorParam) {
    try {
      const products = await listProducts(false);
      const matched = matchProductByColor(products, key, colorParam);
      if (matched) {
        const colorSlug = slugify(matched.colorName);
        const typeLabel =
          key === "irish"
            ? `${matched.colorName} Band Collar Irish Shirt`
            : `${matched.colorName} Thermal Waffle Henley`;
        return buildPageMetadata({
          title: `${matched.name} - ${matched.colorName} in Pakistan | KingPlus`,
          description: `Buy ${typeLabel} online in Pakistan for Rs. ${matched.pricePkr.toLocaleString("en-PK")}. ${matched.description.slice(0, 110)} Cash on Delivery & 7-day easy exchange.`,
          path: `/collections/${key}?color=${colorSlug}`,
          keywords: [
            `${matched.colorName} ${matched.name} Pakistan`,
            `${matched.colorName} ${key === "irish" ? "band collar shirt" : "henley shirt"} Pakistan`,
            ...COLLECTION_META[key].keywords.slice(0, 4),
          ],
          image: matched.frontImage,
          imageAlt: `${matched.name} - ${matched.colorName}`,
        });
      }
    } catch {
      // Fallback to collection metadata
    }
  }

  const m = COLLECTION_META[key];
  return buildPageMetadata({
    title: m.title,
    description: m.description,
    path: `/collections/${key}`,
    keywords: m.keywords,
    image: m.image,
    imageAlt: m.imageAlt,
  });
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
  const meta = COLLECTION_META[filter];
  const pool = products.filter((p) =>
    filter === "irish" ? isIrishProduct(p) : !isIrishProduct(p)
  );

  const breadcrumbItems = [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    {
      "@type": "ListItem",
      position: 2,
      name: "Collections",
      item: `${SITE_URL}/collections`,
    },
    {
      "@type": "ListItem",
      position: 3,
      name: meta.name,
      item: `${SITE_URL}/collections/${filter}`,
    },
  ];
  if (matched) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 4,
      name: `${matched.name} - ${matched.colorName}`,
      item: `${SITE_URL}/collections/${filter}?color=${slugify(matched.colorName)}`,
    });
  }

  const inStock = matched
    ? Object.values(matched.stock).some((qty) => Number(qty) > 0)
    : false;

  const jsonLd = matched
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            itemListElement: breadcrumbItems,
          },
          {
            "@type": "Product",
            sku: matched.id,
            name: `${matched.name} - ${matched.colorName}`,
            description: matched.description,
            color: matched.colorName,
            image: matched.frontImage.startsWith("http")
              ? matched.frontImage
              : `${SITE_URL}${matched.frontImage}`,
            brand: {
              "@type": "Brand",
              name: settings.brandName || "KingPlus",
            },
            offers: {
              "@type": "Offer",
              url: `${SITE_URL}/collections/${filter}?color=${slugify(matched.colorName)}`,
              priceCurrency: "PKR",
              price: matched.pricePkr,
              availability: inStock
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock",
              itemCondition: "https://schema.org/NewCondition",
            },
          },
        ],
      }
    : {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BreadcrumbList",
            itemListElement: breadcrumbItems,
          },
          {
            "@type": "CollectionPage",
            name: meta.name,
            url: `${SITE_URL}/collections/${filter}`,
            description: meta.description,
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: pool.length,
              itemListElement: pool.map((p, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: `${p.name} - ${p.colorName}`,
                url: `${SITE_URL}/collections/${filter}?color=${slugify(p.colorName)}`,
              })),
            },
          },
        ],
      };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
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
