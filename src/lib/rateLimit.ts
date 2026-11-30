/**
 * In-memory rate limiter — no Redis needed.
 * Resets per sliding window per IP.
 */
const store = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; remaining: number; resetIn: number } {
  const now = Date.now();
  // Prune expired entries as we go. (A global setInterval is not allowed
  // on Cloudflare Workers, so cleanup happens on each call instead.)
  if (store.size > 500) {
    for (const [k, v] of Array.from(store.entries())) if (now > v.resetAt) store.delete(k);
  }
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, resetIn: windowMs };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetIn: entry.resetAt - now };
  }

  entry.count++;
  return {
    allowed: true,
    remaining: maxRequests - entry.count,
    resetIn: entry.resetAt - now,
  };
}


