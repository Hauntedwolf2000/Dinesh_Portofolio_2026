import { NextRequest, NextResponse } from "next/server";
import { generateOTP, createOTPToken, isAdminEmail, otpExpiryMinutes, cookieOptions } from "@/lib/auth";
import { sendOTPEmail } from "@/lib/mailer";
import { getClientIp, limit } from "@/lib/security";

const GENERIC = { message: "If that email is registered, a code was sent." };

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!(await limit("AUTH_LIMITER", `otp:${ip}`, { max: 5, windowMs: 15 * 60 * 1000 }))) {
    return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    // Misconfiguration used to fail silently ("OTP sent" with no email). Say so instead.
    if (!process.env.ADMIN_EMAIL) {
      console.error("[send-otp] ADMIN_EMAIL is not set");
      return NextResponse.json(
        { error: "Admin login is not configured: ADMIN_EMAIL is not set on the server." },
        { status: 500 }
      );
    }

    // Same answer for unknown emails, so the admin address can't be discovered
    if (!isAdminEmail(email)) return NextResponse.json(GENERIC);

    // Also limit per admin address, so rotating IPs can't flood your inbox
    if (!(await limit("AUTH_LIMITER", "otp:admin", { max: 10, windowMs: 15 * 60 * 1000 }))) {
      return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
    }

    const otp = generateOTP();
    const otpToken = await createOTPToken(email, otp);

    if (!process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production") {
      // Local development without an email key: print the code to the terminal
      console.log(`\n[send-otp] DEV MODE, no RESEND_API_KEY. Your login code is: ${otp}\n`);
    } else {
      await sendOTPEmail(email, otp);
    }

    const res = NextResponse.json(GENERIC);
    res.cookies.set("otp_pending", otpToken, cookieOptions(otpExpiryMinutes() * 60));
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    console.error("[send-otp] failed:", msg);
    const hint = msg.includes("RESEND_API_KEY")
      ? "Email is not configured: RESEND_API_KEY is not set on the server."
      : msg.includes("JWT_SECRET")
        ? "Admin login is not configured: JWT_SECRET is not set on the server."
        : msg.includes("Resend API error")
          ? "The email service rejected the message. With the default onboarding@resend.dev sender, ADMIN_EMAIL must be the email you signed up to Resend with; otherwise set RESEND_FROM to an address on a domain verified in Resend."
          : "Failed to send the code.";
    return NextResponse.json({ error: hint }, { status: 500 });
  }
}
