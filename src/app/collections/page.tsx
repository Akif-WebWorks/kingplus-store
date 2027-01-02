import type { Metadata } from "next";
import { listProducts, getPublicSettings } from "@/lib/db";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { slugify } from "@/lib/format";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Shop Men's Clothing Online in Pakistan | KingPlus",
  description:
    "Explore all KingPlus men's collections in one place — clean tailored essentials, seasonal drops & honest pack savings with Cash on Delivery all over Pakistan.",
  path: "/collections",
  keywords: [
    "men's clothing collection Pakistan",
    "shop menswear online Pakistan",
    "KingPlus collections",
    "men's essentials Pakistan",
    "casual wear for men Pakistan",
  ],
  image: "/images/editorial-irish.jpg",
  imageAlt: "KingPlus — Men's Clothing Collections in Pakistan",
});

export default async function CollectionsPage() {
  const [products, settings] = await Promise.all([
    listProducts(false),
    getPublicSettings(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "Collections",
            item: `${SITE_URL}/collections`,
          },
        ],
      },
      {
        "@type": "CollectionPage",
        name: "KingPlus Menswear Collections",
        url: `${SITE_URL}/collections`,
        description:
          "Complete men's clothing catalog at KingPlus — minimalist everyday essentials and seasonal drops delivered Cash on Delivery across Pakistan.",
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: products.length,
          itemListElement: products.map((p, idx) => {
            const cat = p.id.startsWith("kp-irish-") ? "irish" : "thermal";
            return {
              "@type": "ListItem",
              position: idx + 1,
              name: `${p.name} - ${p.colorName}`,
              url: `${SITE_URL}/collections/${cat}?color=${slugify(p.colorName)}`,
            };
          }),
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
        collectionFilter="all"
        isCollectionPage
      />
    </>
  );
}
