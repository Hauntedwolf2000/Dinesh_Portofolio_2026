import { NextRequest, NextResponse, after } from "next/server";
import { recordEvent } from "@/lib/dataStore";
import { getClientIp, hashIp, limit } from "@/lib/security";

const ALLOWED_TYPES = new Set([
  "page_view",
  "project_click",
  "resume_download",
  "contact_click",
]);

export async function POST(req: NextRequest) {
  const realIp = getClientIp(req);

  // Each event is a commit to the GitHub data store, so keep this tight:
  // 10 events per IP per minute, plus a site-wide ceiling
  const okIp = await limit("PUBLIC_LIMITER", `track:${realIp}`, { max: 10, windowMs: 60 * 1000 });
  const okAll = await limit("PUBLIC_LIMITER", "track:all", { max: 120, windowMs: 60 * 1000 });
  if (!okIp || !okAll) return NextResponse.json({ ok: false }, { status: 429 });

  // Visitor IPs are personal data and the repo is public: store only a salted hash
  const ip = await hashIp(realIp);

  try {
    const body = await req.json().catch(() => ({}));

    // Validate event type against strict allowlist
    if (!body.type || !ALLOWED_TYPES.has(body.type)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // Sanitize metadata — only allow simple string/number values, no nested objects
    const safeMetadata: Record<string, string> = {};
    if (body.metadata && typeof body.metadata === "object") {
      for (const [k, v] of Object.entries(body.metadata)) {
        if (typeof v === "string" || typeof v === "number") {
          const safeKey = String(k)
            .replace(/[^a-zA-Z0-9_]/g, "")
            .slice(0, 32);
          safeMetadata[safeKey] =
            typeof v === "string" ? v.slice(0, 200) : String(v);
        }
      }
    }

    // Write after the response is sent. after() keeps the work alive on
    // Cloudflare (a bare un-awaited promise is cancelled once the response returns).
    const event = {
        id: crypto.randomUUID(),
        type: body.type,
        metadata: safeMetadata,
        timestamp: new Date().toISOString(),
        ip,
        // Taken from the request, not the body, so it can't be spoofed with junk
        userAgent: (req.headers.get("user-agent") || "").slice(0, 300),
    };
    after(() => recordEvent(event, ip));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
