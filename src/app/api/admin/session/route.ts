import { NextResponse } from "next/server";
import { getAdminPassword, isAdminAuthenticated } from "@/lib/auth";
import { getDbEngine } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  const { isDefaultWarning } = getAdminPassword();
  return NextResponse.json(
    {
      authenticated,
      engine: getDbEngine(),
      usingDefaultPassword: isDefaultWarning,
    },
    { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
  );
}
