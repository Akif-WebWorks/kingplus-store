import type { Metadata } from "next";
import { listProducts, getPublicSettings } from "@/lib/db";
import { buildPageMetadata, SITE_URL } from "@/lib/seo";
import { slugify } from "@/lib/format";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Men's Shirts & Thermal Henleys Collection in Pakistan | KingPlus",
  description:
    "Browse all 16 shades of KingPlus Irish Fabric Band Collar Shirts (Rs. 1,850) & Thermal Waffle Henleys (Rs. 1,250). Mix-and-match packs with Cash on Delivery all over Pakistan.",
  path: "/collections",
  keywords: [
    "men's shirts collection Pakistan",
    "all menswear KingPlus",
    "band collar shirts Pakistan",
    "thermal henley shirts Pakistan",
    "waffle knit shirts men Pakistan",
    "casual shirts online Pakistan",
  ],
  image: "/images/editorial-irish.jpg",
  imageAlt: "KingPlus All Collections — Irish Shirts & Thermal Henleys",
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
          "Complete collection of Irish Fabric Band Collar Shirts and Full Sleeve Thermal Waffle Henleys delivered Cash on Delivery across Pakistan.",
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
