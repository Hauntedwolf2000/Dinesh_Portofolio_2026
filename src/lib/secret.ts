/**
 * One shared signing key for the login code and the middleware guard.
 * Before this, each used a different fallback, so with JWT_SECRET unset a
 * fresh login was rejected by the dashboard guard and bounced back to /admin/login.
 */
const DEV_FALLBACK = "dev_only_secret_set_JWT_SECRET_in_production";

export function getJwtSecret(): Uint8Array {
  const value = process.env.JWT_SECRET;
  if (!value) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET is not set. Add it to your environment variables.");
    }
    return new TextEncoder().encode(DEV_FALLBACK);
  }
  return new TextEncoder().encode(value);
}
