# 02. Architecture

## 1. Summary

A static site. Pages are built ahead of time from content that admins publish on the
site's own admin page (`/admin/`, doc 12), served from Cloudflare's network, and rebuilt
automatically when an admin publishes. Server-side code is small: the inquiry form, the admin
page and the read-only content endpoint the build uses. Admin accounts and content live in a
Cloudflare D1 database, photos in R2; visitors' pages never touch them.

Why: about 6 page types, one story a month, no accounts. A static site is the fastest on
weak mobile networks, costs almost nothing to host, and has very little that can break or
be attacked. See TSD Part B §1.

## 2. Diagram

```mermaid
flowchart LR
  subgraph Editors
    ED[Content editor<br/>phone or laptop]
  end
  subgraph Admin["Admin page (Cloudflare)"]
    ST[/admin/<br/>login, edit, publish]
    DS[(D1 database<br/>umbrella-admin)]
    IMG[(R2 photos<br/>served at /media/)]
  end
  subgraph GitHub
    REPO[Repo: code, UI strings,<br/>donation config]
    CI[GitHub Actions<br/>lint, check, build, Lighthouse]
  end
  subgraph Cloudflare
    CFP[Cloudflare Pages<br/>build + static hosting]
    FN[Pages Function<br/>/api/inquiry]
    TS[Turnstile]
    EM[Resend email API<br/>send to foundation inbox]
    WA[Web Analytics<br/>no cookies]
  end
  V[Visitor<br/>mostly TikTok/Instagram on mobile]
  INBOX[Foundation shared inbox]

  ED --> ST --> DS
  ST --> IMG
  ST -- deploy hook on publish --> CFP
  REPO -- push to main / PR --> CFP
  REPO --> CI
  CFP -- build: /api/content with token --> DS
  V --> CFP
  V -- images --> IMG
  V -- form POST --> FN
  FN -- verify token --> TS
  FN --> EM --> INBOX
  V -. beacon .-> WA
```

## 3. Components

| Component | Choice | Purpose | Notes |
| --- | --- | --- | --- |
| Site framework | Astro (current stable, static output) | Build HTML pages | Zero JavaScript by default; small islands only for copy button and form |
| Language | TypeScript (strict) | All code | |
| Content editing | Own admin page at `/admin/` (Pages Functions + D1 + R2, D-17) | Stories, pages, team, timeline, partners, notices | Email and password; editors need no developer (doc 12) |
| Hosting/CDN | Cloudflare Pages | Static files, HTTPS, previews | Free plan |
| Server code | Cloudflare Pages Functions | `/api/inquiry`, `/admin/*`, `/api/content`, `/media/*` | The form stores nothing; the admin stores content and accounts in D1 |
| Spam protection | Honeypot + Cloudflare Turnstile | Form | |
| Email delivery | Resend HTTP API (free tier) from the Pages Function | Form messages to the foundation inbox | D-05. `EMAIL_PROVIDER=log` for local tests |
| Analytics | Cloudflare Web Analytics | Page views, no cookies | No cookie banner needed |
| Images | R2, served at `/media/` | Shrunk to WebP in the admin's browser (1200 px and an 800 px copy), lazy loading | Publish refuses a photo over 600 KB |
| Code hosting and CI | GitHub (`ANNOTECH-ORGANIZATION`), GitHub Actions | | |
| Package manager | pnpm, lockfile committed | | Monthly dependency updates |

## 4. Where each kind of data lives

| Data | Lives in | Who can change it | Why |
| --- | --- | --- | --- |
| Stories, pages, timeline, team, partners | Admin page (D1, photos in R2) | Admins | Must be editable without a developer |
| UI labels (buttons, menu) | `src/i18n/{sw,en}.ts` in repo | Developer | Rarely change; reviewed with code |
| **Payment details** | `src/config/donation.ts` in repo | Developer, after two-person confirmation | Highest fraud risk; needs history and review. See doc 05 and D-03 |
| Facts for the trust strip (registration, award) | `src/config/facts.ts` in repo, each with `verified` flag and proof link | Developer | Only verified facts render (R-CON-02) |
| Form submissions | Email in the foundation inbox only | — | Nothing stored on the server (R-FRM-04) |
| Consent records | Offline at the foundation | Foundation | Never uploaded (BRD §6) |

## 5. Request and build flow

1. **Admin publishes** in `/admin/`. The admin page calls the Cloudflare Pages deploy hook.
2. **Cloudflare Pages builds**: Astro fetches all published content once from
   `/api/content` (with `CONTENT_TOKEN`), generates every page in both languages, and
   deploys. Typical build: under 2 minutes.
3. **Visitor opens a page**: HTML, CSS and photos (`/media/`) come from the nearest
   Cloudflare location; phones get the smaller copy of each photo.
4. **Visitor sends the form**: the browser posts to `/api/inquiry`; the function checks
   the honeypot and Turnstile token, validates fields, and emails the foundation inbox.

If the admin page or its database is down, the live site keeps working (it is already
built); only publishing pauses. If the build fails, the last good version stays live.

## 6. Environments

| Environment | URL | Content | Deployed from |
| --- | --- | --- | --- |
| Local | `localhost:4321` (site), `localhost:8788` (with admin, `pnpm admin:dev`) | Sample content, or a local D1 database | Developer machine |
| Preview | `<branch>.<project>.pages.dev` | Sample content, or the admin of that deployment | Any branch / PR |
| Production | `umbrellafoundation.or.tz` [OPEN Q38]; until then `<project>.pages.dev` | Its admin page (D1 `umbrella-admin`) | `main` |

## 7. Repository layout (planned)

```
/
├─ docs/                     # this documentation
├─ src/
│  ├─ pages/
│  │  ├─ index.astro         # redirects / to /sw/
│  │  ├─ [lang]/             # sw, en: all Phase 1 pages
│  │  └─ 404.astro
│  ├─ components/            # Header, Footer, TrustStrip, StoryCard, DonateSteps, InquiryForm …
│  ├─ layouts/
│  ├─ i18n/                  # sw.ts, en.ts, helpers (typed: a missing key fails the build)
│  ├─ config/                # donation.ts, facts.ts, site.ts
│  └─ lib/                   # content loading (admin or sample), links, rich text
├─ functions/                # Pages Functions: api/inquiry.ts, api/content.ts, admin/, media/
├─ migrations/               # D1 tables for the admin page
├─ public/                   # _headers, robots.txt, favicon, og default
├─ scripts/                  # placeholder guard, link check
└─ .github/workflows/        # CI
```

## 8. What is deliberately not in the system

Visitor accounts, donor dashboards, online payments (Phase 2), any database of visitors'
data, self-hosted video, analytics cookies, public "request help" submissions.
