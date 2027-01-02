import { NextResponse } from "next/server";
import { getAdminPassword, isAdminAuthenticated } from "@/lib/auth";
import { getAdminAuthRecord, getDbEngine } from "@/lib/db";
import { isEmailConfigured } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  const { isDefaultWarning } = getAdminPassword();
  let adminEmail: string | undefined;
  let hasCustomDbPassword = false;

  try {
    const rec = await getAdminAuthRecord();
    hasCustomDbPassword = Boolean(rec.passwordHash);
    if (authenticated) {
      adminEmail = rec.email;
    }
  } catch {
    // Allow graceful response if DB initializing
  }

  return NextResponse.json(
    {
      authenticated,
      engine: getDbEngine(),
      usingDefaultPassword: isDefaultWarning && !hasCustomDbPassword,
      emailConfigured: isEmailConfigured(),
      ...(adminEmail ? { adminEmail } : {}),
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}
