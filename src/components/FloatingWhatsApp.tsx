"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { formatWhatsAppNumber } from "@/lib/format";
import { DEFAULT_WHATSAPP_NUMBER } from "@/lib/social";
import { WhatsAppIcon } from "./SocialIcons";

interface FloatingWhatsAppProps {
  whatsappNumber?: string;
  brandName?: string;
}

export function FloatingWhatsApp({
  whatsappNumber,
  brandName = "KingPlus",
}: FloatingWhatsAppProps) {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) return null;

  const waDigits = formatWhatsAppNumber(
    whatsappNumber?.trim() || DEFAULT_WHATSAPP_NUMBER
  );
  if (!waDigits) return null;

  const href = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Assalam-o-Alaikum ${brandName}! I have a question about your shirts.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat on WhatsApp"
      className="kp-wa-float"
    >
      <WhatsAppIcon size={24} />
    </a>
  );
}
