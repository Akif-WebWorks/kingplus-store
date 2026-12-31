"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";

interface InfoPageShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  brandName?: string;
  tagline?: string;
  whatsappNumber?: string;
  supportEmail?: string;
  children: React.ReactNode;
}

const THEME_STORAGE_KEY = "kingplus_theme_v1";

export function InfoPageShell({
  eyebrow,
  title,
  subtitle,
  brandName = "KingPlus",
  tagline = "The Right Choice!",
  whatsappNumber,
  supportEmail,
  children,
}: InfoPageShellProps) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark") {
        setTheme("dark");
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        setTheme("light");
        document.documentElement.removeAttribute("data-theme");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    if (next === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }

  return (
    <div className="kp-shell">
      <header className="kp-header">
        <Link href="/" className="kp-brand-btn" aria-label={brandName}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/kingplus-logo.webp?v=10"
            alt={`${brandName} — ${tagline}`}
            className="kp-brand-logo"
            width={63}
            height={62}
            decoding="async"
          />
        </Link>

        <nav className="kp-header-nav" aria-label="Main Navigation">
          <Link href="/" className="kp-nav-link">
            Home
          </Link>
          <Link href="/collections" className="kp-nav-link">
            Collections
          </Link>
          <Link href="/collections/irish" className="kp-nav-link">
            Irish Shirts
          </Link>
          <Link href="/collections/thermal" className="kp-nav-link">
            Thermal Henleys
          </Link>
          <Link href="/about" className="kp-nav-link">
            About Us
          </Link>
          <Link href="/contact" className="kp-nav-link">
            Contact
          </Link>
        </nav>

        <div className="kp-header-actions">
          <button
            type="button"
            className="kp-theme-btn"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            {theme === "dark" ? (
              <Sun size={15} strokeWidth={1.8} />
            ) : (
              <Moon size={15} strokeWidth={1.8} />
            )}
          </button>
          <Link href="/collections" className="kp-bag-btn">
            Shop Now
          </Link>
        </div>
      </header>

      <main className="kp-info-main">
        <Link href="/" className="kp-info-back">
          <ArrowLeft size={14} /> Back to Store
        </Link>

        <div className="kp-info-head">
          <div className="kp-stage-eyebrow-label">{eyebrow}</div>
          <h1 className="kp-info-title">{title}</h1>
          <p className="kp-info-subtitle">{subtitle}</p>
        </div>

        <article className="kp-info-card">{children}</article>
      </main>

      <SiteFooter
        brandName={brandName}
        tagline={tagline}
        whatsappNumber={whatsappNumber}
        supportEmail={supportEmail}
      />
    </div>
  );
}
