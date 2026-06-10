import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback_secret_please_change"
);

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Creates a signed JWT containing the OTP — stored in a cookie instead of a file.
 * This is completely stateless: no file or database needed.
 */
export async function createOTPToken(
  email: string,
  otp: string
): Promise<string> {
  const minutes = parseInt(process.env.OTP_EXPIRY_MINUTES || "10");
  return new SignJWT({ email: email.toLowerCase().trim(), otp })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${minutes}m`)
    .sign(secret);
}

/**
 * Verifies an OTP against the otp_pending cookie JWT.
 * Returns true only if email + otp both match and token isn't expired.
 */
export async function verifyOTPToken(
  cookieToken: string,
  email: string,
  otp: string
): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(cookieToken, secret);
    const p = payload as { email: string; otp: string };
    return (
      p.email === email.toLowerCase().trim() && p.otp === otp.trim()
    );
  } catch {
    return false;
  }
}

export async function signToken(email: string): Promise<string> {
  return new SignJWT({ email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyToken(
  token: string
): Promise<{ email: string; role: string } | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload as { email: string; role: string };
  } catch {
    return null;
  }
}

export function isAdminEmail(email: string): boolean {
  const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const inputEmail = (email || "").toLowerCase().trim();
  console.log(
    `[isAdminEmail] comparing "${inputEmail}" === "${adminEmail}" → ${inputEmail === adminEmail}`
  );
  return inputEmail === adminEmail;
}
