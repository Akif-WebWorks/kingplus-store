import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { createProduct, listProducts } from "@/lib/db";
import { slugify } from "@/lib/format";

export const dynamic = "force-dynamic";

const productSchema = z.object({
  name: z.string().min(2).max(160),
  subtitle: z.string().max(200).default(""),
  collectionName: z.string().max(120).default("Thermal Fabric Henley"),
  colorName: z.string().min(1).max(80),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  pricePkr: z.number().int().positive().max(500000),
  comparePricePkr: z.number().int().positive().max(500000).nullable().optional(),
  costPkr: z.number().int().min(0).max(500000).optional(),
  fabricGsm: z.string().max(64).default("Premium Fabric"),
  composition: z.string().max(120).default("100% Combed Cotton"),
  fitNote: z.string().max(120).default("Tailored Regular Fit"),
  description: z.string().min(4).max(2000),
  frontImage: z.string().min(1).max(500),
  detailImage: z.string().max(500).optional(),
  badge: z.string().max(40).nullable().optional(),
  stock: z.object({
    S: z.number().int().min(0).max(9999),
    M: z.number().int().min(0).max(9999),
    L: z.number().int().min(0).max(9999),
    XL: z.number().int().min(0).max(9999),
  }),
  sortOrder: z.number().int().min(0).max(9999).default(10),
  active: z.boolean().default(true),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const wantAll = searchParams.get("all") === "1";
    const includeInactive = wantAll && (await isAdminAuthenticated());
    const products = await listProducts(includeInactive);
    return NextResponse.json(
      { products },
      includeInactive
        ? { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
        : undefined
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const slug = `${slugify(`${d.name}-${d.colorName}`)}-${Date.now().toString(36).slice(-4)}`;
    const product = await createProduct({
      slug,
      name: d.name,
      subtitle: d.subtitle || `${d.colorName} · ${d.collectionName}`,
      collectionName: d.collectionName,
      colorName: d.colorName,
      colorHex: d.colorHex,
      pricePkr: d.pricePkr,
      comparePricePkr: d.comparePricePkr ?? null,
      costPkr: d.costPkr,
      fabricGsm: d.fabricGsm,
      composition: d.composition,
      fitNote: d.fitNote,
      description: d.description,
      frontImage: d.frontImage,
      detailImage: d.detailImage || d.frontImage,
      badge: d.badge || null,
      stock: d.stock,
      sortOrder: d.sortOrder,
      active: d.active,
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product." },
      { status: 500 }
    );
  }
}
