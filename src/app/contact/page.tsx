import type { Metadata } from "next";
import { Mail, MessageCircle, Clock, Truck } from "lucide-react";
import { getPublicSettings } from "@/lib/db";
import { formatWhatsAppNumber } from "@/lib/format";
import { DEFAULT_WHATSAPP_NUMBER, SOCIAL_LINKS } from "@/lib/social";
import { buildPageMetadata } from "@/lib/seo";
import { InfoPageShell } from "@/components/InfoPageShell";
import { SocialIcon } from "@/components/SocialIcons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact KingPlus Pakistan — WhatsApp Support & Order Help",
  description:
    "Contact KingPlus Customer Care in Pakistan via WhatsApp or email for order tracking, size guide help, Cash on Delivery confirmations, and 7-day exchanges.",
  path: "/contact",
  keywords: [
    "KingPlus contact",
    "KingPlus WhatsApp number",
    "KingPlus customer support Pakistan",
    "order tracking KingPlus",
  ],
});

export default async function ContactPage() {
  const settings = await getPublicSettings();
  const effectiveWa = settings.whatsappNumber?.trim() || DEFAULT_WHATSAPP_NUMBER;
  const waDigits = formatWhatsAppNumber(effectiveWa);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Assalam-o-Alaikum ${settings.brandName}! I need help with an order / sizing.`
      )}`
    : "#";
  const email = settings.supportEmail || "orders@kingplus.pk";

  return (
    <InfoPageShell
      eyebrow="Customer Support · Pakistan"
      title="Contact Us"
      subtitle="Need help picking your size, confirming a Cash on Delivery order, or arranging an exchange? We reply fast."
      brandName={settings.brandName}
      tagline={settings.tagline}
      whatsappNumber={effectiveWa}
      supportEmail={email}
    >
      <div className="kp-contact-grid">
        <div className="kp-contact-box">
          <div className="kp-contact-icon">
            <MessageCircle size={18} />
          </div>
          <h3>WhatsApp Support</h3>
          <p>Fastest way to confirm orders, ask sizing questions, or request exchanges.</p>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="kp-btn-compact"
            style={{ marginTop: 12 }}
          >
            Chat on WhatsApp
          </a>
        </div>

        <div className="kp-contact-box">
          <div className="kp-contact-icon">
            <Mail size={18} />
          </div>
          <h3>Email Support</h3>
          <p>For order inquiries, bulk requests, or written support.</p>
          <a
            href={`mailto:${email}`}
            className="kp-inline-link"
            style={{ display: "inline-block", marginTop: 12, fontWeight: 600 }}
          >
            {email}
          </a>
        </div>

        <div className="kp-contact-box">
          <div className="kp-contact-icon">
            <Clock size={18} />
          </div>
          <h3>Support Hours</h3>
          <p>Monday – Saturday · 10:00 AM – 8:00 PM (PKT)</p>
          <p style={{ marginTop: 6, fontSize: 12.5 }}>
            Sunday messages are answered first thing Monday morning.
          </p>
        </div>

        <div className="kp-contact-box">
          <div className="kp-contact-icon">
            <Truck size={18} />
          </div>
          <h3>Nationwide Delivery</h3>
          <p>Cash on Delivery across Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan &amp; all cities of Pakistan.</p>
        </div>
      </div>

      <h2>Order Tracking &amp; Changes</h2>
      <p>
        If you need to update your delivery address or size before dispatch,
        message us on WhatsApp with your <strong>Order Code</strong> (e.g.{" "}
        <code>KP-1001</code>) as soon as possible.
      </p>

      <h2>Follow Us</h2>
      <div className="kp-contact-social">
        {SOCIAL_LINKS.map((s) => (
          <a
            key={s.id}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            className="kp-contact-social-pill"
          >
            <SocialIcon id={s.id} size={16} />
            <span>{s.label}</span>
          </a>
        ))}
      </div>
    </InfoPageShell>
  );
}
