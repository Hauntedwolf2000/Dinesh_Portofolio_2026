import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/security";
import { getAnalyticsSummary, saveAnalyticsData } from "@/lib/dataStore";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await getAnalyticsSummary();
  return NextResponse.json(summary);
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await saveAnalyticsData({ events: [], uniqueIPs: [] });
  return NextResponse.json({ ok: true });
}
