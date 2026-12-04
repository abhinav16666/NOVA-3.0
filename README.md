# NOVA — free AI home photo editor

NOVA is a home-design prototype that lets a visitor upload a JPG/PNG photo, describe interior or exterior changes, and request an AI-generated design concept.

## Product features

- Responsive monochrome landing page
- Interior and exterior photo-editing workflow
- AI-generated visual concepts using a reference photo
- Before-and-after comparison slider
- Download generated images
- Save and reload design settings locally in the same browser
- Basic 3D preview/demo area

The project owner reports manually testing the homepage on desktop and mobile, AI photo editing, comparison slider, image download, saved projects and navigation. This is not an independent QA or security audit.

## Project and demo documentation

- [Buyer brief, limitations and handover checklist](docs/BUYER-BRIEF.md)
- [Demo video script, recording checklist and presentation outline](docs/DEMO-GUIDE.md)
- [Preliminary security and launch-readiness review](docs/SECURITY-REVIEW.md)
- [Privacy notice draft — requires review before publication](docs/PRIVACY-NOTICE-DRAFT.md)

## Free architecture

- **Cloudflare Pages Free** hosts the website.
- **Cloudflare Pages Functions** provides the `/api/edit` endpoint.
- **Cloudflare Workers AI** uses `@cf/black-forest-labs/flux-2-klein-4b` for image editing.
- No OpenAI API key, paid Node server, or separate AI API key is needed.

The FLUX.2 [klein] 4B model supports image generation and editing using reference images. It is priced by input/output image tiles, not at $0 per request. Cloudflare Workers AI currently includes a shared free allocation of 10,000 Neurons per day. On the Workers Free plan, requests fail after the daily allowance is exhausted; they resume after the daily reset. Do not enable a paid plan or add billing details for this free-only setup.

## Deploy with Cloudflare Pages

1. Sign in to Cloudflare (ask a parent/guardian to supervise account setup).
2. Open **Workers & Pages** and create a **Pages** project.
3. Connect the GitHub repository `abhinav16666/NOVA-3.0`.
4. Select branch `nova/real-photo-editor` for the first test.
5. Framework preset: **None**. Build command: leave blank. Build output directory: `.` (the repository root).
6. Deploy the project.
7. In the Pages project, open **Settings → Functions → Workers AI bindings** (or the bindings section shown in your dashboard).
8. Add a binding with variable name `AI`, then save and redeploy.
9. Open the site's `/api/edit` path. It should return JSON with `ok: true` and `aiBindingConfigured: true`. If it says `false`, check the Pages project's Workers AI binding named exactly `AI`, then redeploy.

The site and function are served from the same origin, so the browser does not need an API URL or API key.

### Triggering a new deployment

For a Git-integrated Pages project, Cloudflare automatically starts a deployment when a new commit is pushed to the configured production branch. Check the Deployments tab for the new build and its status.

## Test

1. Open the deployed NOVA site.
2. Upload a JPG or PNG home photo smaller than 5 MB.
3. The browser resizes the reference image to a maximum 480-pixel edge so both dimensions remain below the model's 512×512 reference-image limit.
4. Choose Interior or Exterior.
5. Describe the changes and select a style.
6. Click **Customize my photo**.
7. Download the generated concept if the model returns an image.

## Free-tier limitations

- FLUX.2 [klein] 4B is a hosted partner model with per-image-tile pricing. The 10,000-Neuron daily free allocation is shared across eligible Workers AI usage; it is not unlimited. Cloudflare's published model pricing and daily allowance can change.
- On Workers Free, requests stop when the free daily allocation is exhausted. They resume after the daily reset. This project does not require upgrading or adding a payment method.
- The model accepts reference images smaller than 512×512 pixels; NOVA resizes uploads in the browser to a maximum 480-pixel edge before sending them.
- Image edits can alter details or fail to preserve exact architectural structure. Treat outputs as visual concepts, not engineering or construction plans.
- Cloudflare Pages Free has build and request limits. Free hosting and AI availability are not guaranteed forever.
- The public demo has no user accounts, persistent per-user quotas, or strong abuse prevention. Do not treat it as a commercial SaaS or accept payments until proper authentication, abuse controls, privacy terms, and cost controls are added.
- Saved projects store settings locally in the current browser; they are not cloud-synced and do not store a user's account data.
- The 3D studio is a basic demonstration, not professional CAD/BIM software.
- Do not upload private or sensitive home photos.

## Local preview

Open `index.html` in a browser to preview the interface, but photo editing will only work after the Pages Function is deployed with the Workers AI binding.
