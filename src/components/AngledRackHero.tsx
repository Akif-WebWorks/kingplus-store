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
  const heroRef = useRef<HTMLElement | null>(null);

  // Refs keep wheel & touch listeners fresh without re-binding on every render
  const activeIdxRef = useRef<number>(0);
  const lastStepTimeRef = useRef<number>(0);
  const reachedEndTimeRef = useRef<number>(0);

  // Touch gesture tracking for mobile screen-lock swipe stepping
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchAxisRef = useRef<"x" | "y" | null>(null);
  const touchDidStepRef = useRef<boolean>(false);
  const touchShouldLockRef = useRef<boolean>(false);

  const visibleProducts = useMemo(() => {
    const isIrish = (p: Product) =>
      p.id.startsWith("kp-irish-") ||
      p.collectionName.toLowerCase().includes("irish");
    if (rackFilter === "irish") return products.filter(isIrish);
    return products.filter((p) => !isIrish(p));
  }, [products, rackFilter]);

  const count = visibleProducts.length;
  const safeIdx = count > 0 ? ((activeIdx % count) + count) % count : 0;
  activeIdxRef.current = safeIdx;
  const activeProduct = visibleProducts[safeIdx] ?? visibleProducts[0];

  // Desktop wheel screen-lock stepper + Mobile touch screen-lock stepper:
  // holds screen on hero while stepping 1 shirt per scroll/swipe,
  // then releases smoothly to Section 2 once the last shirt is reached.
  useEffect(() => {
    if (count <= 1) return;

    const STEP_COOLDOWN_MS = 380;
    const RELEASE_BUFFER_MS = 480;

    function onWheel(e: WheelEvent) {
      if (window.innerWidth < 961) return;
      if (e.ctrlKey || document.querySelector(".kp-overlay")) return;
      if (Math.abs(e.deltaY) < 8) return;
      if (window.scrollY > 18) return;

      const cur = activeIdxRef.current;
      const now = Date.now();

      if (e.deltaY > 0) {
        if (cur < count - 1) {
          e.preventDefault();
          if (now - lastStepTimeRef.current < STEP_COOLDOWN_MS) return;
          lastStepTimeRef.current = now;
          const next = cur + 1;
          setIsBackHover(false);
          setActiveIdx(next);
          if (next === count - 1) {
            reachedEndTimeRef.current = now;
          }
        } else if (now - reachedEndTimeRef.current < RELEASE_BUFFER_MS) {
          e.preventDefault();
        }
      } else if (e.deltaY < 0 && cur > 0) {
        e.preventDefault();
        if (now - lastStepTimeRef.current < STEP_COOLDOWN_MS) return;
        lastStepTimeRef.current = now;
        setIsBackHover(false);
        setActiveIdx(cur - 1);
      }
    }

    const heroEl = heroRef.current;

    function onTouchStart(e: TouchEvent) {
      if (document.querySelector(".kp-overlay")) {
        touchStartRef.current = null;
        return;
      }
      const t = e.touches[0];
      if (!t) return;
      touchStartRef.current = { x: t.clientX, y: t.clientY };
      touchAxisRef.current = null;
      touchDidStepRef.current = false;
      // Lock only if user starts gesture while seated cleanly at top on the hero
      touchShouldLockRef.current = window.scrollY <= 18;
    }

    function onTouchMove(e: TouchEvent) {
      const start = touchStartRef.current;
      if (!start || document.querySelector(".kp-overlay")) return;
      const t = e.touches[0];
      if (!t) return;

      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;

      if (!touchAxisRef.current) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        touchAxisRef.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }

      // Horizontal left/right swipe directly flips shirts
      if (touchAxisRef.current === "x") {
        if (touchDidStepRef.current) return;
        if (Math.abs(dx) >= 36) {
          touchDidStepRef.current = true;
          const cur = activeIdxRef.current;
          const next = dx < 0 ? (cur + 1) % count : (cur - 1 + count) % count;
          const now = Date.now();
          lastStepTimeRef.current = now;
          if (next === count - 1) reachedEndTimeRef.current = now;
          setIsBackHover(false);
          setActiveIdx(next);
        }
        return;
      }

      // Vertical scroll-to-change on mobile while hero is at top of viewport
      if (!touchShouldLockRef.current || window.scrollY > 18) return;

      const cur = activeIdxRef.current;
      const now = Date.now();

      // Finger moving UP = user wants to scroll DOWN (next shirt)
      if (dy < 0) {
        if (cur < count - 1) {
          e.preventDefault();
          if (!touchDidStepRef.current && Math.abs(dy) >= 32) {
            if (now - lastStepTimeRef.current >= 220) {
              touchDidStepRef.current = true;
              lastStepTimeRef.current = now;
              const next = cur + 1;
              setIsBackHover(false);
              setActiveIdx(next);
              if (next === count - 1) {
                reachedEndTimeRef.current = now;
              }
            }
          }
        } else if (
          touchDidStepRef.current ||
          now - reachedEndTimeRef.current < RELEASE_BUFFER_MS
        ) {
          // Stay on last shirt for this swipe; next fresh swipe releases to Section 2!
          e.preventDefault();
        }
      } else if (dy > 0) {
        // Finger moving DOWN = user wants to scroll UP (previous shirt)
        if (cur > 0) {
          e.preventDefault();
          if (!touchDidStepRef.current && Math.abs(dy) >= 32) {
            if (now - lastStepTimeRef.current >= 220) {
              touchDidStepRef.current = true;
              lastStepTimeRef.current = now;
              setIsBackHover(false);
              setActiveIdx(cur - 1);
            }
          }
        }
      }
    }

    function onTouchEnd() {
      touchStartRef.current = null;
      touchAxisRef.current = null;
      touchDidStepRef.current = false;
      touchShouldLockRef.current = false;
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    if (heroEl) {
      heroEl.addEventListener("touchstart", onTouchStart, { passive: true });
      heroEl.addEventListener("touchmove", onTouchMove, { passive: false });
      heroEl.addEventListener("touchend", onTouchEnd, { passive: true });
      heroEl.addEventListener("touchcancel", onTouchEnd, { passive: true });
    }

    return () => {
      window.removeEventListener("wheel", onWheel);
      if (heroEl) {
        heroEl.removeEventListener("touchstart", onTouchStart);
        heroEl.removeEventListener("touchmove", onTouchMove);
        heroEl.removeEventListener("touchend", onTouchEnd);
        heroEl.removeEventListener("touchcancel", onTouchEnd);
      }
    };
  }, [count, rackFilter]);

  function selectIndex(idx: number) {
    if (!count) return;
    const wrapped = ((idx % count) + count) % count;
    const now = Date.now();
    lastStepTimeRef.current = now;
    if (wrapped === count - 1) {
      reachedEndTimeRef.current = now;
    }
    setIsBackHover(false);
    setActiveIdx(wrapped);
  }

  function step(delta: number) {
    selectIndex(safeIdx + delta);
  }

  function handleFilter(next: "thermal" | "irish") {
    if (next === rackFilter) return;
    setRackFilter(next);
    setActiveIdx(0);
    setIsBackHover(false);
    lastStepTimeRef.current = 0;
    reachedEndTimeRef.current = 0;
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
  const isAtLast = safeIdx === count - 1;

  return (
    <section
      ref={heroRef}
      className="kp-ar-hero kp-ar-screen-lock"
      aria-label="Interactive Clothing Rack Showcase"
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
                      width={540}
                      height={801}
                      loading="eager"
                      decoding={isFront ? "sync" : "async"}
                      fetchPriority={isFront ? "high" : "low"}
                      draggable={false}
                    />
                    {isFront && backSrc && isBackHover && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={backSrc}
                        alt={`${product.name} in ${product.colorName} back view`}
                        className={`kp-ar-img is-back-img ${showBack ? "is-shown" : ""}`}
                        width={540}
                        height={801}
                        loading="eager"
                        decoding="async"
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

          <div className={`kp-ar-scroll-hint ${isAtLast ? "is-ready" : ""}`}>
            <ArrowDown size={12} strokeWidth={2} />
            <span>
              {isAtLast
                ? "Scroll down to view full collection"
                : `Scroll to switch colors (${safeIdx + 1}/${count})`}
            </span>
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

          {activeIsThermal ? (
            <div className="kp-ar-bundle-note">
              3-Pack Rs. 3,499 · 6-Pack Rs. 5,999 Free Delivery
            </div>
          ) : (
            <div className="kp-ar-bundle-note">
              3-Pack Rs. 5,100 · 6-Pack Rs. 9,000 (Rs. 1,500/pc) Free Delivery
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
  );
}
