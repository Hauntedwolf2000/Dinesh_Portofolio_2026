import { NextRequest, NextResponse } from "next/server";
import { verifyOTPToken, isAdminEmail, signToken, cookieOptions, SESSION_SECONDS } from "@/lib/auth";
import { getClientIp, limit } from "@/lib/security";

const INVALID = { error: "Invalid or expired code" };

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  // Per IP, and a global cap so guesses spread across many IPs are still bounded
  const okIp = await limit("AUTH_LIMITER", `verify:${ip}`, { max: 10, windowMs: 15 * 60 * 1000 });
  const okAll = await limit("AUTH_LIMITER", "verify:all", { max: 30, windowMs: 15 * 60 * 1000 });
  if (!okIp || !okAll) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email : "";
    const otp = typeof body?.otp === "string" ? body.otp.trim() : "";

    if (!email || !/^\d{6}$/.test(otp) || !isAdminEmail(email)) {
      return NextResponse.json(INVALID, { status: 401 });
    }

    const otpCookie = req.cookies.get("otp_pending")?.value;
    if (!otpCookie) {
      return NextResponse.json({ error: "Code expired or not requested. Please request a new one." }, { status: 401 });
    }

    if (!(await verifyOTPToken(otpCookie, email, otp))) {
      return NextResponse.json(INVALID, { status: 401 });
    }

    const res = NextResponse.json({ message: "Logged in successfully" });
    res.cookies.set("admin_token", await signToken(email), cookieOptions(SESSION_SECONDS));
    res.cookies.delete("otp_pending"); // one use only
    return res;
  } catch (err) {
    console.error("[verify-otp] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
