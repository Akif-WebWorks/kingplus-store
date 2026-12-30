import { NextResponse } from "next/server";
import { getDbEngine, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await listProducts(true);
    return NextResponse.json({
      ok: true,
      engine: getDbEngine(),
      productCount: products.length,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        engine: getDbEngine(),
        error: err instanceof Error ? err.message : "Database error",
      },
      { status: 500 }
    );
  }
}
