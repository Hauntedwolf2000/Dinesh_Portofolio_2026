import { SignJWT, jwtVerify } from "jose";
import { getJwtSecret } from "./secret";

/*
 * Admin login is passwordless: a 6-digit code is emailed to ADMIN_EMAIL.
 *
 * Two kinds of signed token exist, and each carries an `aud` (audience) claim
 * so one can never be used as the other:
 *   - "otp":   short-lived, holds only a keyed HMAC of the code (never the code
 *              itself, since a JWT payload is readable by whoever holds it)
 *   - "admin": the session, checked for role, audience and the admin email
 */

const ISSUER = "portfolio";
const AUD_OTP = "otp";
const AUD_ADMIN = "admin";
export const SESSION_SECONDS = 60 * 60 * 8; // 8 hours

const secret = () => getJwtSecret();

/** Cryptographically random 6-digit code. */
export function generateOTP(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}

const normEmail = (e: string) => (e || "").toLowerCase().trim();

/** HMAC-SHA256(secret, email|code) as hex, so the code can't be read or brute-forced offline. */
async function otpDigest(email: string, otp: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    secret() as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${normEmail(email)}|${otp.trim()}`)
  );
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time string comparison. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function otpExpiryMinutes(): number {
  const n = parseInt(process.env.OTP_EXPIRY_MINUTES || "5", 10);
  return Number.isFinite(n) && n > 0 && n <= 15 ? n : 5;
}

export async function createOTPToken(email: string, otp: string): Promise<string> {
  return new SignJWT({ h: await otpDigest(email, otp) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUD_OTP)
    .setSubject(normEmail(email))
    .setIssuedAt()
    .setExpirationTime(`${otpExpiryMinutes()}m`)
    .sign(secret());
}

export async function verifyOTPToken(cookieToken: string, email: string, otp: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(cookieToken, secret(), {
      issuer: ISSUER,
      audience: AUD_OTP,
      algorithms: ["HS256"],
    });
    if (payload.sub !== normEmail(email) || typeof payload.h !== "string") return false;
    return safeEqual(payload.h, await otpDigest(email, otp));
  } catch {
    return false;
  }
}

export async function signToken(email: string): Promise<string> {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUD_ADMIN)
    .setSubject(normEmail(email))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secret());
}

/**
 * Validates an admin session token. Returns null unless it is a genuine admin
 * session for the *current* ADMIN_EMAIL (changing that email, or rotating
 * JWT_SECRET, signs everyone out).
 */
export async function verifyToken(
  token: string | undefined | null
): Promise<{ email: string; role: "admin" } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      issuer: ISSUER,
      audience: AUD_ADMIN,
      algorithms: ["HS256"],
    });
    if (payload.role !== "admin" || typeof payload.sub !== "string") return null;
    if (!isAdminEmail(payload.sub)) return null;
    return { email: payload.sub, role: "admin" };
  } catch {
    return null;
  }
}

export function isAdminEmail(email: string): boolean {
  const adminEmail = normEmail(process.env.ADMIN_EMAIL || "");
  return adminEmail !== "" && safeEqual(normEmail(email), adminEmail);
}

/** Cookie options shared by the session and OTP cookies. */
export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    maxAge: maxAgeSeconds,
    path: "/",
  };
}
