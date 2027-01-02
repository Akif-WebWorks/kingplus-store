import { NextResponse } from "next/server";
import { z } from "zod";
import { sendMetaCapiEvent } from "@/lib/meta-capi";

const metaEventSchema = z.object({
  eventName: z.enum(["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Purchase"]),
  eventId: z.string().min(4).max(120),
  eventSourceUrl: z.string().max(500).optional(),
  fbp: z.string().max(120).optional(),
  fbc: z.string().max(200).optional(),
  customData: z.object({
    currency: z.string().max(8).optional(),
    value: z.number().optional(),
    contentIds: z.array(z.string()).optional(),
    contentName: z.string().max(250).optional(),
    contentType: z.string().max(40).optional(),
    numItems: z.number().int().optional(),
    orderId: z.string().max(64).optional(),
  }),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = metaEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      undefined;
    const ua = req.headers.get("user-agent") || undefined;

    const result = await sendMetaCapiEvent({
      ...parsed.data,
      clientIp: ip,
      clientUserAgent: ua,
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
