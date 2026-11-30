import { NextRequest, NextResponse } from "next/server";
import { getClientIp, limit } from "@/lib/security";
import { sendContactEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const okIp = await limit("PUBLIC_LIMITER", `contact:${ip}`, { max: 3, windowMs: 60 * 60 * 1000 });
  const okAll = await limit("PUBLIC_LIMITER", "contact:all", { max: 20, windowMs: 60 * 60 * 1000 });
  if (!okIp || !okAll) {
    return NextResponse.json({ error: "Too many messages. Please try again later." }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const { name, email, subject, message, website } = body;

    // Honeypot: a hidden field real visitors never fill in. Pretend success for bots.
    if (website) return NextResponse.json({ ok: true });

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    if (
      typeof name !== "string" ||
      name.length > 100 ||
      typeof email !== "string" ||
      email.length > 254 ||
      typeof message !== "string" ||
      message.length > 5000 ||
      (subject && (typeof subject !== "string" || subject.length > 200))
    ) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 },
      );
    }

    // Strip line breaks from single-line fields so they can't shape email headers
    const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();
    await sendContactEmail({
      name: oneLine(name),
      email: oneLine(email),
      subject: subject ? oneLine(subject) : undefined,
      message: message.trim(),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(
      "[contact] FAILED:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 },
    );
  }
}
