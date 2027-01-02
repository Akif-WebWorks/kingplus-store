import { NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { updateAdminAuth } from "@/lib/db";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };

const changeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").optional(),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters.")
    .max(128)
    .optional(),
});

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  try {
    const body = await req.json();
    const parsed = changeSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors)[0]?.[0] ||
        "Invalid email or password.";
      return NextResponse.json({ error: firstErr }, { status: 400, headers: NO_STORE });
    }
    if (!parsed.data.email && !parsed.data.newPassword) {
      return NextResponse.json(
        { error: "Provide an email or new password to update." },
        { status: 400, headers: NO_STORE }
      );
    }

    const updated = await updateAdminAuth({
      email: parsed.data.email,
      passwordHash: parsed.data.newPassword
        ? hashPassword(parsed.data.newPassword)
        : undefined,
    });

    return NextResponse.json(
      { ok: true, adminEmail: updated.email },
      { headers: NO_STORE }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not update admin account." },
      { status: 500, headers: NO_STORE }
    );
  }
}
