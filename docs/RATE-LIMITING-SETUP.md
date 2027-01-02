# NOVA rate-limiting setup (separate test branch)

This implementation is isolated on the `nova/security-rate-limit` branch. It does not change the existing `nova/real-photo-editor` branch or the production site.

## What it does

- Uses a separate Cloudflare Worker named `nova-rate-limiter`.
- Uses a SQLite-backed Durable Object to keep a shared, atomic request counter.
- Allows up to 10 image-edit requests per 10-minute window per client IP.
- Hashes the client IP before using it as a Durable Object identifier; the raw IP is not written to Durable Object storage.
- Returns HTTP 429 with `Retry-After` when the limit is exceeded.
- The Worker is configured with `workers_dev: false` and no public route. The Pages Function calls it through a Service Binding.

A per-IP limit can affect several people sharing one home, school, office, or mobile-carrier network. It is a basic abuse-control measure, not a complete anti-abuse system; users may share IPs or change networks.

## Deploy the limiter Worker

1. In Cloudflare, open **Workers & Pages** and create a Worker connected to this GitHub repository.
2. Set the Worker root directory to `rate-limiter`.
3. Use the Worker name `nova-rate-limiter`.
4. Use `npx wrangler deploy` as the deploy command. No build command is needed.
5. Confirm deployment succeeds. The Wrangler config creates the SQLite Durable Object namespace and migration.

Do not add a public route or enable a `workers.dev` URL for this service. It is designed to be called only through a Pages Service Binding.

## Bind the Worker to the NOVA Pages project

Cloudflare Pages supports Service Bindings for calling a Worker from a Pages Function.

1. Open the `nova-3-0` Pages project.
2. Go to **Settings → Bindings → Add → Service binding**.
3. Set **Variable name** to `NOVA_RATE_LIMITER`.
4. Select the Worker service `nova-rate-limiter`.
5. Configure the binding for the preview environment used by this branch first.
6. Redeploy the Pages preview deployment so the binding is available to the Function.

Only after the preview works should the binding be added to production and the change be considered for merge.

## Test before production

- Confirm `GET /api/edit` still reports the AI binding health.
- Make one valid test edit and confirm the image is returned and downloads.
- Make 10 valid edits from the same network within 10 minutes; the next request should receive HTTP 429 and a `Retry-After` header.
- Wait for the window to expire and confirm editing works again.
- Confirm missing service binding fails closed with HTTP 503 rather than calling Workers AI without protection.
- Check Cloudflare Worker and Pages Function logs for unexpected errors.

## Free-plan and safety notes

Durable Objects with SQLite are available on Cloudflare's Free plan, subject to current plan limits. Free does not mean unlimited. Review Cloudflare's current Durable Objects limits before deployment.

This is a preliminary implementation, not a security audit. It has not yet been deployed or runtime-tested in the user's Cloudflare account. Do not merge it into the production branch until the preview tests pass. A parent or guardian should supervise Cloudflare account and deployment changes.
