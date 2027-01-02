import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionToken,
  sessionCookieOptions,
  verifyPassword,
  verifyPasswordHash,
} from "@/lib/auth";
import { getAdminAuthRecord } from "@/lib/db";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").optional().or(z.literal("")),
  password: z.string().min(1, "Please enter the admin password."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr =
        Object.values(parsed.error.flatten().fieldErrors)[0]?.[0] ||
        "Please enter your email and password.";
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    const adminAuth = await getAdminAuthRecord();
    const submittedEmail = (parsed.data.email || "").trim().toLowerCase();

    if (submittedEmail && submittedEmail !== adminAuth.email.toLowerCase()) {
      return NextResponse.json(
        { error: "Invalid email or password. Please try again." },
        { status: 401 }
      );
    }

    const passwordValid = adminAuth.passwordHash
      ? verifyPasswordHash(parsed.data.password, adminAuth.passwordHash)
      : verifyPassword(parsed.data.password);

    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid email or password. Please try again." },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    const res = NextResponse.json({ ok: true, email: adminAuth.email });
    res.cookies.set({ ...sessionCookieOptions(), value: token });
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
