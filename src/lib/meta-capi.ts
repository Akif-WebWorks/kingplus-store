import crypto from "crypto";
import { getSettings } from "./db";

function sha256(value: string | undefined | null): string | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return undefined;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

function normalizePhoneForMeta(phone: string | undefined | null): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return undefined;
  if (digits.startsWith("03") && digits.length === 11) {
    return `92${digits.slice(1)}`;
  }
  return digits;
}

export interface MetaCapiEventInput {
  eventName: "PageView" | "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase";
  eventId: string;
  eventSourceUrl?: string;
  clientIp?: string;
  clientUserAgent?: string;
  fbp?: string;
  fbc?: string;
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  city?: string | null;
  customData: {
    currency?: string;
    value?: number;
    contentIds?: string[];
    contentName?: string;
    contentType?: string;
    numItems?: number;
    orderId?: string;
  };
}

export async function sendMetaCapiEvent(
  input: MetaCapiEventInput
): Promise<{ sent: boolean; skipped?: string; error?: string }> {
  try {
    const settings = await getSettings();
    const pixelId = settings.metaPixelId.trim();
    const accessToken = settings.metaCapiToken.trim();
    if (!pixelId || !accessToken) {
      return { sent: false, skipped: "Meta Pixel ID or CAPI Access Token not configured." };
    }

    const userData: Record<string, unknown> = {
      country: [sha256("pk")],
    };
    if (input.clientIp) userData.client_ip_address = input.clientIp;
    if (input.clientUserAgent) userData.client_user_agent = input.clientUserAgent;
    if (input.fbp) userData.fbp = input.fbp;
    if (input.fbc) userData.fbc = input.fbc;

    const hashedEmail = sha256(input.email);
    if (hashedEmail) userData.em = [hashedEmail];

    const normalizedPhone = normalizePhoneForMeta(input.phone);
    if (normalizedPhone) userData.ph = [sha256(normalizedPhone)];

    const hashedFn = sha256(input.firstName?.split(/\s+/)[0]);
    if (hashedFn) userData.fn = [hashedFn];

    const hashedCity = sha256(input.city);
    if (hashedCity) userData.ct = [hashedCity];

    const payload: Record<string, unknown> = {
      data: [
        {
          event_name: input.eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: input.eventId,
          action_source: "website",
          event_source_url:
            input.eventSourceUrl || process.env.NEXT_PUBLIC_SITE_URL || undefined,
          user_data: userData,
          custom_data: {
            currency: input.customData.currency || settings.currency || "PKR",
            value: input.customData.value,
            content_ids: input.customData.contentIds,
            content_name: input.customData.contentName,
            content_type: input.customData.contentType || "product",
            num_items: input.customData.numItems,
            order_id: input.customData.orderId,
          },
        },
      ],
    };

    if (settings.metaTestEventCode.trim()) {
      payload.test_event_code = settings.metaTestEventCode.trim();
    }

    const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      pixelId
    )}/events?access_token=${encodeURIComponent(accessToken)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      return { sent: false, error: `Graph API ${res.status}: ${text.slice(0, 200)}` };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Unknown CAPI error",
    };
  }
}
