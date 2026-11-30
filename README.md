# NOVA — free AI home photo editor

NOVA is a home-design prototype that lets a visitor upload a JPG/PNG photo, describe interior or exterior changes, and request an AI-generated design concept.

## Free architecture

- **Cloudflare Pages Free** hosts the website.
- **Cloudflare Pages Functions** provides the `/api/edit` endpoint.
- **Cloudflare Workers AI** runs the image-to-image model `@cf/runwayml/stable-diffusion-v1-5-img2img`.
- No OpenAI API key, paid Node server, or separate AI API key is needed.

The selected Cloudflare model is currently listed as beta and at $0.00 per step. Cloudflare Workers AI has a free daily allocation of 10,000 neurons. Model availability, limits, and quality can change; requests can fail when the service is busy or free allocation is exhausted.

## Deploy with Cloudflare Pages

1. Sign in to Cloudflare (ask a parent/guardian to supervise account setup).
2. Open **Workers & Pages** and create a **Pages** project.
3. Connect the GitHub repository `abhinav16666/NOVA-3.0`.
4. Select branch `nova/real-photo-editor` for the first test.
5. Framework preset: **None**. Build command: leave blank. Build output directory: `.` (the repository root).
6. Deploy the project.
7. In the Pages project, open **Settings → Functions → Workers AI bindings** (or the bindings section shown in your dashboard).
8. Add a binding with variable name `AI`, then save and redeploy.
9. Open the site's `/api/edit` path. It should return a small JSON health response.

The site and function are served from the same origin, so the browser does not need an API URL or API key.

### Triggering a new deployment

For a Git-integrated Pages project, Cloudflare automatically starts a deployment when a new commit is pushed to the configured production branch. A manual Retry button is not required for this normal deployment flow. Check the Deployments tab for the new build and its status.

## Test

1. Open the deployed NOVA site.
2. Upload a JPG or PNG home photo smaller than 5 MB.
3. Choose Interior or Exterior.
4. Describe the changes and select a style.
5. Click **Customize my photo**.
6. Download the generated concept if the model returns an image.

## Free-tier limitations

- The image-to-image model is **beta**. Results may change the room/building more than expected, and details may be distorted.
- The free Workers AI allowance is 10,000 neurons per day across eligible models. Limits reset daily at 00:00 UTC; requests may stop when limits are reached.
- Cloudflare Pages Free currently allows 500 builds per month. Pages Functions requests count against Workers Free quotas.
- Free hosting and AI availability are not guaranteed forever.
- The public demo has no user accounts, persistent per-user quotas, or strong abuse prevention. Do not treat it as a commercial SaaS or accept payments until proper authentication, abuse controls, privacy terms, and cost controls are added.
- Do not upload private or sensitive home photos. AI-generated design concepts are visual ideas, not engineering or construction plans.

## Local preview

Open `index.html` in a browser to preview the interface, but photo editing will only work after the Pages Function is deployed with the Workers AI binding.
