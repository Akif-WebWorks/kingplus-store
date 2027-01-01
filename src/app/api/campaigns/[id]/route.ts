import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteCampaign, updateCampaign } from "@/lib/db";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

const patchCampaignSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  platform: z.enum(["meta", "tiktok", "google", "influencer", "other"]).optional(),
  status: z.enum(["active", "paused", "ended"]).optional(),
  dailyBudgetPkr: z.number().int().min(0).max(10000000).optional(),
  spendPkr: z.number().int().min(0).max(50000000).optional(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
    .nullable()
    .optional(),
  notes: z.string().trim().max(500).nullable().optional(),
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
    const parsed = patchCampaignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid campaign update payload." },
        { status: 400 }
      );
    }
    const campaign = await updateCampaign(id, parsed.data);
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }
    return NextResponse.json({ campaign }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update campaign." },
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
    const deleted = await deleteCampaign(id);
    if (!deleted) {
      return NextResponse.json({ error: "Campaign not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete campaign." },
      { status: 500 }
    );
  }
}
