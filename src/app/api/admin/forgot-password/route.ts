import { NextResponse } from "next/server";
import { z } from "zod";
import { generateResetToken, hashResetToken } from "@/lib/auth";
import { getAdminAuthRecord, getSettings, saveAdminResetToken } from "@/lib/db";
import { isEmailConfigured, sendAdminPasswordResetEmail } from "@/lib/notifications";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, no-cache, must-revalidate" };
const RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes
const COOLDOWN_MS = 60 * 1000; // 60 seconds between reset emails

const forgotSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

function getBaseUrl(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (host) return `${proto}://${host}`;
  return "https://kingplus.store";
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid registered email address." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (!isEmailConfigured()) {
      return NextResponse.json(
        {
          error:
            "Email service abhi Hostinger mein configured nahi hai. Environment Variables mein RESEND_API_KEY (ya SMTP_HOST, SMTP_USER, SMTP_PASS) add kar ke Redeploy karein.",
        },
        { status: 503, headers: NO_STORE }
      );
    }

    const adminAuth = await getAdminAuthRecord();
    const inputEmail = parsed.data.email.trim().toLowerCase();

    // Neutral response when email does not match registered admin email
    if (inputEmail !== adminAuth.email.toLowerCase()) {
      return NextResponse.json(
        {
          ok: true,
          message:
            "Agar yeh email registered admin account se match karti hai, to reset link bhej diya gaya hai.",
        },
        { headers: NO_STORE }
      );
    }

    // Simple 60-second cooldown to prevent inbox spam
    if (adminAuth.resetExpiresAt) {
      const remainingMs = Date.parse(adminAuth.resetExpiresAt) - Date.now();
      if (remainingMs > RESET_TTL_MS - COOLDOWN_MS) {
        return NextResponse.json(
          {
            error:
              "Reset link abhi thori der pehle bheja gaya hai. Inbox/Spam check karein ya 1 minute baad dobara try karein.",
          },
          { status: 429, headers: NO_STORE }
        );
      }
    }

    const rawToken = generateResetToken();
    const tokenHash = hashResetToken(rawToken);
    const expiresAtIso = new Date(Date.now() + RESET_TTL_MS).toISOString();

    await saveAdminResetToken(tokenHash, expiresAtIso);

    const settings = await getSettings();
    const resetUrl = `${getBaseUrl(req)}/admin?reset=${encodeURIComponent(rawToken)}`;

    const sent = await sendAdminPasswordResetEmail({
      to: adminAuth.email,
      resetUrl,
      brandName: settings.brandName || "KingPlus",
    });

    if (!sent) {
      return NextResponse.json(
        {
          error:
            "Reset email send nahi ho saki. Hostinger mein RESEND_API_KEY ya SMTP credentials check karein.",
        },
        { status: 502, headers: NO_STORE }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Password reset link aapki registered email par bhej diya gaya hai (Inbox aur Spam dono check karein). Link 30 minutes tak valid hai.",
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not process request." },
      { status: 500, headers: NO_STORE }
    );
  }
}
