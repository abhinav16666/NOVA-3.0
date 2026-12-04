# NOVA — Privacy Notice (Draft)

**Status: Draft for review. Not legal advice. Do not publish as a final legal policy without checking it against the actual deployment and applicable law.**

## What NOVA does

NOVA is an experimental home-design prototype. A visitor may select a home photo, enter a design prompt and request an AI-generated visual concept.

## Photo processing

When a visitor submits a photo for editing, the browser sends the prepared image and design prompt to NOVA's `/api/edit` endpoint. The endpoint forwards the image and prompt to Cloudflare Workers AI to generate the result.

Do not upload photographs containing sensitive personal information, people who have not consented, security systems, documents, addresses or other details you do not want processed by an external AI service.

## Saved projects

The prototype's saved-project feature stores design settings in local browser storage on the device being used. It is not an online account, cloud backup or cross-device synchronization feature. Clearing browser data may remove those saved settings.

## Third-party services

The website is hosted using Cloudflare Pages and uses Cloudflare Workers AI for image processing. Review the current Cloudflare privacy documentation and service terms to understand their handling of submitted content. NOVA's owner should verify the actual account configuration and provider terms before publishing this notice.

## Information not yet established

This prototype has not been independently audited for all browser storage, server logs, hosting logs, analytics or third-party resource behaviour. Do not make claims about exact retention periods, deletion guarantees, data residency or provider training practices until these have been confirmed from current provider terms and the deployed configuration.

## Children's privacy and contact

Before public launch, the owner must decide the intended audience, add a suitable contact process and obtain qualified guidance on applicable privacy and age-related requirements.

## Changes and questions

A real public release must include a valid contact address controlled by the project owner or responsible organization. Do not publish a private home address, personal phone number, passwords or API credentials.
