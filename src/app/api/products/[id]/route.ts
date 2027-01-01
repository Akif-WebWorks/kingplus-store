import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteProduct, updateProduct } from "@/lib/db";

const patchSchema = z.object({
  name: z.string().min(2).max(160).optional(),
  subtitle: z.string().max(200).optional(),
  collectionName: z.string().max(120).optional(),
  colorName: z.string().min(1).max(80).optional(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  pricePkr: z.number().int().positive().max(500000).optional(),
  comparePricePkr: z.number().int().positive().max(500000).nullable().optional(),
  costPkr: z.number().int().min(0).max(500000).optional(),
  fabricGsm: z.string().max(64).optional(),
  composition: z.string().max(120).optional(),
  fitNote: z.string().max(120).optional(),
  description: z.string().min(4).max(2000).optional(),
  frontImage: z.string().min(1).max(500).optional(),
  detailImage: z.string().min(1).max(500).optional(),
  badge: z.string().max(40).nullable().optional(),
  stock: z
    .object({
      S: z.number().int().min(0).max(9999),
      M: z.number().int().min(0).max(9999),
      L: z.number().int().min(0).max(9999),
      XL: z.number().int().min(0).max(9999),
    })
    .optional(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  active: z.boolean().optional(),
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
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const updated = await updateProduct(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update product." },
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
    const deleted = await deleteProduct(id);
    if (!deleted) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete product." },
      { status: 500 }
    );
  }
}
