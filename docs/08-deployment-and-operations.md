# 08. Deployment and operations

## 1. Pipeline

| Event | What happens |
| --- | --- |
| Push to any branch / PR | GitHub Actions (`.github/workflows/ci.yml`): lint and format, type checks, unit tests, build, `verify-build`, browser QA (axe, links, language toggle, Donate link), Lighthouse budget. Cloudflare Pages builds a preview URL |
| Merge to `main` | Cloudflare Pages builds and deploys production |
| Editor publishes in Sanity | Sanity webhook calls the Cloudflare Pages deploy hook; production rebuilds |
| Weekly (Monday) | `backup-content.yml` exports the Sanity dataset (§5) |
| Monthly | Dependabot opens dependency update PRs |

**Changes to `main` (D-16).** GitHub does not enforce branch protection on private repositories
on the free plan, so `main` is protected by a working agreement instead:

1. Nobody pushes to `main` directly. Every change goes through a pull request.
2. A pull request is merged only when the `site` and `studio` checks pass and the project
   sponsor has said to merge.
3. No force pushes to `main`, and `main` is never deleted.
4. One branch per piece of work, cut from the latest `main` and named `<who>/<topic>`
   (for example `claude/editor-preview`, `fix/form-error-text`). One pull request per
   branch; the branch is deleted after merging.

When the organisation moves to a paid plan (or at handover, D-06), turn this into a real
rule: GitHub → Settings → Branches → Add rule, pattern `main`; require a pull request;
require status checks `site` and `studio` and up-to-date branches; require conversation
resolution; block force pushes and deletion. Approvals: 0 with one developer, 1 once a
second reviewer exists.

Production build guards (fail the build):

Set `STRICT_CONTENT=true` on the production environment only. Then:

- Placeholder content still present fails the build (R-CON-04)
- `donation.ts` not verified (no valid date, fewer than two different names, or a malformed number) fails the build (R-DON-02)
- A story without consent or approver is never fetched: the Sanity query only asks for
  consented, approved stories (defence in depth beyond Sanity validation, R-CON-05)

## 2. Configuration

| Variable | Used by | Secret | Set in |
| --- | --- | --- | --- |
| `PUBLIC_SANITY_PROJECT_ID` | Build | No | Cloudflare Pages, `.env` |
| `PUBLIC_SANITY_DATASET` | Build | No | Cloudflare Pages per environment |
| `SANITY_API_READ_TOKEN` | Build, only if drafts preview is enabled (D-07) | Yes | Cloudflare Pages (preview only) |
| `PUBLIC_SITE_URL` | Build (canonical, sitemap) | No | Cloudflare Pages |
| `STRICT_CONTENT` | Build guards | No | Cloudflare Pages, production: `true`; previews: `false` |
| `PUBLIC_REVIEW_BUILD` | Build: review copy (§2a) | No | Cloudflare Pages, review copy only: `true`. Never with `STRICT_CONTENT=true` (the build stops) |
| `PUBLIC_TURNSTILE_SITE_KEY` | Build | No | Cloudflare Pages |
| `TURNSTILE_SECRET_KEY` | Function | Yes | Cloudflare Pages |
| `EMAIL_PROVIDER` | Function | No | Cloudflare Pages: `resend` on production, `log` on previews |
| `RESEND_API_KEY` | Function | Yes | Cloudflare Pages (production) |
| `INQUIRY_TO`, `INQUIRY_FROM` | Function | No | Cloudflare Pages |
| Deploy hook URL | Sanity webhook | Yes | Created in Cloudflare Pages, pasted into Sanity (§3a) |
| `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET`, `SANITY_STUDIO_SITE_URL` | Studio build (`studio/`) | No | Sanity deploy environment / `studio/.env` |
| `SANITY_PROJECT_ID` (variable), `SANITY_BACKUP_TOKEN` (secret) | Backup workflow | Token: yes | GitHub repository settings → Secrets and variables → Actions |

An `.env.example` in the repo lists all variables without values.

## 2a. Review copy (before launch)

A copy of the site for the foundation to look at and approve before the real launch. It runs
on Cloudflare's free `*.pages.dev` address with the current content, placeholders included.
With `PUBLIC_REVIEW_BUILD=true`:

- every page carries a banner, in its own language: test version, not the official website,
  do not send money or personal details;
- every page has `noindex, nofollow` and `robots.txt` blocks the whole site, so search engines
  keep it out of results;
- an M-Pesa number that is not verified yet is shown masked (`07•• ••• •••`), with no copy
  button;
- `verify-build` checks all of this, and checks that a normal build has none of it.

Cloudflare Pages settings for the review copy:

| Setting | Value |
| --- | --- |
| Build command | `pnpm build` |
| Output directory | `dist` |
| `NODE_VERSION` | `22` (needs 22.23.4 or newer; if the build stops with `ERR_PNPM_UNSUPPORTED_ENGINE`, set the exact version, e.g. `22.23.5`) |
| `PUBLIC_REVIEW_BUILD` | `true` |
| `PUBLIC_SITE_URL` | the `https://<project>.pages.dev` address |
| `STRICT_CONTENT` | leave unset |
| `EMAIL_PROVIDER` | `log` (form messages are logged, not emailed) |
| `TURNSTILE_SECRET_KEY` | Cloudflare's test secret `1x0000000000000000000000000000000AA` |

At launch, the production environment drops `PUBLIC_REVIEW_BUILD` and sets
`STRICT_CONTENT=true` and the real keys (§2, §3).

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

## 3b. Starting content in a new Sanity project

Once the Sanity project exists (in the foundation's name), load the texts the site shows today
so editors start from them instead of an empty Studio:

```bash
pnpm sanity-seed > seed.ndjson
cd studio && pnpm exec sanity dataset import ../seed.ndjson production --missing
```

- Focus areas, places, partners and the English home page are imported **published**.
  Partners stay hidden on the site until "Written permission" is ticked.
- Everything still waiting on the foundation (stories, timeline, the Kiswahili home page,
  About, Get Involved, Privacy) is imported as a **draft**: an editor checks it, adds photos,
  consent and approver, and presses Publish (doc 09).
- `--missing` never overwrites a document that already exists, so running it twice is safe.
- `tests/sanity-seed.test.ts` checks the import against the Studio schema.

## 3a. Publish → rebuild (Sanity webhook)

1. Cloudflare Pages → the project → Settings → Builds → **Deploy hooks** → add hook
   "Sanity publish", branch `main`. Copy the URL (treat it as a secret).
2. sanity.io/manage → the project → API → **Webhooks** → Create:
   - URL: the deploy hook URL; Dataset: `production`; HTTP method: `POST`
   - Trigger on: Create, Update, Delete
   - Filter: `_type in ["story","homePage","aboutPage","getInvolvedPage","legalPage","timelineEvent","focusArea","location","teamMember","partner","siteNotice"]`
     (a test checks that every type the site reads is in this list)
   - Drafts: **off** (only published changes rebuild the site)
3. Test: publish a small change, watch Cloudflare Pages → Deployments; the site updates in
   about 2 minutes.
4. Nightly rebuild: in GitHub → Settings → Secrets and variables → Actions, add the same
   deploy hook URL as secret `CF_DEPLOY_HOOK_URL`. The "Nightly rebuild" workflow then
   rebuilds the site at 00:07 Tanzania time every day, so site notices start and end on their
   dates even when nobody publishes. Until the secret exists the workflow passes as "skipped".
   Test once with Actions → "Nightly rebuild" → Run workflow.

## 3b. Form rate limit (Cloudflare WAF)

Security → WAF → Rate limiting rules → create one rule:

- If: URI path equals `/api/inquiry` and request method equals `POST`
- Count by: IP; Action: Block
- Threshold: the strictest the plan allows. The docs asked for 5 requests per 10 minutes
  (R-FRM-03). The free plan only allows short windows (10 seconds at the time of writing), so on
  free use 2 requests per 10 seconds and rely on Turnstile for the rest (D-15, approved). A paid plan
  allows the full 10-minute window.

## 3c. Content backup

1. In Sanity → API → Tokens, create a robot token with the **Viewer** role, named
   "GitHub backup".
2. In GitHub → repository Settings → Secrets and variables → Actions: add secret
   `SANITY_BACKUP_TOKEN` (the token) and variable `SANITY_PROJECT_ID`.
3. Actions → "Backup content" → Run workflow. Check that the run has an artifact named
   `sanity-production-<date>.tar.gz` (R-OPS-05).

Restore: `cd studio && pnpm exec sanity dataset import <file>.tar.gz production --replace`
(to a new dataset first if in doubt).

## 4. Runbook

| Situation | Action |
| --- | --- |
| Site down | Check Cloudflare status page; Pages serves the last good deploy, so true downtime is rare |
| Bad content published | Editor unpublishes in Sanity; site rebuilds in about 2 minutes |
| Bad code deploy | Cloudflare Pages → Deployments → "Rollback" to previous deploy; then fix in a PR |
| Build failing after publish | Check Cloudflare Pages build log; usually a validation guard (missing consent/approver) |
| Spam getting through | Raise Turnstile mode, tighten rate limit rule |
| Form emails not arriving | Check the Resend dashboard (domain verified, delivery log) and the Function logs; meanwhile the form shows the WhatsApp fallback |
| Someone reports a fake account or number | Post a warning on official accounts; publish a **Site notice** in Sanity in both languages (doc 09); report the account to the platform |
| Payment details must change | Follow the procedure in doc 05 §1 exactly |
| Story removal request | Unpublish within 48 hours; confirm to the person |
| Staff member leaves | Remove their Sanity/Cloudflare access the same day; rotate shared passwords |

## 5. Backups

- Code: GitHub (plus local clones)
- Content: weekly `sanity dataset export` by `.github/workflows/backup-content.yml`
  (Mondays), stored as a workflow artifact for 90 days. Setup in §3c [DECIDE D-11: longer-term storage]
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
| Yearly (before 30 Nov) | Set a new `Expires` date in `public/.well-known/security.txt`, less than a year ahead. CI fails 30 days before it expires as a reminder. Once the public email is verified (Q26), add it as a `Contact:` line | Technical owner |

## 7. Cost

| Item | Cost |
| --- | --- |
| Cloudflare Pages, Turnstile, Web Analytics; Resend (3,000 emails/month) | Free plans |
| Sanity | Free plan (check limits against usage yearly) |
| GitHub | Existing organization |
| Domain `.or.tz` | Yearly fee [OPEN Q39: get registrar quote] |
| People | Content owner's time (about 2 hours per story); technical owner about 2 hours per month |
