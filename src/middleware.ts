import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

const isProd = process.env.NODE_ENV === "production";

/**
 * Content Security Policy. 'unsafe-inline' scripts are still needed for the
 * inline bootstrapping Next.js and next-themes emit; 'unsafe-eval' is only
 * allowed in development (React refresh needs it), never in production.
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self' blob: https:",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

function withSecurityHeaders(res: NextResponse, pathname: string) {
  const h = res.headers;
  h.set("Content-Security-Policy", CSP);
  h.set("X-Frame-Options", "DENY");
  h.set("X-Content-Type-Options", "nosniff");
  // The old XSS auditor is removed from browsers and could be abused; disable it explicitly
  h.set("X-XSS-Protection", "0");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  h.set("X-DNS-Prefetch-Control", "off");
  if (isProd) h.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");

  // Keep admin pages and the API out of search engines and caches
  if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
    h.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    h.set("Cache-Control", "no-store");
  }
  return res;
}

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ── Block direct access to data / dot files ─────────────
  if (
    pathname.startsWith("/data/") ||
    pathname.endsWith(".json") ||
    /\/\.(?!well-known)/.test(pathname) // .env, .git, .dev.vars, ...
  ) {
    return withSecurityHeaders(NextResponse.json({ error: "Not found" }, { status: 404 }), pathname);
  }

  // ── CSRF defence: state-changing API calls must come from this site ──
  // (Cookies are already SameSite=Strict; this is a second layer.)
  if (pathname.startsWith("/api/") && UNSAFE_METHODS.has(req.method)) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    let sameSite = false;
    try {
      sameSite = !!origin && !!host && new URL(origin).host === host;
    } catch {
      sameSite = false;
    }
    if (!sameSite) {
      return withSecurityHeaders(NextResponse.json({ error: "Forbidden" }, { status: 403 }), pathname);
    }
  }

  // ── Admin pages need a valid admin session ──────────────
  if (pathname.startsWith("/admin/dashboard")) {
    const session = await verifyToken(req.cookies.get("admin_token")?.value);
    if (!session) {
      const redirect = NextResponse.redirect(new URL("/admin/login", req.url));
      redirect.cookies.delete("admin_token");
      return withSecurityHeaders(redirect, pathname);
    }
  }

  // Already signed in: skip the login form
  if (pathname === "/admin/login" && (await verifyToken(req.cookies.get("admin_token")?.value))) {
    return withSecurityHeaders(NextResponse.redirect(new URL("/admin/dashboard", req.url)), pathname);
  }

  return withSecurityHeaders(NextResponse.next(), pathname);
}

export const config = {
  // Everything except Next's own static build output
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
