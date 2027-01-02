import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionToken,
  hashPassword,
  hashResetToken,
  sessionCookieOptions,
} from "@/lib/auth";
import { consumeAdminResetTokenAndSetPassword } from "@/lib/db";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

const resetSchema = z.object({
  token: z.string().trim().min(16, "Invalid reset token."),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors)[0]?.[0] ||
        "Please enter a valid new password (min 8 characters).";
      return NextResponse.json({ error: firstErr }, { status: 400, headers: NO_STORE });
    }

    const tokenHash = hashResetToken(parsed.data.token);
    const passwordHash = hashPassword(parsed.data.newPassword);

    const result = await consumeAdminResetTokenAndSetPassword(
      tokenHash,
      passwordHash
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: 400, headers: NO_STORE }
      );
    }

    const sessionToken = createSessionToken();
    const res = NextResponse.json(
      { ok: true, email: result.email },
      { headers: NO_STORE }
    );
    res.cookies.set({ ...sessionCookieOptions(), value: sessionToken });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not reset password." },
      { status: 500, headers: NO_STORE }
    );
  }
}
