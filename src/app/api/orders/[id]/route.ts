import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteOrder, updateOrder } from "@/lib/db";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

const patchOrderSchema = z.object({
  status: z
    .enum([
      "pending",
      "confirmed",
      "dispatched",
      "delivered",
      "returned",
      "cancelled",
    ])
    .optional(),
  trackingCode: z.string().max(100).nullable().optional(),
  courierName: z.string().max(60).nullable().optional(),
  notes: z.string().max(500).nullable().optional(),
  returnLossPkr: z.number().int().min(0).max(500000).nullable().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload." },
        { status: 400 }
      );
    }
    const order = await updateOrder(id, parsed.data);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json({ order }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  try {
    const deleted = await deleteOrder(id);
    if (!deleted) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete order." },
      { status: 500 }
    );
  }
}
