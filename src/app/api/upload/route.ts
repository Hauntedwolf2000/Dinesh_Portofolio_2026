import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, limit } from "@/lib/security";
import { uploadFileToGitHub } from "@/lib/github";

/*
 * Admin-only file upload. Files are committed to the GitHub repo and served
 * from raw.githubusercontent.com, never from this site's origin.
 * SVG is not accepted: it can carry scripts, and GitHub serves it as text.
 */
const ALLOWED: Record<string, { mime: string[]; magic: (b: Uint8Array) => boolean }> = {
  ".jpg": { mime: ["image/jpeg"], magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  ".jpeg": { mime: ["image/jpeg"], magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  ".png": { mime: ["image/png"], magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  ".gif": { mime: ["image/gif"], magic: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 },
  ".webp": { mime: ["image/webp"], magic: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP" },
  ".pdf": { mime: ["application/pdf"], magic: (b) => ascii(b, 0, 5) === "%PDF-" },
  ".mp4": { mime: ["video/mp4"], magic: (b) => ascii(b, 4, 8) === "ftyp" },
  ".mov": { mime: ["video/quicktime"], magic: (b) => ascii(b, 4, 8) === "ftyp" || ascii(b, 4, 8) === "moov" },
  ".webm": { mime: ["video/webm"], magic: (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 },
};

function ascii(b: Uint8Array, from: number, to: number) {
  return String.fromCharCode(...Array.from(b.slice(from, to)));
}

// GitHub's contents API and Cloudflare request limits make larger files unreliable
const MAX_IMAGE = 8 * 1024 * 1024;
const MAX_OTHER = 20 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req);
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(await limit("AUTH_LIMITER", `upload:${admin.email}`, { max: 30, windowMs: 60 * 60 * 1000 }))) {
    return NextResponse.json({ error: "Upload limit reached. Try again later." }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "misc").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 32) || "misc";

    if (!(file instanceof File)) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    const dot = file.name.lastIndexOf(".");
    const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
    const rule = ALLOWED[ext];
    if (!rule) {
      return NextResponse.json({ error: `File type not allowed. Allowed: ${Object.keys(ALLOWED).join(", ")}` }, { status: 400 });
    }
    if (!rule.mime.includes(file.type)) return NextResponse.json({ error: "File type mismatch" }, { status: 400 });

    const max = file.type.startsWith("image/") ? MAX_IMAGE : MAX_OTHER;
    if (file.size > max) {
      return NextResponse.json({ error: `File too large (max ${Math.round(max / 1024 / 1024)} MB)` }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    // The browser-reported type can be faked; check the file's actual signature
    if (!rule.magic(bytes)) return NextResponse.json({ error: "File content does not match its type" }, { status: 400 });

    const base = file.name.slice(0, dot).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40) || "file";
    const filename = `${folder}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}_${base}${ext}`;

    const url = await uploadFileToGitHub(`public/resources/${filename}`, Buffer.from(bytes));
    return NextResponse.json({ url });
  } catch (err) {
    console.error("[upload] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
