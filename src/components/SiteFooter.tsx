"use client";

import React from "react";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { formatWhatsAppNumber } from "@/lib/format";
import { DEFAULT_WHATSAPP_NUMBER, SOCIAL_LINKS } from "@/lib/social";
import { SocialIcon } from "./SocialIcons";

interface SiteFooterProps {
  brandName?: string;
  tagline?: string;
  whatsappNumber?: string;
  supportEmail?: string;
  onOpenSizeGuide?: () => void;
  onOpenTrackOrder?: () => void;
}

export function SiteFooter({
  brandName = "KingPlus",
  tagline = "The Right Choice!",
  whatsappNumber,
  supportEmail = "orders@kingplus.pk",
  onOpenSizeGuide,
  onOpenTrackOrder,
}: SiteFooterProps) {
  const waDigits = formatWhatsAppNumber(
    whatsappNumber?.trim() || DEFAULT_WHATSAPP_NUMBER
  );
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Assalam-o-Alaikum ${brandName}! I have a question about your shirts.`
      )}`
    : "";

  return (
    <footer className="kp-black-footer">
      <div className="kp-bf-inner">
        {/* Column 1: Brand Identity */}
        <div className="kp-bf-brand">
          <Link href="/" className="kp-bf-logo-link" aria-label={brandName}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/kingplus-logo.webp?v=10"
              alt={`${brandName} — ${tagline}`}
              className="kp-bf-logo"
              width={57}
              height={56}
              loading="lazy"
              decoding="async"
            />
          </Link>
          <p className="kp-bf-desc">
            Elevated everyday essentials crafted for clean drape, lasting
            comfort, and honest value — delivered Cash on Delivery all over
            Pakistan.
          </p>
          <div className="kp-bf-trust">
            <span>
              <Truck size={13} /> Free Delivery over Rs. 5,000
            </span>
            <span>
              <ShieldCheck size={13} /> 7-Day Easy Exchange
            </span>
            <span>
              <MapPin size={13} /> Made in Pakistan
            </span>
          </div>
          <div className="kp-bf-social">
            <span className="kp-bf-social-label">Follow Us</span>
            <div className="kp-bf-social-row">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="kp-bf-social-link"
                >
                  <SocialIcon id={s.id} size={15} />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Column 2: Shop */}
        <div className="kp-bf-col">
          <h4>Shop</h4>
          <ul>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/collections">All Collections</Link>
            </li>
            <li>
              <Link href="/collections/irish">Irish Fabric Shirts</Link>
            </li>
            <li>
              <Link href="/collections/thermal">Thermal Henleys</Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Customer Care */}
        <div className="kp-bf-col">
          <h4>Customer Care</h4>
          <ul>
            <li>
              <Link href="/about">About Us</Link>
            </li>
            <li>
              <Link href="/contact">Contact Us</Link>
            </li>
            <li>
              {onOpenSizeGuide ? (
                <button type="button" onClick={onOpenSizeGuide}>
                  Size Guide
                </button>
              ) : (
                <Link href="/#size-guide">Size Guide</Link>
              )}
            </li>
            <li>
              {onOpenTrackOrder ? (
                <button type="button" onClick={onOpenTrackOrder}>
                  Track Order
                </button>
              ) : (
                <Link href="/contact">Track Order</Link>
              )}
            </li>
          </ul>
        </div>

        {/* Column 4: Legal & Policies */}
        <div className="kp-bf-col">
          <h4>Policies</h4>
          <ul>
            <li>
              <Link href="/privacy-policy">Privacy Policy</Link>
            </li>
            <li>
              <Link href="/return-policy">Return &amp; Exchange Policy</Link>
            </li>
            <li>
              <Link href="/terms">Terms &amp; Conditions</Link>
            </li>
          </ul>

          <div className="kp-bf-contact-links">
            {waHref && (
              <a href={waHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={13} /> WhatsApp Support
              </a>
            )}
            <a href={`mailto:${supportEmail}`}>
              <Mail size={13} /> {supportEmail}
            </a>
          </div>
        </div>
      </div>

      <div className="kp-bf-bottom">
        <span>
          © {new Date().getFullYear()} {brandName}. All rights reserved.
        </span>
        <span>kingplus.store · Delivery All Over Pakistan · Cash on Delivery</span>
      </div>
    </footer>
  );
}
