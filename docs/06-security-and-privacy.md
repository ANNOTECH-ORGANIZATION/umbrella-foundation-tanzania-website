# 06. Security and privacy

## 1. Threats that matter for this site

| Threat | Example | Main controls |
| --- | --- | --- |
| Donation fraud | Fake site or account with a different M-Pesa number | One official number, payer name shown, official-accounts list, two-person change procedure (doc 05) |
| Account takeover | Someone gets into Cloudflare, the admin page, registrar or email | 2FA everywhere, owner accounts in foundation's name, few admins |
| Defacement | Changing content to scam or embarrass | Static site, CMS roles, build history allows instant rollback |
| Harm to beneficiaries | Child's full name, school and photo published | Consent fields, first names by default, approver required |
| Form abuse | Spam, flooding the inbox | Honeypot, Turnstile, rate limit; `/api/inquiry` refuses posts from other websites (`Origin`, `Sec-Fetch-Site`), bodies over 16 KB and anything but form data before reading them |
| Personal data leak | Form messages stored and leaked | Nothing stored; email only |

## 2. Accounts and ownership

All accounts are created with a **foundation-owned email address** (e.g.
`tech@<domain>`), not a developer's personal email. 2FA with an authenticator app (not SMS
where avoidable). Credentials stored in a shared password manager [DECIDE D-09: which].

| Account | Owner | Admins | 2FA |
| --- | --- | --- | --- |
| Domain registrar (.or.tz) | Foundation | Foundation lead, technical owner | Required |
| Cloudflare (DNS, Pages, Turnstile); Resend (form email) | Foundation | Technical owner, developer until handover | Required |
| Admin page (`/admin/`) | Foundation | Technical owner, content owner, a backup | Strong own password per person (2FA optional via Cloudflare Access) |
| GitHub repository | Annotech organization [DECIDE D-06: transfer at handover?] | Annotech | Required |
| Foundation email | Foundation | Foundation lead | Required |

At handover, the developer's admin access is reduced to what the support agreement needs,
or removed.

## 3. Site hardening

- HTTPS only, HSTS (`max-age=31536000; includeSubDomains`, preload after 1 month stable)
- Security headers in `public/_headers`:
  - `Content-Security-Policy`: `default-src 'self'`; `img-src 'self' data:`;
    `script-src 'self' challenges.cloudflare.com static.cloudflareinsights.com`;
    `frame-src challenges.cloudflare.com`; `connect-src 'self' cloudflareinsights.com`;
    `form-action 'self'`; `frame-ancestors 'none'`; `base-uri 'self'`
  - A second policy in a `<meta>` tag on every page (Astro `security.csp`): inline scripts run
    only if their SHA-256 hash is listed, so a script injected into a page does not run. The
    header still allows inline scripts because it cannot know the hashes; browsers apply both
    policies, so the stricter one wins. Styles may stay inline (they cannot run code).
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
    `Permissions-Policy` denying camera, microphone, geolocation
- `/.well-known/security.txt` (RFC 9116) tells security researchers how to report a problem:
  the contact page for now, the public email once verified (Q26)
- No third-party scripts other than Turnstile and Cloudflare Web Analytics
- Dependencies: lockfile committed, Dependabot monthly (site, GitHub Actions), and
  `pnpm audit --prod --audit-level high` in CI: a high or critical advisory fails the
  build. Moderate ones are reviewed when Dependabot updates arrive. Advisories in tools'
  own dependencies that have a fix in the same major version are pinned with `overrides`;
  remove them once the tool updates
- Secrets only in Cloudflare environment variables, never in the repo
- The admin page: see doc 12 §4 (password hashing, lockout, sessions, CSRF, strict CSP, upload checks). The build reads only published content, with a read-only token (`CONTENT_TOKEN`)

## 4. Personal data (Tanzania)

Tanzania's Personal Data Protection Act (2022) and its regulator, the Personal Data
Protection Commission, likely apply to the foundation as it collects contact details
through the form. **[OPEN Q41] A lawyer confirms obligations before launch**, including
whether the foundation must register as a data controller.

What the site does:

| Data | Collected? | Where it goes | Kept for |
| --- | --- | --- | --- |
| Form fields (name, contact, message) | Yes | Foundation inbox only | Foundation's policy [OPEN]; suggested 12 months |
| IP address | Processed by Cloudflare for Turnstile and rate limiting | Cloudflare | Cloudflare's policy |
| Cookies | None set by the site | | |
| Analytics | Aggregate page views, no cookies, no personal profiles | Cloudflare Web Analytics | |

## 5. Beneficiary dignity and consent (BRD §6)

- No photo, video or name of a child or beneficiary family without **written consent**
  (parent or guardian for anyone under 18). Forms are kept offline, never uploaded.
- Default: first name or initials, district (not street), no health, income or school
  grade details.
- Every story has a named approver.
- Money figures must match the foundation's records.
- Anyone can ask for their story to be removed; the editor unpublishes it within 48 hours
  and the site rebuilds automatically.

Note from the round 1 answers: several beneficiaries are already named in full on social
media. The website still applies the rules above, story by story.
