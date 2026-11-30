import { PortfolioData, AnalyticsEvent } from "@/types";
import { readGitHubFile, writeGitHubFile } from "./github";
// Copy of the data bundled at build time, used if GitHub can't be reached
import bundledPortfolio from "../../data/portfolio.json";

const PORTFOLIO_PATH = "data/portfolio.json";
const ANALYTICS_PATH = "data/analytics.json";

const defaultPortfolio: PortfolioData = {
  about: { bio: "", bioH: "", location: "", available: true },
  projects: [],
  skills: [],
  experience: [],
  certifications: [],
  achievements: [],
  testimonials: [],
  resumeUrl: "",
};

interface AnalyticsStore {
  events: AnalyticsEvent[];
  uniqueIPs: string[];
}

const defaultAnalytics: AnalyticsStore = { events: [], uniqueIPs: [] };

// ─── Portfolio ─────────────────────────────────────────────────────────────

export async function getPortfolioData(): Promise<PortfolioData> {
  const { data } = await readGitHubFile(PORTFOLIO_PATH, defaultPortfolio);
  return data;
}

/**
 * For the public home page only: if GitHub can't be reached (missing token,
 * outage, rate limit), show the copy bundled at build time instead of a 500.
 * Admin reads/writes keep using getPortfolioData so they never save stale data.
 */
export async function getPublicPortfolioData(): Promise<PortfolioData> {
  try {
    return await getPortfolioData();
  } catch (err) {
    console.error(
      "[dataStore] GitHub read failed, serving bundled data:",
      err instanceof Error ? err.message : err
    );
    return bundledPortfolio as unknown as PortfolioData;
  }
}

export async function savePortfolioData(data: PortfolioData): Promise<void> {
  const { sha } = await readGitHubFile(PORTFOLIO_PATH, defaultPortfolio);
  await writeGitHubFile(
    PORTFOLIO_PATH,
    data,
    sha,
    "admin: update portfolio data"
  );
}

// ─── Analytics ─────────────────────────────────────────────────────────────

export async function getAnalyticsData(): Promise<AnalyticsStore> {
  const { data } = await readGitHubFile(ANALYTICS_PATH, defaultAnalytics);
  return data;
}

export async function saveAnalyticsData(data: AnalyticsStore): Promise<void> {
  const { sha } = await readGitHubFile(ANALYTICS_PATH, defaultAnalytics);
  await writeGitHubFile(ANALYTICS_PATH, data, sha, "analytics: reset");
}

export async function recordEvent(
  event: AnalyticsEvent,
  ip?: string
): Promise<void> {
  try {
    const { data: store, sha } = await readGitHubFile(
      ANALYTICS_PATH,
      defaultAnalytics
    );
    store.events.push(event);
    // Keep last 10,000 events to avoid bloat
    if (store.events.length > 10000) {
      store.events = store.events.slice(-10000);
    }
    if (ip && !store.uniqueIPs.includes(ip)) {
      store.uniqueIPs.push(ip);
    }
    await writeGitHubFile(
      ANALYTICS_PATH,
      store,
      sha,
      "analytics: record event"
    );
  } catch (err) {
    // Best-effort: a simultaneous write can conflict on SHA. Log so real
    // failures (e.g. a token without write access) are visible.
    console.warn("[analytics] event not saved:", err instanceof Error ? err.message.slice(0, 200) : err);
  }
}

export async function getAnalyticsSummary() {
  const store = await getAnalyticsData();
  const events = store.events;
  const now = new Date();

  const today = now.toISOString().split("T")[0];
  const weekAgo = new Date(
    now.getTime() - 7 * 24 * 60 * 60 * 1000
  ).toISOString();
  const monthAgo = new Date(
    now.getTime() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  const pageViews = events.filter((e) => e.type === "page_view");
  const projClicks = events.filter((e) => e.type === "project_click");

  // Visits by day (last 14 days)
  const visitsByDay: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];
    visitsByDay[d] = 0;
  }
  pageViews.forEach((e) => {
    const d = e.timestamp.split("T")[0];
    if (d in visitsByDay) visitsByDay[d]++;
  });

  // Top projects
  const projMap: Record<string, { title: string; clicks: number }> = {};
  projClicks.forEach((e) => {
    const id = e.metadata?.projectId || "unknown";
    const title = e.metadata?.title || "Unknown";
    if (!projMap[id]) projMap[id] = { title, clicks: 0 };
    projMap[id].clicks++;
  });
  const topProjects = Object.entries(projMap)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 5);

  // Device breakdown
  const deviceMap: Record<string, number> = {
    Mobile: 0,
    Tablet: 0,
    Desktop: 0,
  };
  pageViews.forEach((e) => {
    const ua = (e.userAgent || "").toLowerCase();
    if (/mobile/i.test(ua) && !/tablet/i.test(ua)) deviceMap.Mobile++;
    else if (/tablet|ipad/i.test(ua)) deviceMap.Tablet++;
    else deviceMap.Desktop++;
  });

  return {
    totalVisits: pageViews.length,
    uniqueVisitors: store.uniqueIPs.length,
    projectClicks: projClicks.length,
    resumeDownloads: events.filter((e) => e.type === "resume_download").length,
    contactClicks: events.filter((e) => e.type === "contact_click").length,
    todayVisits: pageViews.filter((e) => e.timestamp.startsWith(today)).length,
    weekVisits: pageViews.filter((e) => e.timestamp >= weekAgo).length,
    monthVisits: pageViews.filter((e) => e.timestamp >= monthAgo).length,
    topProjects,
    visitsByDay: Object.entries(visitsByDay).map(([date, count]) => ({
      date,
      count,
    })),
    deviceBreakdown: Object.entries(deviceMap).map(([device, count]) => ({
      device,
      count,
    })),
  };
}
