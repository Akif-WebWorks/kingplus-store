import nodemailer from "nodemailer";
import { formatPrice, formatWhatsAppNumber } from "./format";
import type { OrderRecord, StoreSettings } from "./types";

export interface NotificationResult {
  customerEmailSent: boolean;
  ownerEmailSent: boolean;
  whatsappSent: boolean;
  webhookSent: boolean;
}

function escapeHtml(raw: string): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://kingplus.store").replace(
    /\/+$/,
    ""
  );
}

export function buildCustomerWhatsAppMessage(
  order: OrderRecord,
  brandName = "KingPlus"
): string {
  const firstName = order.customerName.trim().split(/\s+/)[0] || "Customer";
  const itemsText = order.items
    .map(
      (i) => `• ${i.colorName} ${i.name} (Size ${i.size}) × ${i.quantity}`
    )
    .join("\n");

  const lines = [
    `Assalam-o-Alaikum ${firstName}! 🎉`,
    `Thank you for ordering from *${brandName}*!`,
    ``,
    `*Order Code:* ${order.orderCode}`,
    `*Payment:* Cash on Delivery (COD)`,
    ``,
    `*Your Items:*`,
    itemsText,
    ``,
    `*Delivery:* ${
      order.shippingPkr === 0
        ? "FREE"
        : formatPrice(order.shippingPkr, "PKR")
    }`,
    `*Total Payable:* ${formatPrice(order.totalPkr, "PKR")}`,
    `*Address:* ${order.address}, ${order.city}`,
    ``,
    `Please reply *YES* to confirm your order for fast dispatch all over Pakistan.`,
    `Track anytime at: ${getSiteUrl()}`,
    `— Team ${brandName} (The Right Choice!)`,
  ];

  return lines.join("\n");
}

export function buildOwnerWhatsAppMessage(order: OrderRecord): string {
  const itemsText = order.items
    .map(
      (i) => `• ${i.colorName} ${i.name} (${i.size}) × ${i.quantity}`
    )
    .join("\n");
  return [
    `🛍️ *New COD Order: ${order.orderCode}*`,
    `Customer: ${order.customerName} (${order.phone})`,
    `City: ${order.city}`,
    itemsText,
    `Total: *${formatPrice(order.totalPkr, "PKR")}*`,
    order.address,
  ].join("\n");
}

export function buildOrderEmailHtml(
  order: OrderRecord,
  settings: StoreSettings,
  forOwner = false
): string {
  const siteUrl = getSiteUrl();
  const waDigits = formatWhatsAppNumber(settings.whatsappNumber);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Assalam-o-Alaikum ${settings.brandName}! Confirming my order ${order.orderCode}.`
      )}`
    : "";

  const rowsHtml = order.items
    .map(
      (it) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #ece7dd;font-size:14px;color:#171614;">
          <strong>${escapeHtml(it.colorName)} ${escapeHtml(it.name)}</strong><br/>
          <span style="font-size:12px;color:#6c665d;">Size: ${escapeHtml(it.size)} · Qty: ${it.quantity}</span>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #ece7dd;font-size:14px;color:#171614;text-align:right;white-space:nowrap;">
          ${escapeHtml(formatPrice(it.unitPricePkr * it.quantity, settings.currency))}
        </td>
      </tr>`
    )
    .join("");

  const heading = forOwner
    ? `New Order Received: ${escapeHtml(order.orderCode)}`
    : `Thank you for your order, ${escapeHtml(
        order.customerName.trim().split(/\s+/)[0] || "Customer"
      )}!`;

  const subtext = forOwner
    ? `A new Cash on Delivery order was placed on ${escapeHtml(settings.brandName)}.`
    : `Your Cash on Delivery order has been received and reserved. We'll prepare it for fast dispatch all over Pakistan.`;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f5f3ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171614;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f3ee;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fffdf9;border:1px solid #e5dfd3;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="background:#171614;padding:22px 28px;text-align:center;">
              <div style="font-size:20px;font-weight:700;letter-spacing:0.14em;color:#f5f3ee;text-transform:uppercase;">${escapeHtml(settings.brandName)}</div>
              <div style="font-size:11px;letter-spacing:0.18em;color:#c9c1b5;margin-top:4px;text-transform:uppercase;">${escapeHtml(settings.tagline)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 8px;font-size:24px;font-weight:600;color:#171614;">${heading}</h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.55;color:#59554e;">${subtext}</p>

              <div style="background:#f5f3ee;border:1px solid #e5dfd3;border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:13px;line-height:1.6;">
                <div><strong>Order Code:</strong> ${escapeHtml(order.orderCode)}</div>
                <div><strong>Customer:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(order.phone)})</div>
                <div><strong>City &amp; Address:</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.city)}</div>
                <div><strong>Payment:</strong> Cash on Delivery (COD)</div>
                ${order.notes ? `<div><strong>Note:</strong> ${escapeHtml(order.notes)}</div>` : ""}
              </div>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:16px;">
                ${rowsHtml}
                <tr>
                  <td style="padding:10px 0 4px;font-size:13px;color:#59554e;">Subtotal (after bundle savings)</td>
                  <td style="padding:10px 0 4px;font-size:13px;color:#59554e;text-align:right;">${escapeHtml(formatPrice(order.subtotalPkr, settings.currency))}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0 10px;font-size:13px;color:#59554e;">Delivery</td>
                  <td style="padding:4px 0 10px;font-size:13px;color:#166534;font-weight:600;text-align:right;">${order.shippingPkr === 0 ? "FREE" : escapeHtml(formatPrice(order.shippingPkr, settings.currency))}</td>
                </tr>
                <tr>
                  <td style="padding:12px 0 0;border-top:1.5px solid #171614;font-size:16px;font-weight:700;color:#171614;">Total Payable (COD)</td>
                  <td style="padding:12px 0 0;border-top:1.5px solid #171614;font-size:16px;font-weight:700;color:#171614;text-align:right;">${escapeHtml(formatPrice(order.totalPkr, settings.currency))}</td>
                </tr>
              </table>

              <div style="text-align:center;margin-top:24px;">
                ${
                  !forOwner && waHref
                    ? `<a href="${waHref}" style="display:inline-block;background:#1d6f42;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:12px 24px;border-radius:999px;margin:0 6px 8px;">Confirm on WhatsApp</a>`
                    : ""
                }
                <a href="${siteUrl}" style="display:inline-block;background:#171614;color:#f5f3ee;text-decoration:none;font-size:13px;font-weight:600;padding:12px 24px;border-radius:999px;margin:0 6px 8px;">Visit ${escapeHtml(settings.brandName)}</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#f5f3ee;padding:16px 28px;text-align:center;font-size:11.5px;color:#7a7368;border-top:1px solid #e5dfd3;">
              Delivery All Over Pakistan · 7-Day Easy Exchange · ${escapeHtml(settings.supportEmail || "orders@kingplus.pk")}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function isEmailConfigured(): boolean {
  if (process.env.RESEND_API_KEY?.trim()) return true;
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim()
  ) {
    return true;
  }
  return false;
}

export async function sendEmailMessage(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  fromFallback: string;
}): Promise<boolean> {
  const fromAddr =
    process.env.EMAIL_FROM || params.fromFallback || "orders@kingplus.store";

  // 1. Prefer Resend HTTPS API (zero SMTP port issues)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [params.to],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) return true;
    } catch {
      // fall through to SMTP if configured
    }
  }

  // 2. SMTP fallback (Hostinger Business Email / Gmail App Password)
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return false;

  const port = Number(process.env.SMTP_PORT || 465);
  const secure = port === 465;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 6000,
      greetingTimeout: 6000,
      socketTimeout: 6000,
    });
    await transporter.sendMail({
      from: fromAddr,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendAdminPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
  brandName?: string;
}): Promise<boolean> {
  const brand = params.brandName || "KingPlus";
  const safeUrl = escapeHtml(params.resetUrl);
  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:0;background:#f5f3ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#171614;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f3ee;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#fffdf9;border:1px solid #e5dfd3;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="background:#171614;padding:20px 28px;text-align:center;">
              <div style="font-size:20px;font-weight:700;letter-spacing:0.14em;color:#f5f3ee;text-transform:uppercase;">${escapeHtml(brand)}</div>
              <div style="font-size:11px;letter-spacing:0.18em;color:#c9c1b5;margin-top:4px;text-transform:uppercase;">Admin Security</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 10px;font-size:22px;font-weight:600;color:#171614;">Reset Admin Password</h1>
              <p style="margin:0 0 18px;font-size:14px;line-height:1.55;color:#59554e;">
                We received a request to reset the password for your <strong>${escapeHtml(brand)}</strong> Brand Operations Dashboard. Click the button below to choose a new password.
              </p>
              <div style="text-align:center;margin:24px 0;">
                <a href="${safeUrl}" style="display:inline-block;background:#171614;color:#f5f3ee;text-decoration:none;font-size:14px;font-weight:600;padding:13px 28px;border-radius:999px;">
                  Reset Password
                </a>
              </div>
              <p style="margin:0 0 12px;font-size:12.5px;line-height:1.5;color:#7a7368;">
                This link expires in <strong>30 minutes</strong> and can only be used once. If you didn't request this, you can safely ignore this email.
              </p>
              <p style="margin:0;font-size:11.5px;color:#7a7368;word-break:break-all;">
                Or copy this link: ${safeUrl}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `Reset ${brand} Admin Password`,
    ``,
    `Click this link to set a new password (valid for 30 minutes):`,
    params.resetUrl,
    ``,
    `If you did not request this reset, you can ignore this email.`,
  ].join("\n");

  return sendEmailMessage({
    to: params.to,
    subject: `Reset your ${brand} Admin Password`,
    html,
    text,
    fromFallback: process.env.SMTP_USER?.trim() || "orders@kingplus.store",
  });
}

async function sendMetaWhatsApp(
  order: OrderRecord,
  customerMessage: string
): Promise<boolean> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return false;

  const recipient = formatWhatsAppNumber(order.phone);
  if (!recipient) return false;

  const templateName = process.env.WHATSAPP_TEMPLATE_NAME?.trim();
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG?.trim() || "en_US";

  const payload = templateName
    ? {
        messaging_product: "whatsapp",
        to: recipient,
        type: "template",
        template: {
          name: templateName,
          language: { code: templateLang },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: order.customerName.trim().split(/\s+/)[0] || "Customer" },
                { type: "text", text: order.orderCode },
                { type: "text", text: formatPrice(order.totalPkr, "PKR") },
              ],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: recipient,
        type: "text",
        text: { body: customerMessage },
      };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(
        phoneNumberId
      )}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

async function sendOrderWebhook(
  order: OrderRecord,
  customerMessage: string,
  ownerMessage: string
): Promise<boolean> {
  const url = process.env.ORDER_WEBHOOK_URL?.trim();
  if (!url) return false;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "order.created",
        order,
        customerWhatsApp: formatWhatsAppNumber(order.phone),
        customerMessage,
        ownerMessage,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendOrderNotifications(
  order: OrderRecord,
  settings: StoreSettings
): Promise<NotificationResult> {
  const customerMessage = buildCustomerWhatsAppMessage(order, settings.brandName);
  const ownerMessage = buildOwnerWhatsAppMessage(order);
  const fromFallback = `"${settings.brandName}" <${
    process.env.SMTP_USER || settings.supportEmail || "orders@kingplus.store"
  }>`;

  const ownerEmail =
    process.env.OWNER_ALERT_EMAIL?.trim() || settings.supportEmail?.trim() || "";

  const tasks: Promise<boolean>[] = [
    order.email
      ? sendEmailMessage({
          to: order.email,
          subject: `Order Confirmed — ${order.orderCode} | ${settings.brandName}`,
          html: buildOrderEmailHtml(order, settings, false),
          text: customerMessage,
          fromFallback,
        })
      : Promise.resolve(false),
    ownerEmail
      ? sendEmailMessage({
          to: ownerEmail,
          subject: `New COD Order ${order.orderCode} — ${formatPrice(
            order.totalPkr,
            settings.currency
          )} (${order.city})`,
          html: buildOrderEmailHtml(order, settings, true),
          text: ownerMessage,
          fromFallback,
        })
      : Promise.resolve(false),
    sendMetaWhatsApp(order, customerMessage),
    sendOrderWebhook(order, customerMessage, ownerMessage),
  ];

  const [custEmail, ownEmail, wa, hook] = await Promise.allSettled(tasks);

  return {
    customerEmailSent: custEmail.status === "fulfilled" && custEmail.value,
    ownerEmailSent: ownEmail.status === "fulfilled" && ownEmail.value,
    whatsappSent: wa.status === "fulfilled" && wa.value,
    webhookSent: hook.status === "fulfilled" && hook.value,
  };
}
