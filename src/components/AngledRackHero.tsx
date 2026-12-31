"use client";

import React, { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { isThermalProductId } from "@/lib/bundles";

interface AngledRackHeroProps {
  products: Product[];
  currency: string;
  withV2: (src: string) => string;
  getBackImage: (prod: Product) => string | null;
  onSelectProduct: (globalIndex: number) => void;
}

export function AngledRackHero({
  products,
  currency,
  withV2,
  getBackImage,
  onSelectProduct,
}: AngledRackHeroProps) {
  const [rackFilter, setRackFilter] = useState<"all" | "thermal" | "irish">("all");
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isBackHover, setIsBackHover] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);

  const visibleProducts = useMemo(() => {
    const isIrish = (p: Product) =>
      p.id.startsWith("kp-irish-") ||
      p.collectionName.toLowerCase().includes("irish");
    if (rackFilter === "irish") return products.filter(isIrish);
    if (rackFilter === "thermal") return products.filter((p) => !isIrish(p));
    // Interleave lead thermal & irish first for a rich winter-forward showroom rail
    const thermal = products.filter((p) => !isIrish(p));
    const irish = products.filter(isIrish);
    const out: Product[] = [];
    const maxLen = Math.max(thermal.length, irish.length);
    for (let i = 0; i < maxLen; i++) {
      if (thermal[i]) out.push(thermal[i]);
      if (irish[i]) out.push(irish[i]);
    }
    return out;
  }, [products, rackFilter]);

  const count = visibleProducts.length;
  const safeIdx = count > 0 ? ((activeIdx % count) + count) % count : 0;
  const activeProduct = visibleProducts[safeIdx] ?? visibleProducts[0];

  function step(delta: number) {
    if (!count) return;
    setIsBackHover(false);
    setActiveIdx((prev) => (prev + delta + count) % count);
  }

  function handleFilter(next: "all" | "thermal" | "irish") {
    setRackFilter(next);
    setActiveIdx(0);
    setIsBackHover(false);
  }

  function openActive() {
    if (!activeProduct) return;
    const gi = products.findIndex((p) => p.id === activeProduct.id);
    if (gi >= 0) onSelectProduct(gi);
  }

  if (!activeProduct) return null;

  // Show up to 7 garments stacked receding diagonally behind the active front piece
  const MAX_DEPTH = Math.min(7, count);
  const orderedSlots = Array.from({ length: MAX_DEPTH }, (_, depth) => {
    const idx = (safeIdx + depth) % count;
    return { product: visibleProducts[idx], depth, idx };
  });

  const activeBackUrl = getBackImage(activeProduct);
  const activeIsThermal = isThermalProductId(activeProduct.id);
  const activeGlobalIdx = products.findIndex((p) => p.id === activeProduct.id);

  // Rail progress marker ratio
  const progressPct = count > 1 ? (safeIdx / (count - 1)) * 100 : 0;

  return (
    <section
      className="kp-ar-hero"
      aria-label="Interactive Clothing Rack Showcase"
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 42) step(dx < 0 ? 1 : -1);
      }}
    >
      {/* Left vertical minimal index indicator (matches Fable reference) */}
      <div className="kp-ar-left-rail" aria-hidden="true">
        <span>{String(safeIdx + 1).padStart(2, "0")}</span>
        <div className="kp-ar-left-track">
          <div
            className="kp-ar-left-thumb"
            style={{ top: `${progressPct * 0.72}%` }}
          />
        </div>
        <span>{String(count).padStart(2, "0")}</span>
      </div>

      {/* Main 2-column showroom stage */}
      <div className="kp-ar-grid">
        {/* LEFT: Angled perspective steel rod with receding stacked shirts */}
        <div className="kp-ar-stage">
          <div className="kp-ar-rod" aria-hidden="true" />

          <div className="kp-ar-rack">
            {orderedSlots
              .slice()
              .reverse()
              .map(({ product, depth, idx }) => {
                const isFront = depth === 0;
                // Smooth diagonal recede behind the active garment along the angled rod
                const txPct = depth * 12.2; // right shift along angled rod
                const tyPct = depth * 1.15; // slight downward drop following rod angle
                const scale = Math.max(0.68, 1 - depth * 0.048);
                const zIndex = MAX_DEPTH - depth;
                const opacity = depth === 0 ? 1 : Math.max(0.72, 1 - depth * 0.045);

                const backSrc = isFront ? activeBackUrl : null;
                const showBack = isFront && isBackHover && Boolean(backSrc);

                return (
                  <button
                    key={product.id}
                    type="button"
                    className={`kp-ar-garment ${isFront ? "is-front" : "is-back-depth"}`}
                    style={
                      {
                        zIndex,
                        opacity,
                        transform: `translate3d(${txPct}%, ${tyPct}%, 0) scale(${scale})`,
                      } as React.CSSProperties
                    }
                    onMouseEnter={() => {
                      if (isFront) setIsBackHover(true);
                    }}
                    onMouseLeave={() => {
                      if (isFront) setIsBackHover(false);
                    }}
                    onClick={() => {
                      if (isFront) {
                        if (activeGlobalIdx >= 0) onSelectProduct(activeGlobalIdx);
                      } else {
                        setIsBackHover(false);
                        setActiveIdx(idx);
                      }
                    }}
                    aria-label={
                      isFront
                        ? `Inspect ${product.colorName} ${product.name}`
                        : `Bring ${product.colorName} ${product.name} to front`
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={withV2(product.frontImage)}
                      alt={`${product.name} in ${product.colorName} front view`}
                      className={`kp-ar-img is-front-img ${showBack ? "is-hidden" : ""}`}
                      draggable={false}
                    />
                    {isFront && backSrc && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={backSrc}
                        alt={`${product.name} in ${product.colorName} back view`}
                        className={`kp-ar-img is-back-img ${showBack ? "is-shown" : ""}`}
                        draggable={false}
                      />
                    )}
                  </button>
                );
              })}
          </div>
        </div>

        {/* RIGHT: Pure Editorial Garment Spec Column */}
        <div className="kp-ar-info">
          <div className="kp-ar-filter-row" role="tablist" aria-label="Filter hero rail">
            <button
              type="button"
              role="tab"
              aria-selected={rackFilter === "all"}
              className={rackFilter === "all" ? "is-active" : ""}
              onClick={() => handleFilter("all")}
            >
              All
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rackFilter === "thermal"}
              className={rackFilter === "thermal" ? "is-active" : ""}
              onClick={() => handleFilter("thermal")}
            >
              Thermal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rackFilter === "irish"}
              className={rackFilter === "irish" ? "is-active" : ""}
              onClick={() => handleFilter("irish")}
            >
              Irish
            </button>
          </div>

          <div className="kp-ar-counter">
            {`${String(safeIdx + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`}
          </div>

          <h1 className="kp-ar-title" key={activeProduct.id}>
            <span className="kp-ar-title-main">{activeProduct.name}</span>
            <em className="kp-ar-title-color">in {activeProduct.colorName}</em>
          </h1>

          <div className="kp-ar-divider" aria-hidden="true" />

          <p className="kp-ar-desc">
            {activeIsThermal
              ? "Heavyweight waffle-knit cotton designed for clean layering, warmth, and everyday comfort across Pakistan."
              : "Minimalist mandarin band-collar shirt with a sleek pocket-free front silhouette and breathable drape."}
          </p>

          <dl className="kp-ar-specs">
            <div>
              <dt>Fabric</dt>
              <dd>{activeProduct.fabricGsm}</dd>
            </div>
            <div>
              <dt>Fit</dt>
              <dd>
                {activeIsThermal
                  ? "Regular fit, pre-shrunk"
                  : "Band collar, no pocket"}
              </dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>S / M / L / XL</dd>
            </div>
          </dl>

          <div className="kp-ar-cta-row">
            <div className="kp-ar-price">
              <strong>{formatPrice(activeProduct.pricePkr, currency)}</strong>
              {activeProduct.comparePricePkr &&
                activeProduct.comparePricePkr > activeProduct.pricePkr && (
                  <span className="kp-hanger-compare">
                    {formatPrice(activeProduct.comparePricePkr, currency)}
                  </span>
                )}
            </div>

            <button
              id="hero-view-details-btn"
              type="button"
              className="kp-ar-view-btn"
              onClick={openActive}
            >
              <span>View details</span>
              <ArrowUpRight size={15} strokeWidth={1.7} />
            </button>
          </div>

          {activeIsThermal && (
            <div className="kp-ar-bundle-note">
              3-Pack Rs. 3,499 · 6-Pack Rs. 5,999 Free Delivery
            </div>
          )}
        </div>
      </div>

      {/* Bottom Showroom Footer Bar */}
      <div className="kp-ar-bottom">
        <div className="kp-ar-bottom-left">
          <span>KINGPLUS STUDIO</span>
          <span>THE RIGHT CHOICE</span>
          <span className="kp-ar-hide-mobile">SCROLL · SELECT · EXPLORE</span>
        </div>

        <div className="kp-ar-bottom-controls">
          <button
            id="hero-rack-prev"
            type="button"
            className="kp-ar-arrow"
            onClick={() => step(-1)}
            aria-label="Previous garment on rack"
          >
            <ArrowLeft size={14} strokeWidth={1.6} />
          </button>
          <span className="kp-ar-bottom-count">
            {`${String(safeIdx + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`}
          </span>
          <button
            id="hero-rack-next"
            type="button"
            className="kp-ar-arrow"
            onClick={() => step(1)}
            aria-label="Next garment on rack"
          >
            <ArrowRight size={14} strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </section>
  );
}
