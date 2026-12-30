"use client";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

export function generateEventId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function getMetaCookies(): { fbp?: string; fbc?: string } {
  if (typeof document === "undefined") return {};
  const entries = document.cookie.split(";").map((c) => c.trim());
  const fbp = entries.find((e) => e.startsWith("_fbp="))?.slice(5);
  const fbc = entries.find((e) => e.startsWith("_fbc="))?.slice(5);
  return { fbp, fbc };
}

export function trackPixelEvent(
  eventName: "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase",
  data: {
    currency?: string;
    value?: number;
    content_ids?: string[];
    content_name?: string;
    content_type?: string;
    num_items?: number;
    order_id?: string;
  },
  existingEventId?: string,
  skipServerMirror = false
): string {
  const eventId = existingEventId || generateEventId(eventName.toLowerCase());

  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq("track", eventName, data, { eventID: eventId });
  }

  if (!skipServerMirror && typeof window !== "undefined") {
    const { fbp, fbc } = getMetaCookies();
    void fetch("/api/meta/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName,
        eventId,
        eventSourceUrl: window.location.href,
        fbp,
        fbc,
        customData: {
          currency: data.currency || "PKR",
          value: data.value,
          contentIds: data.content_ids,
          contentName: data.content_name,
          contentType: data.content_type || "product",
          numItems: data.num_items,
          orderId: data.order_id,
        },
      }),
    }).catch(() => {});
  }

  return eventId;
}
