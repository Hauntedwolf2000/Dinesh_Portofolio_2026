import type { NextRequest } from "next/server";
import { verifyToken } from "./auth";
import { rateLimit as memoryRateLimit } from "./rateLimit";

/**
 * The visitor's real IP. On Cloudflare, `cf-connecting-ip` is set by the edge
 * and can't be forged by the client, unlike `x-forwarded-for`, which anyone
 * can send to dodge per-IP rate limits.
 */
export function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/** Returns the admin session for this request, or null. Use in every admin-only handler. */
export async function requireAdmin(req: NextRequest) {
  return verifyToken(req.cookies.get("admin_token")?.value);
}

type Limiter = { limit: (o: { key: string }) => Promise<{ success: boolean }> };

/**
 * Rate limit by key. On Cloudflare this uses the Workers Rate Limiting binding
 * (shared across isolates in a location). Elsewhere (local dev) it falls back
 * to an in-memory counter. `binding` names a binding from wrangler.jsonc.
 */
export async function limit(
  binding: "AUTH_LIMITER" | "PUBLIC_LIMITER",
  key: string,
  fallback: { max: number; windowMs: number }
): Promise<boolean> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const env = getCloudflareContext().env as unknown as Record<string, Limiter | undefined>;
    const limiter = env[binding];
    if (limiter) {
      const { success } = await limiter.limit({ key });
      if (!success) return false;
    }
  } catch {
    // Not running on Cloudflare: in-memory limit below still applies
  }
  return memoryRateLimit(key, fallback.max, fallback.windowMs).allowed;
}

/** SHA-256 of an IP with the JWT secret as salt, so analytics never stores raw IPs. */
export async function hashIp(ip: string): Promise<string> {
  const salt = process.env.JWT_SECRET || "dev";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${ip}`));
  return Array.from(new Uint8Array(digest).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Allows only http(s) links and site-relative paths; blocks javascript:, data: and the like. */
export function safeUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const v = value.trim();
  if (v === "") return "";
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  // Inline raster images (used for small logos). SVG is excluded: it can carry script.
  if (/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(v)) return v;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}
