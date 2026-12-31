"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

export interface TryLookItem {
  num: string;
  productId: string;
  label: string;
  collectionTag: string;
  priceText: string;
  imageSrc: string;
  alt: string;
}

interface TryLookHeroProps {
  items: TryLookItem[];
  onSelectProduct: (productId: string) => void;
}

const AUTOPLAY_MS = 5000;

export function TryLookHero({ items, onSelectProduct }: TryLookHeroProps) {
  const count = items.length;
  const [activePos, setActivePos] = useState(1); // Start on center Irish Fabric Shirt or 0
  const [isPlaying, setIsPlaying] = useState(true);
  const [sweepKey, setSweepKey] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Subtle Trylook custom desktop cursor badge
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [cursorMode, setCursorMode] = useState<"drag" | "view" | "dot">("drag");

  // Pointer drag tracking
  const dragStartXRef = useRef<number | null>(null);
  const didDragRef = useRef(false);

  const safeActiveIdx = count ? ((activePos % count) + count) % count : 0;

  const goToRelative = useCallback((delta: number) => {
    setActivePos((p) => p + delta);
    setSweepKey((k) => k + 1);
  }, []);

  const goToIndex = useCallback(
    (targetIdx: number) => {
      if (!count) return;
      const cur = ((activePos % count) + count) % count;
      let diff = targetIdx - cur;
      if (diff > count / 2) diff -= count;
      if (diff < -count / 2) diff += count;
      if (diff !== 0) {
        setActivePos((p) => p + diff);
        setSweepKey((k) => k + 1);
      }
    },
    [activePos, count]
  );

  // 5-second autoplay cycling smoothly across the 3 collections
  useEffect(() => {
    if (!isPlaying || count <= 1 || isDragging) return;
    const timer = window.setInterval(() => {
      setActivePos((p) => p + 1);
      setSweepKey((k) => k + 1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, count, isDragging, activePos]);

  // Double items to build a continuous 6-actor 3D ring (so both left & right depth slots always fill cleanly)
  const actors = useMemo(() => {
    if (!count) return [];
    const total = count < 4 ? count * 2 : count;
    return Array.from({ length: total }, (_, slotIdx) => {
      const itemIdx = slotIdx % count;
      return { slotIdx, itemIdx, item: items[itemIdx] };
    });
  }, [items, count]);

  function getRingSlotClass(slotIdx: number): string {
    const total = actors.length;
    if (!total) return "is-hidden";
    const curSlot = ((activePos % total) + total) % total;
    let rel = slotIdx - curSlot;
    if (rel > total / 2) rel -= total;
    if (rel < -total / 2) rel += total;
    if (rel === 0) return "is-center";
    if (rel === -1) return "is-left-1";
    if (rel === 1) return "is-right-1";
    if (rel === -2) return "is-left-2";
    if (rel === 2) return "is-right-2";
    return "is-back";
  }

  function getRelativeDelta(slotIdx: number): number {
    const total = actors.length;
    const curSlot = ((activePos % total) + total) % total;
    let rel = slotIdx - curSlot;
    if (rel > total / 2) rel -= total;
    if (rel < -total / 2) rel += total;
    return rel;
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragStartXRef.current = e.clientX;
    didDragRef.current = false;
    setIsDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
    if (dragStartXRef.current !== null) {
      const dx = e.clientX - dragStartXRef.current;
      if (Math.abs(dx) > 10) didDragRef.current = true;
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    dragStartXRef.current = null;
    setIsDragging(false);
    if (Math.abs(dx) > 54) {
      goToRelative(dx < 0 ? 1 : -1);
    }
  }

  if (!count) return null;

  return (
    <section
      className="kp-rw"
      aria-label="Try the Look — KingPlus Collections"
    >
      {/* Top-left editorial intro (Trylook Left Side) */}
      <div className="kp-rw-head">
        <h1 className="kp-rw-title">Try the Look.</h1>
        <p className="kp-rw-sub">
          Three signature collections, styled for everyday Pakistan. Drag or tap
          a look to inspect every studio angle.
        </p>
      </div>

      {/* Center 3D Perspective Ring Stage (No card boxes, borderless studio cutouts) */}
      <div
        ref={stageRef}
        className={`kp-rw-stage ${isDragging ? "is-dragging" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={() => setCursorVisible(true)}
        onPointerLeave={() => {
          setCursorVisible(false);
          setIsDragging(false);
          dragStartXRef.current = null;
        }}
      >
        {/* Subtle diagonal studio light sweep on slide change */}
        <div
          key={sweepKey}
          className={`kp-rw-sweep ${sweepKey > 0 ? "is-active" : ""}`}
          aria-hidden="true"
        />

        {/* Desktop frosted circular cursor badge ("DRAG" / "VIEW" / dot) */}
        <div
          className={`kp-rw-cursor ${cursorVisible ? "is-visible" : ""} ${
            isDragging ? "is-drag-active" : ""
          } ${cursorMode === "dot" ? "is-dot" : ""}`}
          style={{
            transform: `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0) translate(-50%, -50%)`,
          }}
          aria-hidden="true"
        >
          <span>{cursorMode === "view" ? "VIEW" : "DRAG"}</span>
        </div>

        <div className="kp-rw-ring">
          {actors.map(({ slotIdx, item }) => {
            const slotClass = getRingSlotClass(slotIdx);
            const rel = getRelativeDelta(slotIdx);
            const isCenter = slotClass === "is-center";

            return (
              <button
                key={`rw-actor-${slotIdx}`}
                type="button"
                className={`kp-rw-actor ${slotClass}`}
                aria-label={
                  isCenter
                    ? `Inspect ${item.label}`
                    : `Show ${item.label} in center`
                }
                onMouseEnter={() =>
                  setCursorMode(isCenter ? "view" : "dot")
                }
                onMouseLeave={() => setCursorMode("drag")}
                onClick={() => {
                  if (didDragRef.current) return;
                  if (isCenter) {
                    setIsPlaying(false);
                    onSelectProduct(item.productId);
                  } else if (rel !== 0) {
                    goToRelative(rel);
                  }
                }}
              >
                <span className="kp-rw-shadow" aria-hidden="true" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageSrc}
                  alt={item.alt}
                  className="kp-rw-figure"
                  draggable={false}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Minimalist Control Bar (Arrows + 01..03 Expanding Progress Ticks + Pause/Play) */}
      <div className="kp-rw-controls">
        <button
          id="rw-prev-btn"
          type="button"
          className="kp-rw-arrow is-prev"
          aria-label="Previous collection look"
          onClick={() => goToRelative(-1)}
        >
          <svg
            width="28"
            height="14"
            viewBox="0 0 28 14"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M27 7H1.5M1.5 7L7.5 1M1.5 7L7.5 13"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div
          className="kp-rw-ticks"
          role="tablist"
          aria-label="Featured collections"
        >
          {items.map((item, idx) => {
            const isActive = idx === safeActiveIdx;
            const isPast = idx < safeActiveIdx;
            return (
              <button
                key={`tick-${item.productId}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`kp-rw-tick ${isActive ? "is-active" : ""} ${
                  isPast ? "is-past" : ""
                }`}
                onClick={() => goToIndex(idx)}
              >
                <span className="kp-rw-tick-bar">
                  <span
                    key={isActive ? `fill-${activePos}-${isPlaying}` : "idle"}
                    className={`kp-rw-tick-fill ${
                      isActive && isPlaying ? "is-running" : ""
                    }`}
                    style={
                      isActive && isPlaying
                        ? { animationDuration: `${AUTOPLAY_MS}ms` }
                        : undefined
                    }
                  />
                </span>
                <span className="kp-rw-tick-label">
                  <span className="kp-rw-tick-num">{item.num}</span>
                  {isActive && (
                    <span className="kp-rw-tick-name">{item.label}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <button
          id="rw-play-toggle"
          type="button"
          className="kp-rw-play-btn"
          aria-label={isPlaying ? "Pause carousel" : "Play carousel"}
          onClick={() => setIsPlaying((p) => !p)}
        >
          {isPlaying ? (
            <Pause size={13} fill="currentColor" strokeWidth={1.4} />
          ) : (
            <Play size={13} fill="currentColor" strokeWidth={1.4} />
          )}
        </button>

        <button
          id="rw-next-btn"
          type="button"
          className="kp-rw-arrow is-next"
          aria-label="Next collection look"
          onClick={() => goToRelative(1)}
        >
          <svg
            width="28"
            height="14"
            viewBox="0 0 28 14"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M1 7H26.5M26.5 7L20.5 1M26.5 7L20.5 13"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </section>
  );
}
