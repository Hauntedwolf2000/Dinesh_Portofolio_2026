import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import AdminDashboardClient from "./AdminDashboardClient";
import { getPortfolioData, getAnalyticsSummary } from "@/lib/dataStore";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const cookieStore = await cookies();
  const payload = await verifyToken(cookieStore.get("admin_token")?.value);
  if (!payload) redirect("/admin/login");

  let portfolioData, analytics;
  try {
    [portfolioData, analytics] = await Promise.all([getPortfolioData(), getAnalyticsSummary()]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    console.error("[admin] data store unavailable:", msg);
    const notConfigured = msg.includes("GITHUB_TOKEN");
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold">Can&apos;t load your data</h1>
        <p className="mt-4 text-[var(--fg-muted)]">
          {notConfigured
            ? "The GitHub data store is not configured. Set GITHUB_TOKEN and GITHUB_REPO (and optionally GITHUB_BRANCH) in your Cloudflare environment variables, then reload."
            : "GitHub could not be reached or rejected the request. Check that GITHUB_TOKEN is valid and has Contents read/write access to GITHUB_REPO."}
        </p>
      </main>
    );
  }

  return <AdminDashboardClient initialData={portfolioData} analytics={analytics} adminEmail={payload.email} />;
}
