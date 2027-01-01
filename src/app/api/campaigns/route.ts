import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { createCampaign, listCampaigns } from "@/lib/db";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

const createCampaignSchema = z.object({
  name: z.string().trim().min(2, "Enter campaign name.").max(160),
  platform: z
    .enum(["meta", "tiktok", "google", "influencer", "other"])
    .default("meta"),
  status: z.enum(["active", "paused", "ended"]).default("active"),
  dailyBudgetPkr: z.number().int().min(0).max(10000000).default(0),
  spendPkr: z.number().int().min(0).max(50000000).default(0),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format."),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
    .nullable()
    .optional(),
  notes: z.string().trim().max(500).nullable().optional(),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const campaigns = await listCampaigns();
    return NextResponse.json({ campaigns }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load campaigns." },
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
    const parsed = createCampaignSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors)[0]?.[0] ||
        "Invalid campaign details.";
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }
    const d = parsed.data;
    const campaign = await createCampaign({
      name: d.name,
      platform: d.platform,
      status: d.status,
      dailyBudgetPkr: d.dailyBudgetPkr,
      spendPkr: d.spendPkr,
      startDate: d.startDate,
      endDate: d.endDate || null,
      notes: d.notes || null,
    });
    return NextResponse.json({ campaign }, { status: 201, headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create campaign." },
      { status: 500 }
    );
  }
}
