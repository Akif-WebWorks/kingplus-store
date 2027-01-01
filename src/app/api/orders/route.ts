import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { createOrder, findOrderByTracking, getSettings, listOrders } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { sendMetaCapiEvent } from "@/lib/meta-capi";
import { sendOrderNotifications } from "@/lib/notifications";

export const dynamic = "force-dynamic";

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your full name.").max(140),
  phone: z.string().trim().min(7, "Please enter a valid mobile number.").max(40),
  email: z.string().trim().email().optional().or(z.literal("")),
  city: z.string().trim().min(2, "Please enter your city.").max(80),
  address: z.string().trim().min(6, "Please enter complete delivery address.").max(500),
  notes: z.string().trim().max(400).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        size: z.enum(["S", "M", "L", "XL"]),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Your bag is empty."),
  metaEventId: z.string().max(100).optional(),
  eventSourceUrl: z.string().max(500).optional(),
  fbp: z.string().max(120).optional(),
  fbc: z.string().max(200).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const phone = searchParams.get("phone");

  if (code && phone) {
    const order = await findOrderByTracking(code, phone);
    if (!order) {
      return NextResponse.json(
        { error: "No matching order found. Check order code and last 4 phone digits." },
        { status: 404 }
      );
    }
    // Return safe public summary for customer tracking
    return NextResponse.json({
      order: {
        orderCode: order.orderCode,
        status: order.status,
        city: order.city,
        courierName: order.courierName,
        trackingCode: order.trackingCode,
        totalPkr: order.totalPkr,
        itemCount: order.items.reduce((sum, it) => sum + it.quantity, 0),
        createdAt: order.createdAt,
        items: order.items.map((it) => ({
          name: it.name,
          colorName: it.colorName,
          size: it.size,
          quantity: it.quantity,
        })),
      },
    });
  }

  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const orders = await listOrders();
    return NextResponse.json(
      { orders },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load orders." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors)[0]?.[0] ||
        "Please check all required checkout fields.";
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    const d = parsed.data;
    const eventId =
      d.metaEventId || `purchase_${crypto.randomUUID()}`;

    const result = await createOrder({
      customerName: d.customerName,
      phone: normalizePhone(d.phone),
      email: d.email || null,
      city: d.city,
      address: d.address,
      notes: d.notes || null,
      items: d.items,
      metaEventId: eventId,
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const { order } = result;
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      undefined;
    const ua = req.headers.get("user-agent") || undefined;

    // Fire server-side Meta Conversions API + Email/WhatsApp notifications in parallel (non-blocking)
    const settings = await getSettings();
    const [capiResult, notifications] = await Promise.all([
      sendMetaCapiEvent({
        eventName: "Purchase",
        eventId,
        eventSourceUrl: d.eventSourceUrl,
        clientIp: ip,
        clientUserAgent: ua,
        fbp: d.fbp,
        fbc: d.fbc,
        email: order.email,
        phone: order.phone,
        firstName: order.customerName,
        city: order.city,
        customData: {
          currency: "PKR",
          value: order.totalPkr,
          contentIds: order.items.map((it) => it.productId),
          contentName: order.items.map((it) => `${it.name} ${it.colorName}`).join(", "),
          contentType: "product",
          numItems: order.items.reduce((acc, it) => acc + it.quantity, 0),
          orderId: order.orderCode,
        },
      }),
      sendOrderNotifications(order, settings),
    ]);

    return NextResponse.json(
      { order, metaEventId: eventId, capiSent: capiResult.sent, notifications },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not place order." },
      { status: 500 }
    );
  }
}
