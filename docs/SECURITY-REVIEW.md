# NOVA — Preliminary Security & Readiness Review

**Review type:** Static source review of the current `index.html` and `functions/api/edit.js` on the `nova/real-photo-editor` branch.  
**Not included:** Live penetration testing, dependency audit, Cloudflare account review, browser automation, privacy/legal review or load testing.

## Findings

### High priority before a public commercial launch

1. **No visible per-user or per-IP usage controls in the reviewed image endpoint.** The endpoint calls Workers AI when a valid request is submitted. Add server-side rate limiting and abuse controls before promoting it widely; do not rely on front-end restrictions.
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
- The HTML interface stores saved project settings in the visitor's browser. This is not cloud backup.

## Required pre-launch checklist

- [ ] Configure and test a Cloudflare edge rate-limiting/WAF rule for `POST /api/edit` (for example, a conservative per-IP request threshold). Confirm the rule is available on the account plan. The application code does not yet provide durable per-user or per-IP rate limiting; do not treat the new request-size checks as a substitute.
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
