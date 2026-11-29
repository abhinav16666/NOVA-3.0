# NOVA

NOVA is a photo-based home design concept. The browser interface is hosted separately from the private Node.js API.

## Files

- `index.html` — NOVA interface and photo editor
- `server.js` — private image-editing API
- `package.json` — API dependencies and scripts
- `.env.example` — environment variable template (no secrets)

## API setup

Requires Node.js 20 or newer.

1. Run `npm install`.
2. Copy `.env.example` to a local file named `.env`.
3. Fill in the values locally. Never commit the real `.env` file.
4. Run `npm start`.
5. Open `http://localhost:3000/api/health` to check the service.

The browser sends a multipart `POST /api/edit` request with `image`, `prompt`, `roomType`, and `style`, plus the private beta access-code header.

## Hosting

Deploy this folder as a Node web service. Set these as private environment variables in the hosting dashboard:

- `OPENAI_API_KEY` — private server-side key
- `NOVA_ACCESS_CODE` — private beta code, at least 12 characters
- `ALLOWED_ORIGINS` — exact website origin, e.g. `https://YOUR-GITHUB-USERNAME.github.io`
- `OPENAI_IMAGE_MODEL` — optional; defaults to `gpt-image-2`

Never place an OpenAI API key in HTML, browser JavaScript, GitHub, or a public file. The frontend asks for the API address and private beta code at runtime; do not hard-code the code into the page.

## Important security and cost note

This is a private beta starter, not a finished public SaaS authentication system. A shared access code can be copied by anyone who receives it. Before opening NOVA to the public or selling access, add individual user accounts, per-user quotas, abuse monitoring, persistent rate limiting, and billing controls. The current per-IP rate limit is only a basic safeguard. Have a parent or guardian supervise API billing, hosting accounts, and any sale arrangements.

AI image edits use paid API usage. A successful deployment and a valid API account/model entitlement are required; code in GitHub alone does not make image editing live.
