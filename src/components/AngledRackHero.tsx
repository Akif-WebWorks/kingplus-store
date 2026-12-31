"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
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
  const [rackFilter, setRackFilter] = useState<"thermal" | "irish">("thermal");
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [isBackHover, setIsBackHover] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isManualScrollRef = useRef<boolean>(false);
  const manualTimerRef = useRef<number | null>(null);

  const visibleProducts = useMemo(() => {
    const isIrish = (p: Product) =>
      p.id.startsWith("kp-irish-") ||
      p.collectionName.toLowerCase().includes("irish");
    if (rackFilter === "irish") return products.filter(isIrish);
    return products.filter((p) => !isIrish(p));
  }, [products, rackFilter]);

  const count = visibleProducts.length;
  const safeIdx = count > 0 ? ((activeIdx % count) + count) % count : 0;
  const activeProduct = visibleProducts[safeIdx] ?? visibleProducts[0];

  // Scroll-driven garment switching on desktop/tablet where sticky stage fits cleanly
  useEffect(() => {
    if (count <= 1) return;
    let rafId = 0;

    function updateFromScroll() {
      rafId = 0;
      if (isManualScrollRef.current) return;
      if (window.innerWidth < 961) return;
      const el = trackRef.current;
      if (!el) return;

      const headerH = 82;
      const rect = el.getBoundingClientRect();
      const viewportStageH = Math.max(420, window.innerHeight - headerH);
      const scrollable = rect.height - viewportStageH;
      if (scrollable <= 20) return;

      const scrolled = Math.min(scrollable, Math.max(0, headerH - rect.top));
      const progress = scrolled / scrollable;
      const targetIdx = Math.min(count - 1, Math.floor(progress * count));

      setActiveIdx((prev) => {
        if (prev === targetIdx) return prev;
        setIsBackHover(false);
        return targetIdx;
      });
    }

    function onScroll() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (manualTimerRef.current) window.clearTimeout(manualTimerRef.current);
    };
  }, [count, rackFilter]);

  function syncScrollToIndex(idx: number) {
    if (window.innerWidth < 961) return;
    const el = trackRef.current;
    if (!el || count <= 1) return;

    const headerH = 82;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top - headerH;
    const viewportStageH = Math.max(420, window.innerHeight - headerH);
    const scrollable = rect.height - viewportStageH;
    if (scrollable <= 20) return;

    const targetRatio = (idx + 0.15) / count;
    const targetY = docTop + Math.min(1, Math.max(0, targetRatio)) * scrollable;

    isManualScrollRef.current = true;
    if (manualTimerRef.current) window.clearTimeout(manualTimerRef.current);
    manualTimerRef.current = window.setTimeout(() => {
      isManualScrollRef.current = false;
    }, 680);

    window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
  }

  function selectIndex(idx: number) {
    if (!count) return;
    const wrapped = ((idx % count) + count) % count;
    setIsBackHover(false);
    setActiveIdx(wrapped);
    syncScrollToIndex(wrapped);
  }

  function step(delta: number) {
    selectIndex(safeIdx + delta);
  }

  function handleFilter(next: "thermal" | "irish") {
    if (next === rackFilter) return;
    setRackFilter(next);
    setActiveIdx(0);
    setIsBackHover(false);
    const el = trackRef.current;
    if (el && window.innerWidth >= 961) {
      const headerH = 82;
      const docTop = window.scrollY + el.getBoundingClientRect().top - headerH;
      if (window.scrollY > docTop + 20) {
        isManualScrollRef.current = true;
        if (manualTimerRef.current) window.clearTimeout(manualTimerRef.current);
        manualTimerRef.current = window.setTimeout(() => {
          isManualScrollRef.current = false;
        }, 680);
        window.scrollTo({ top: Math.max(0, docTop), behavior: "smooth" });
      }
    }
  }

  function openActive() {
    if (!activeProduct) return;
    const gi = products.findIndex((p) => p.id === activeProduct.id);
    if (gi >= 0) onSelectProduct(gi);
  }

  if (!activeProduct) return null;

  const MAX_DEPTH = Math.min(6, count);
  const orderedSlots = Array.from({ length: MAX_DEPTH }, (_, depth) => {
    const idx = (safeIdx + depth) % count;
    return { product: visibleProducts[idx], depth, idx };
  });

  const activeBackUrl = getBackImage(activeProduct);
  const activeIsThermal = isThermalProductId(activeProduct.id);
  const activeGlobalIdx = products.findIndex((p) => p.id === activeProduct.id);
  const progressPct = count > 1 ? (safeIdx / (count - 1)) * 100 : 0;

  return (
    <div ref={trackRef} className="kp-ar-scroll-track">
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
        {/* Left vertical minimal index indicator */}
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
                  const zIndex = MAX_DEPTH - depth;
                  const opacity = depth === 0 ? 1 : Math.max(0.76, 1 - depth * 0.04);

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
                          "--d": depth,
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
                          selectIndex(idx);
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

          {/* RIGHT: Top Controller + Color Swatches + Editorial Spec Column */}
          <div className="kp-ar-info">
            {/* Prominent Top Bar: Category Tabs + Arrows Controller */}
            <div className="kp-ar-top-bar">
              <div className="kp-ar-filter-row" role="tablist" aria-label="Filter hero rail">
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

              <div className="kp-ar-top-controls">
                <button
                  id="hero-rack-prev"
                  type="button"
                  className="kp-ar-arrow"
                  onClick={() => step(-1)}
                  aria-label="Previous garment on rack"
                >
                  <ArrowLeft size={14} strokeWidth={1.7} />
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
                  <ArrowRight size={14} strokeWidth={1.7} />
                </button>
              </div>
            </div>

            {/* Instant Color Swatch Picker */}
            <div className="kp-ar-swatches" role="group" aria-label="Select color">
              {visibleProducts.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  className={`kp-ar-swatch ${idx === safeIdx ? "is-active" : ""}`}
                  style={{ "--swatch": p.colorHex } as React.CSSProperties}
                  onClick={() => selectIndex(idx)}
                  aria-label={`Show ${p.colorName}`}
                  title={p.colorName}
                />
              ))}
            </div>

            <div className="kp-ar-scroll-hint">
              <ArrowDown size={12} strokeWidth={2} />
              <span>Scroll down to flip through colors</span>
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

        {/* Clean Minimal Bottom Caption Strip */}
        <div className="kp-ar-bottom">
          <div className="kp-ar-bottom-left">
            <span>KINGPLUS STUDIO</span>
            <span>THE RIGHT CHOICE</span>
            <span className="kp-ar-hide-mobile">DELIVERY ALL OVER PAKISTAN</span>
          </div>
          <div className="kp-ar-bottom-progress" aria-hidden="true">
            <div
              className="kp-ar-bottom-progress-fill"
              style={{
                width: `${count > 0 ? ((safeIdx + 1) / count) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
