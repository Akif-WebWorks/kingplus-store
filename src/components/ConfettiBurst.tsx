"use client";

import { useEffect, useRef } from "react";

interface ConfettiBurstProps {
  triggerKey: number;
  originYRatio?: number;
}

const COLORS = [
  "#8D3B26", // Rust Terracotta
  "#C29563", // Camel Gold
  "#5D704D", // Olive Sage
  "#B9D27D", // Warm Sage Lime
  "#E5D8C3", // Champagne Cream
  "#171614", // Studio Charcoal
  "#4F687D", // Steel Blue
];

export function ConfettiBurst({
  triggerKey,
  originYRatio = 0.42,
}: ConfettiBurstProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (triggerKey <= 0) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const originX = width / 2;
    const originY = height * originYRatio;

    const particles = Array.from({ length: 78 }, (_, i) => {
      const spread = (Math.random() - 0.5) * Math.PI * 1.15;
      const angle = -Math.PI / 2 + spread;
      const speed = 7 + Math.random() * 11;
      return {
        x: originX + (Math.random() - 0.5) * 80,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - Math.random() * 2,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        color: COLORS[i % COLORS.length],
        opacity: 1,
        gravity: 0.26 + Math.random() * 0.14,
        drag: 0.985,
        shape: i % 3 === 0 ? "circle" : "rect",
      };
    });

    let rafId = 0;
    const start = performance.now();
    const duration = 2200;

    function frame(now: number) {
      const elapsed = now - start;
      ctx!.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.opacity = Math.max(0, 1 - Math.max(0, elapsed - 950) / (duration - 950));

        ctx!.save();
        ctx!.globalAlpha = p.opacity;
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.rot);
        ctx!.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx!.beginPath();
          ctx!.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
          ctx!.fill();
        } else {
          ctx!.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx!.restore();
      }

      if (elapsed < duration) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx!.clearRect(0, 0, width, height);
      }
    }

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [triggerKey, originYRatio]);

  if (triggerKey <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 140,
        pointerEvents: "none",
      }}
    />
  );
}
