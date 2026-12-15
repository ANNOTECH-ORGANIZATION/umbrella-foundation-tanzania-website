# The Umbrella Foundation Tanzania: Website

Bilingual (Swahili / English) website for **The Umbrella Foundation Tanzania**.

Status: discovery. No code yet. The requirements and technical spec are in
[`docs/BRD-and-TSD.md`](docs/BRD-and-TSD.md) (source PDF:
[`docs/BRD-and-TSD-v2.pdf`](docs/BRD-and-TSD-v2.pdf)).

## Planned stack (pending the foundation's decision, TSD §1)

| Option | When |
| --- | --- |
| **Astro + Sanity (free tier) on Cloudflare Pages** | A developer stays involved after launch |
| WordPress with a lightweight theme | No developer remains after launch |

Astro option: static build, Sanity content at build time, rebuild on CMS
webhook, Cloudflare Pages hosting, one Pages Function for the inquiry form,
no site-owned database.

## Phase 1 scope

- Pages: Home, About, Programs and Stories, Get Involved, Contact, Privacy and Consent
- Routes `/sw/` (default) and `/en/`, language toggle on every page
- Donation **instructions** only (no payment gateway)
- One inquiry form (honeypot + Cloudflare Turnstile, emailed, nothing stored)

## Ground rules

- Nothing marked `[VERIFY]` in the facts register goes live without a document behind it.
- No photo, video or name of a child or beneficiary family without written guardian consent.
- Never auto-translate beneficiary stories.
- Performance budget: < 500 KB per page excluding images, images WebP ≤ 200 KB, < 3 s on throttled 3G.
