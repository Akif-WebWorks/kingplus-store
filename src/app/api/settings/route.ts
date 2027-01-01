import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { getPublicSettings, getSettings, updateSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

const settingsSchema = z.object({
  brandName: z.string().min(1).max(80).optional(),
  tagline: z.string().max(120).optional(),
  announcementText: z.string().max(255).optional(),
  currency: z.string().min(3).max(8).optional(),
  shippingFlatPkr: z.number().int().min(0).max(50000).optional(),
  freeShippingThresholdPkr: z.number().int().min(0).max(500000).optional(),
  whatsappNumber: z.string().max(32).optional(),
  supportEmail: z.string().max(140).optional(),
  metaPixelId: z.string().max(64).optional(),
  metaCapiToken: z.string().max(255).optional(),
  metaTestEventCode: z.string().max(64).optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get("scope") === "admin") {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const settings = await getSettings();
    return NextResponse.json(
      { settings },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  }
  const settings = await getPublicSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings data." }, { status: 400 });
    }
    const settings = await updateSettings(parsed.data);
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save settings." },
      { status: 500 }
    );
  }
}
