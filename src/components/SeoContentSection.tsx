import React from "react";
import Link from "next/link";

export type SeoContentVariant = "home" | "irish" | "thermal" | "all";

interface FaqItem {
  q: string;
  a: string;
}

const SEO_COPY: Record<
  SeoContentVariant,
  {
    eyebrow: string;
    heading: string;
    paragraphs: React.ReactNode[];
    highlights: { title: string; text: string }[];
    faqs: FaqItem[];
  }
> = {
  home: {
    eyebrow: "KingPlus · The Right Choice!",
    heading: "Modern Men's Clothing Brand in Pakistan",
    paragraphs: [
      <>
        <strong>KingPlus</strong> is a modern{" "}
        <strong>men&apos;s clothing brand in Pakistan</strong> built around clean
        silhouettes, reliable fabrics, and honest direct-to-customer pricing.
        From smart-casual essentials to seasonal layering pieces, every drop is
        designed to fit sharply and pair effortlessly across your wardrobe.
      </>,
      <>
        Explore our current studio collections — including{" "}
        <Link href="/collections/irish" className="kp-inline-link">
          Irish Fabric Shirts
        </Link>{" "}
        and{" "}
        <Link href="/collections/thermal" className="kp-inline-link">
          Thermal Henleys
        </Link>{" "}
        — with new menswear categories and seasonal drops rolling out regularly.
        Enjoy fast <strong>Cash on Delivery all over Pakistan</strong> across
        Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, and Multan.
      </>,
    ],
    highlights: [
      {
        title: "Built for Everyday Style",
        text: "Minimalist, logo-free designs in timeless colors crafted for university, office smart-casual wear, and weekend outings.",
      },
      {
        title: "Honest Value & Pack Savings",
        text: "Direct-to-customer PKR pricing with mix-and-match bundle savings inside each collection and Free Delivery above Rs. 5,000.",
      },
      {
        title: "Shop With Confidence",
        text: "Inspect front, back, and side views before you order — backed by tracked nationwide COD and a 7-day easy size exchange.",
      },
    ],
    faqs: [
      {
        q: "Does KingPlus offer Cash on Delivery all over Pakistan?",
        a: "Yes. We deliver via Cash on Delivery (COD) across Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta, and all cities of Pakistan. Delivery is Rs. 250 flat and FREE on orders of Rs. 5,000 or more.",
      },
      {
        q: "What sizes are available at KingPlus?",
        a: "Our core menswear essentials come in tailored regular fit sizes S, M, L, and XL with exact chest, length, and shoulder measurements listed in our Size Guide.",
      },
      {
        q: "Can I mix and match colors in bundle packs?",
        a: "Yes. Inside each collection, you can freely mix and match any colors and sizes in 3-Pack and 6-Pack bundles before adding them to your bag.",
      },
      {
        q: "How does your 7-day exchange policy work?",
        a: "If you need a different size or receive a damaged item, simply message our WhatsApp support within 7 days of delivery with your Order Code and we will arrange a quick exchange.",
      },
    ],
  },
  irish: {
    eyebrow: "Irish Fabric Collection · Band Collar",
    heading: "Irish Fabric Band Collar (Ban Collar) Shirts Online in Pakistan",
    paragraphs: [
      <>
        Shop <strong>KingPlus Irish Fabric Shirts</strong> — crafted from
        breathable slub-textured Irish linen-cotton with a structured{" "}
        <strong>band collar (ban collar / mandarin collar)</strong> and a sleek{" "}
        <strong>no front pocket</strong> silhouette. Whether you call it a collar
        neck shirt, Chinese collar shirt, or minimalist smart-casual shirt, our
        tailored cut delivers effortless polish from daytime meetings to dinner
        plans.
      </>,
      <>
        Available in 6 timeless shades — <strong>Cocoa Brown</strong>,{" "}
        <strong>Dusty Teal</strong>, <strong>Off-White</strong>,{" "}
        <strong>Plum</strong>, <strong>Stone Khaki</strong>, and{" "}
        <strong>Jet Black</strong>. Pair with cream chinos, grey trousers, or
        raw denim for an understated luxury look inspired by classic Pakistani
        menswear. Also browse our{" "}
        <Link href="/collections/thermal" className="kp-inline-link">
          Thermal Waffle Henley Collection
        </Link>{" "}
        for winter layering.
      </>,
    ],
    highlights: [
      {
        title: "Single & Value Bundles",
        text: "Rs. 1,850 for a single shirt, Rs. 5,100 for a 3-Pack (Free Delivery), or Rs. 9,000 for a 6-Pack (Rs. 1,500/pc, Free Delivery).",
      },
      {
        title: "No Pocket Minimalist Front",
        text: "Clean pocket-free front placket with matte tonal buttons and reinforced collar stand that holds its shape wash after wash.",
      },
      {
        title: "Sizes S to XL · 7-Day Exchange",
        text: "Tailored regular fit designed for Pakistani men. Inspect front, back, and side views before ordering with Cash on Delivery.",
      },
    ],
    faqs: [
      {
        q: "Do KingPlus Irish Fabric Shirts have a front pocket?",
        a: "No. Every KingPlus Irish Fabric Shirt features a strictly pocket-free front with a structured mandarin band collar for a sleek, modern look.",
      },
      {
        q: "What is the price of Irish Fabric Shirts in Pakistan?",
        a: "A single Irish Fabric Shirt is Rs. 1,850 (+ Rs. 250 delivery). Our 3-Pack is Rs. 5,100 (Rs. 1,700/pc) with Free Delivery, and our 6-Pack is Rs. 9,000 (Rs. 1,500/pc) with Free Delivery all over Pakistan.",
      },
      {
        q: "Is Irish linen-cotton comfortable in Pakistan's weather?",
        a: "Yes. The breathable slub-textured Irish weave stays airy during warm days in Karachi and Lahore while offering crisp structure for evening wear year-round.",
      },
      {
        q: "How should I style a ban collar / band collar shirt?",
        a: "Wear it buttoned up with slim-fit chinos and loafers for smart-casual events, or leave the top button open with dark jeans and clean sneakers for relaxed weekend style.",
      },
    ],
  },
  thermal: {
    eyebrow: "Thermal Henley Collection · Waffle Knit",
    heading: "Full Sleeve Thermal Waffle Henley Shirts for Men in Pakistan",
    paragraphs: [
      <>
        Discover the best-value{" "}
        <strong>thermal Henley shirts for men in Pakistan</strong> at KingPlus.
        Knitted from soft, breathable <strong>waffle-knit combed cotton</strong>{" "}
        with a classic three-button placket, reinforced flatlock seams, and
        shape-retaining ribbed cuffs, our{" "}
        <strong>full sleeve Henley t-shirts</strong> keep you comfortably warm
        without feeling bulky.
      </>,
      <>
        Choose from <strong>10 essential solid colors</strong>: Rust, Camel,
        Olive, Oatmeal Grey, Steel Blue, Charcoal, Navy Blue, Ash Grey, Jet
        Black, and Denim Blue. Wear solo with chinos or layer effortlessly under
        denim jackets, overshirts, and puffers throughout winter. Looking for
        smart-casual collared options? Explore our{" "}
        <Link href="/collections/irish" className="kp-inline-link">
          Irish Fabric Band Collar Shirts
        </Link>
        .
      </>,
    ],
    highlights: [
      {
        title: "Honest Bundle Pricing",
        text: "Rs. 1,250 for Single (+ Rs. 250 delivery), Rs. 3,499 for 3-Pack, and Rs. 5,999 for 6-Pack with FREE Delivery across Pakistan.",
      },
      {
        title: "10 Mix & Match Shades",
        text: "Build your winter rotation by mixing any colors and sizes (S, M, L, XL) in a single 3-Pack or 6-Pack bundle.",
      },
      {
        title: "Soft Honeycomb Waffle Knit",
        text: "Pre-shrunk regular fit textured fabric that traps warmth comfortably and resists stretching out after washing.",
      },
    ],
    faqs: [
      {
        q: "What is the price of KingPlus Thermal Henleys in Pakistan?",
        a: "Single Thermal Henley is Rs. 1,250 (+ Rs. 250 delivery). Mix any 3 colors/sizes in our 3-Pack for Rs. 3,499, or grab a 6-Pack for Rs. 5,999 (under Rs. 1,000/pc) with FREE delivery nationwide.",
      },
      {
        q: "Are these full sleeve Henleys good for Pakistani winters?",
        a: "Yes. The textured waffle-knit cotton traps gentle warmth indoors and pairs smoothly under jackets, coats, and shackets in colder weather across Lahore, Islamabad, and northern cities.",
      },
      {
        q: "Will the Thermal Henley shrink after washing?",
        a: "Our fabric is soft-washed and pre-shrunk for minimal shrinkage. We recommend washing cold inside out and air drying for long-lasting fit and color depth.",
      },
      {
        q: "Can I order different sizes inside a 3-Pack or 6-Pack?",
        a: "Yes! Changing the main size syncs all shirts for convenience, and you can also select an individual size for any shirt in your pack using its dropdown selector.",
      },
    ],
  },
  all: {
    eyebrow: "All Collections · KingPlus",
    heading: "Shop Men's Clothing Collections Online in Pakistan",
    paragraphs: [
      <>
        Browse the complete <strong>KingPlus menswear store</strong> — bringing
        together curated seasonal essentials crafted for clean fit, reliable
        fabrics, and effortless styling. Today&apos;s lineup features our{" "}
        <Link href="/collections/irish" className="kp-inline-link">
          Irish Fabric Shirts
        </Link>{" "}
        and{" "}
        <Link href="/collections/thermal" className="kp-inline-link">
          Thermal Henleys
        </Link>
        , with new categories added every season.
      </>,
      <>
        Order online with <strong>Cash on Delivery all over Pakistan</strong>,
        enjoy free delivery on orders of Rs. 5,000 or more, and stay covered by
        our{" "}
        <Link href="/return-policy" className="kp-inline-link">
          7-day easy exchange policy
        </Link>
        .
      </>,
    ],
    highlights: [
      {
        title: "16 Curated Solid Shades",
        text: "Zero loud prints or fading graphics — timeless earthy neutrals and dark essentials that mix across your entire wardrobe.",
      },
      {
        title: "Separate Collection Bundles",
        text: "Save more with automatic 3-Pack and 6-Pack discounts inside both Irish Shirts and Thermal Henleys.",
      },
      {
        title: "Nationwide COD & Fast Dispatch",
        text: "Tracked courier delivery via PostEx/TCS/Leopards/Trax to every city in Pakistan within 2–6 working days.",
      },
    ],
    faqs: [
      {
        q: "How long does delivery take in Pakistan?",
        a: "Major cities (Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad) receive parcels in 2–4 working days. Other cities typically receive delivery in 4–6 working days.",
      },
      {
        q: "Do you offer free delivery?",
        a: "Yes — delivery is FREE on all orders of Rs. 5,000 or more, including the 6-Pack Thermal Henley (Rs. 5,999), 3-Pack Irish Shirt (Rs. 5,100), and 6-Pack Irish Shirt (Rs. 9,000).",
      },
    ],
  },
};

export function SeoContentSection({
  variant,
}: {
  variant: SeoContentVariant;
}) {
  const data = SEO_COPY[variant];
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: data.faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <section className="kp-seo-section" aria-label={data.heading}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="kp-seo-inner">
        <div className="kp-seo-head">
          <div className="kp-seo-eyebrow">{data.eyebrow}</div>
          <h2 className="kp-seo-heading">{data.heading}</h2>
          <div className="kp-seo-copy">
            {data.paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
        </div>

        <div className="kp-seo-grid">
          {data.highlights.map((h) => (
            <div className="kp-seo-card" key={h.title}>
              <h3>{h.title}</h3>
              <p>{h.text}</p>
            </div>
          ))}
        </div>

        <div className="kp-seo-faq">
          <h3 className="kp-seo-faq-title">Frequently Asked Questions</h3>
          <div className="kp-seo-faq-list">
            {data.faqs.map((f) => (
              <details className="kp-seo-faq-item" key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
