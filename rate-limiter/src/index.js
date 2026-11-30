export class NovaRateLimiter {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }

  async fetch(request) {
    if (request.method !== "POST" || new URL(request.url).pathname !== "/check") {
      return new Response("Not found", { status: 404 });
    }

    const now = Date.now();
    const windowMs = 10 * 60 * 1000;
    const maxRequests = 5;

    const result = await this.ctx.storage.transaction(async (txn) => {
      let state = await txn.get("window");
      if (!state || now >= state.resetAt) {
        state = { count: 0, resetAt: now + windowMs };
      }

      if (state.count >= maxRequests) {
        return { allowed: false, resetAt: state.resetAt };
      }

      state.count += 1;
      await txn.put("window", state);
      return { allowed: true, resetAt: state.resetAt };
    });

    if (!result.allowed) {
      const retryAfter = Math.max(1, Math.ceil((result.resetAt - now) / 1000));
      return Response.json(
        { ok: false, error: "Too many image-edit requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } }
      );
    }

    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }
}

export default {
  async fetch() {
    return new Response("NOVA rate-limit service", { status: 200 });
  }
};
