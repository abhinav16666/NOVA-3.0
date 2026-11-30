const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 10;

export class NovaRateLimiter {
  constructor(ctx) {
    this.ctx = ctx;
  }

  async fetch(request) {
    if (request.method !== "POST" || new URL(request.url).pathname !== "/check") {
      return new Response("Not found", { status: 404 });
    }

    const now = Date.now();
    this.ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS rate_limit (bucket TEXT PRIMARY KEY, window_start INTEGER NOT NULL, request_count INTEGER NOT NULL)"
    );

    const rows = this.ctx.storage.sql.exec(
      `INSERT INTO rate_limit (bucket, window_start, request_count)
       VALUES ('image-edit', ?, 1)
       ON CONFLICT(bucket) DO UPDATE SET
         window_start = CASE
           WHEN rate_limit.window_start <= ? THEN excluded.window_start
           ELSE rate_limit.window_start
         END,
         request_count = CASE
           WHEN rate_limit.window_start <= ? THEN 1
           ELSE rate_limit.request_count + 1
         END
       RETURNING request_count, window_start`,
      now,
      now - WINDOW_MS,
      now - WINDOW_MS
    ).toArray();

    const row = rows[0];
    if (!row) return new Response("Unavailable", { status: 503 });

    if (row.request_count > MAX_REQUESTS) {
      const retryAfter = Math.max(1, Math.ceil((row.window_start + WINDOW_MS - now) / 1000));
      return Response.json(
        { ok: false, error: "Too many image-edit requests. Please wait before trying again." },
        { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } }
      );
    }

    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST" || new URL(request.url).pathname !== "/check") {
      return new Response("Not found", { status: 404 });
    }

    // This Worker is intended to be called through a private Pages Service Binding.
    // Hash the edge-provided client IP before using it as a Durable Object name.
    const clientIp = request.headers.get("x-nova-client-ip");
    if (!clientIp || clientIp.length > 64) return new Response("Unavailable", { status: 503 });

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(clientIp));
    const bucketId = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    const id = env.LIMITER.idFromName(bucketId);
    return env.LIMITER.get(id).fetch("https://rate-limiter.internal/check", { method: "POST" });
  }
};
