# NOVA — Project & Buyer Brief

**Product:** NOVA  
**Live demo:** https://nova-3-0.pages.dev/  
**Source repository:** https://github.com/abhinav16666/NOVA-3.0  
**Project type:** Early-stage AI home-design web prototype  
**Status:** Working prototype; not yet a production-ready commercial service.

## 1. Product overview

NOVA lets a visitor upload a home photograph, choose an interior or exterior design direction, describe the desired changes, and generate an AI-edited visual concept. The goal is to help people explore home-design ideas before speaking with a designer or contractor.

## 2. Demonstrated features

The project owner has manually tested and reported that these features work:

- Professional monochrome homepage on desktop
- Responsive mobile layout
- AI photo editing through a Cloudflare Pages Function and Workers AI
- Before-and-after comparison slider
- Download generated image
- Save and reload project settings in the same browser
- Homepage navigation links

**Important:** These checks are based on the project owner's reported tests. They are not an independent security, accessibility, load, or cross-device audit.

## 3. Technology

- Front end: HTML, CSS and JavaScript in `index.html`
- Hosting and serverless endpoint: Cloudflare Pages / Pages Functions
- AI image editing: Cloudflare Workers AI, model configured in `functions/api/edit.js`
- Source control: GitHub
- The AI endpoint is served from the same site origin at `/api/edit`

Confirm current model availability, free-tier allowances, pricing and account configuration directly with Cloudflare before relying on them. Free-tier quotas and model terms can change.

## 4. Known limitations and buyer diligence

NOVA should be described as a prototype, not a finished SaaS business.

- AI results are visual concepts and may change architectural details; they are not construction drawings or professional design advice.
- AI availability, latency, output quality and usage allowances depend on the external provider.
- Saved projects store design settings locally in the current browser; they do not provide cloud sync or a user account.
- The 3D studio contains basic demonstration geometry, not a professional CAD/BIM editor or detailed real-world home models.
- The chat helper is a lightweight local demo assistant, not a connected general-purpose LLM.
- Authentication, cloud project storage, user-specific quotas, payments, moderation, analytics and strong abuse prevention are not implemented as a complete commercial platform.
- Privacy policy, terms of service, data-retention policy, accessibility review, security review and production monitoring need to be completed before public commercial use.
- The owner should verify ownership and licenses for all code, fonts, models, images, dependencies and branding before any transfer.

## 5. Suggested next development milestones

1. Add privacy notice, terms, contact and clear AI-provider disclosure.
2. Add secure authentication and server-side rate limits.
3. Add user-controlled project storage only after a privacy and security design.
4. Add upload validation, file-size limits, abuse prevention and safe error handling.
5. Add monitoring and cost/usage alerts that do not expose secrets.
6. Replace placeholder 3D geometry with licensed, detailed assets or clearly label it as a preview.
7. Run browser, mobile, accessibility, security and load testing.
8. Document deployment, environment bindings, rollback and support procedures.

## 6. Commercial evaluation

There is no verified revenue, paying customer base, user-growth data or independent technical audit supplied for this project. Therefore, no guaranteed sale price or business valuation can be stated.

A buyer should evaluate the source code, live demo, verified feature behaviour, external-service dependencies, operating costs, ownership/licensing evidence and work still required. Any indicative prototype price is only a negotiation starting point, not an appraisal or promise of sale.

## 7. Handover checklist

- [ ] Confirm repository ownership and access rights.
- [ ] Confirm domain and hosting account ownership.
- [ ] List all third-party services, models and licenses.
- [ ] Document deployment settings and AI binding name (never include secrets).
- [ ] Remove test data and rotate any credentials that may have been exposed.
- [ ] Transfer accounts and billing only through the providers' official processes.
- [ ] Agree in writing what is included: source code, branding, domain, hosting, documentation and support.
- [ ] Have a parent/guardian supervise any commercial discussion, agreement, account transfer or payment if the project owner is under 18.

## 8. Contact and ownership

Complete this section with the owner's chosen public contact details only when ready to share them. Do not publish private phone numbers, home addresses, passwords, API keys or account identifiers.
