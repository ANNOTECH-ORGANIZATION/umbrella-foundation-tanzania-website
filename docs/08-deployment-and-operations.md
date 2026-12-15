# 08. Deployment and operations

## 1. Pipeline

| Event | What happens |
| --- | --- |
| Push to any branch / PR | GitHub Actions: install, lint, `astro check`, build, link check, Lighthouse CI, axe. Cloudflare Pages builds a preview URL |
| Merge to `main` | Cloudflare Pages builds and deploys production |
| Editor publishes in Sanity | Sanity webhook calls the Cloudflare Pages deploy hook; production rebuilds |
| Monthly (1st of month) | Dependabot/Renovate opens dependency update PRs |

Production build guards (fail the build):

- Placeholder content still present (`[PLACEHOLDER]` marker or `TODO` in content) (R-CON-04)
- `donation.ts` not verified (R-DON-02)
- A story without consent or approver (defence in depth beyond Sanity validation)

## 2. Configuration

| Variable | Used by | Secret | Set in |
| --- | --- | --- | --- |
| `PUBLIC_SANITY_PROJECT_ID` | Build | No | Cloudflare Pages, `.env` |
| `PUBLIC_SANITY_DATASET` | Build | No | Cloudflare Pages per environment |
| `SANITY_API_READ_TOKEN` | Build, only if drafts preview is enabled (D-07) | Yes | Cloudflare Pages (preview only) |
| `PUBLIC_SITE_URL` | Build (canonical, sitemap) | No | Cloudflare Pages |
| `TURNSTILE_SITE_KEY` | Build | No | Cloudflare Pages |
| `TURNSTILE_SECRET_KEY` | Function | Yes | Cloudflare Pages |
| `INQUIRY_TO`, `INQUIRY_FROM` | Function | No | Cloudflare Pages |
| `CF_PAGES_DEPLOY_HOOK` | Sanity webhook | Yes | Sanity webhook settings |

An `.env.example` in the repo lists all variables without values.

## 3. Domain and DNS

1. Register `umbrellafoundation.or.tz` [OPEN Q38] through a tzNIC-accredited registrar,
   in the foundation's name (`.or.tz` requires organisation documents; check with the
   registrar).
2. Point nameservers to Cloudflare.
3. Add the custom domain to Cloudflare Pages; HTTPS certificate is automatic.
4. Redirect `www` to the bare domain (or the reverse; pick one).
5. Create a free Resend account, verify the sending domain (DNS records in Cloudflare), and set
   `RESEND_API_KEY`, `INQUIRY_TO`, `INQUIRY_FROM`, `TURNSTILE_SECRET_KEY` and `EMAIL_PROVIDER=resend`
   as Pages secrets/variables.

## 4. Runbook

| Situation | Action |
| --- | --- |
| Site down | Check Cloudflare status page; Pages serves the last good deploy, so true downtime is rare |
| Bad content published | Editor unpublishes in Sanity; site rebuilds in about 2 minutes |
| Bad code deploy | Cloudflare Pages → Deployments → "Rollback" to previous deploy; then fix in a PR |
| Build failing after publish | Check Cloudflare Pages build log; usually a validation guard (missing consent/approver) |
| Spam getting through | Raise Turnstile mode, tighten rate limit rule |
| Form emails not arriving | Check the Resend dashboard (domain verified, delivery log) and the Function logs; meanwhile the form shows the WhatsApp fallback |
| Someone reports a fake account or number | Post a warning on official accounts; add a dated notice on the site; report the account to the platform |
| Payment details must change | Follow the procedure in doc 05 §1 exactly |
| Story removal request | Unpublish within 48 hours; confirm to the person |
| Staff member leaves | Remove their Sanity/Cloudflare access the same day; rotate shared passwords |

## 5. Backups

- Code: GitHub (plus local clones)
- Content: weekly `sanity dataset export` by a scheduled GitHub Action, stored as a
  workflow artifact (90 days) [DECIDE D-11: longer-term storage]
- Images: included in the dataset export
- Config and payment details: in git history

## 6. Maintenance calendar

| When | Task | Who |
| --- | --- | --- |
| Monthly | Merge dependency updates after CI passes | Technical owner |
| Monthly | At least one new story | Content owner |
| Quarterly | Check all links, official accounts list, contact numbers; test the form and a TZS 1,000 donation | Technical owner + foundation lead |
| Quarterly | Review admin access lists | Technical owner |
| Yearly | Renew domain (set auto-renew); review privacy notice | Foundation lead |

## 7. Cost

| Item | Cost |
| --- | --- |
| Cloudflare Pages, Turnstile, Web Analytics; Resend (3,000 emails/month) | Free plans |
| Sanity | Free plan (check limits against usage yearly) |
| GitHub | Existing organization |
| Domain `.or.tz` | Yearly fee [OPEN Q39: get registrar quote] |
| People | Content owner's time (about 2 hours per story); technical owner about 2 hours per month |
