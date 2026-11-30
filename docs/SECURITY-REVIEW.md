# NOVA — Preliminary Security & Readiness Review

**Review type:** Preliminary static source review. The rate-limiting changes are isolated on `nova/security-rate-limit`; the live production branch remains `nova/real-photo-editor`.  
**Not included:** Live penetration testing, dependency audit, Cloudflare account review, browser automation, privacy/legal review or load testing.

## Findings

### High priority before a public commercial launch

1. **Rate limiting implementation is prepared but not deployed or runtime-tested.** The `nova/security-rate-limit` branch adds a private Worker + SQLite Durable Object limiter (10 requests per IP per 10 minutes) and checks it before Workers AI. It remains inactive until the Worker is deployed and the Pages Service Binding `NOVA_RATE_LIMITER` is configured. Do not merge or promote this branch before preview tests pass.
2. **No authentication or user-specific quotas.** The current prototype should be treated as a public demo, not a paid multi-user service.
3. **Privacy and consent need a proper user-facing explanation.** Users should know their image is sent to Cloudflare Workers AI for processing, and should avoid uploading private or sensitive home images.
4. **External service dependency.** Model availability, quota, response format and pricing may change. Add monitoring and a graceful failure path.

### Improvements implemented in this branch

- The API rejects declared request bodies larger than 6 MB before parsing multipart form data, requires a multipart form submission, rejects empty files, and handles image-read failures safely. The 5 MB JPEG limit and JPEG signature check remain in place.
- The API accepts only the design styles offered by the interface, in addition to validating prompt length and interior/exterior selection.
- The interface now requires an explicit acknowledgement that the photo and prompt are sent to Cloudflare Workers AI, and its prompt limit is aligned with the server limit.
- A `_headers` file adds baseline headers to static-site responses. The Pages Function also adds security headers directly to its JSON and image responses and disables API response caching. A strict Content Security Policy is not yet configured because the current page uses inline scripts and external libraries; it needs a careful compatibility review. The early 6 MB request check uses the `Content-Length` header when present; platform-level request limits and rate limiting remain necessary.

### Improvements identified in the source

- The upload UI previously claimed WEBP and a 10 MB maximum, while the server accepts JPEG only and enforces 5 MB. The upload label has now been corrected to say JPG only and max 5 MB.
- Server-side checks validate JPEG MIME type and JPEG signature, prompt length and the interior/exterior selector.
- API responses use `Cache-Control: no-store`; generated image responses also set `X-Content-Type-Options: nosniff`.
- The endpoint logs model failures server-side and returns a generic error to the visitor.
- The separate `nova/security-rate-limit` test branch adds a SQLite-backed Durable Object counter with an atomic update and hashes the Cloudflare edge client IP before using it as a Durable Object identifier. Setup instructions: `docs/RATE-LIMITING-SETUP.md`. This is a preliminary implementation and has not been deployed or tested in the Cloudflare account.
- The HTML interface stores saved project settings in the visitor's browser. This is not cloud backup.

## Required pre-launch checklist

- [ ] Deploy the `nova-rate-limiter` Worker and bind it to the Pages project as Service Binding `NOVA_RATE_LIMITER` in preview first; follow `docs/RATE-LIMITING-SETUP.md`.
- [ ] Test the per-IP threshold, `Retry-After` response, reset window, and fail-closed behavior before considering a production merge. Shared household/school/mobile IPs may share a quota.
- [ ] Confirm Cloudflare platform request-size limits and test oversized requests, including requests where `Content-Length` is absent.
- [ ] Add clear privacy notice and consent before photo submission.
- [ ] Confirm provider terms, data handling, model usage rights and current pricing.
- [ ] Add a contact/support method that does not expose private personal details.
- [ ] Audit all third-party scripts, libraries, fonts, icons, images and 3D assets for license compatibility.
- [ ] Add automated tests for invalid files, oversized files, invalid prompts, provider errors and normal image output.
- [ ] Test current browsers and mobile devices, keyboard navigation and screen-reader labels.
- [ ] Review security headers and Content Security Policy for the deployed site.
- [ ] Configure monitoring and quota alerts without exposing credentials.
- [ ] Have a qualified adult/guardian supervise account, payment and any commercial release decisions if the project owner is under 18.

## Review conclusion

The reviewed code has basic input checks and safe response headers, but the prototype is **not security-audited or production-ready**. Do not accept payments or promise customer data protection until the checklist has been addressed and independently reviewed.
