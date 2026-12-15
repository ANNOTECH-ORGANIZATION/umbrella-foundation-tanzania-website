# 02. Architecture

## 1. Summary

A static site. Pages are built ahead of time from content in Sanity, served from
Cloudflare's network, and rebuilt automatically when an editor publishes. The only
server-side code is one function for the inquiry form. The site owns no database.

Why: about 6 page types, one story a month, no accounts. A static site is the fastest on
weak mobile networks, costs almost nothing to host, and has very little that can break or
be attacked. See TSD Part B §1.

## 2. Diagram

```mermaid
flowchart LR
  subgraph Editors
    ED[Content editor<br/>phone or laptop]
  end
  subgraph Sanity["Sanity (hosted CMS)"]
    ST[Sanity Studio<br/>name.sanity.studio]
    DS[(Content Lake<br/>dataset: production)]
    IMG[Image CDN]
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
  DS -- publish webhook --> CFP
  REPO -- push to main / PR --> CFP
  REPO --> CI
  CFP -- build: GROQ queries --> DS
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
| CMS | Sanity, free plan | Stories, pages, team, timeline, partners | Studio hosted by Sanity; editors need no developer |
| Hosting/CDN | Cloudflare Pages | Static files, HTTPS, previews | Free plan |
| Server code | Cloudflare Pages Function | `/api/inquiry` only | No data stored |
| Spam protection | Honeypot + Cloudflare Turnstile | Form | |
| Email delivery | Resend HTTP API (free tier) from the Pages Function | Form messages to the foundation inbox | D-05. `EMAIL_PROVIDER=log` for local tests |
| Analytics | Cloudflare Web Analytics | Page views, no cookies | No cookie banner needed |
| Images | Sanity image CDN | Resize, WebP/AVIF, lazy loading | 200 KB max per image as served |
| Code hosting and CI | GitHub (`ANNOTECH-ORGANIZATION`), GitHub Actions | | |
| Package manager | pnpm, lockfile committed | | Monthly dependency updates |

## 4. Where each kind of data lives

| Data | Lives in | Who can change it | Why |
| --- | --- | --- | --- |
| Stories, pages, timeline, team, partners | Sanity | Editors | Must be editable without a developer |
| UI labels (buttons, menu) | `src/i18n/{sw,en}.ts` in repo | Developer | Rarely change; reviewed with code |
| **Payment details** | `src/config/donation.ts` in repo | Developer, after two-person confirmation | Highest fraud risk; needs history and review. See doc 05 and D-03 |
| Facts for the trust strip (registration, award) | `src/config/facts.ts` in repo, each with `verified` flag and proof link | Developer | Only verified facts render (R-CON-02) |
| Form submissions | Email in the foundation inbox only | — | Nothing stored on the server (R-FRM-04) |
| Consent records | Offline at the foundation | Foundation | Never uploaded (BRD §6) |

## 5. Request and build flow

1. **Editor publishes** in Studio. Sanity sends a webhook to the Cloudflare Pages deploy hook.
2. **Cloudflare Pages builds**: Astro fetches all published content with GROQ queries,
   generates every page in both languages, and deploys. Typical build: under 2 minutes.
3. **Visitor opens a page**: HTML and CSS come from the nearest Cloudflare location;
   images come from the Sanity CDN, sized for the screen.
4. **Visitor sends the form**: the browser posts to `/api/inquiry`; the function checks
   the honeypot and Turnstile token, validates fields, and emails the foundation inbox.

If Sanity is down, the live site keeps working (it is already built); only publishing
pauses. If the build fails, the last good version stays live.

## 6. Environments

| Environment | URL | Content | Deployed from |
| --- | --- | --- | --- |
| Local | `localhost:4321` | Sanity `development` dataset | Developer machine |
| Preview | `<branch>.<project>.pages.dev` | `development` dataset (or `production` read-only for content review) | Any branch / PR |
| Production | `umbrellafoundation.or.tz` [OPEN Q38]; until then `<project>.pages.dev` | `production` dataset | `main` |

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
│  └─ lib/sanity/            # client, GROQ queries, types
├─ functions/api/inquiry.ts  # Cloudflare Pages Function
├─ studio/                   # Sanity Studio (schemas, structure, roles)
├─ public/                   # _headers, robots.txt, favicon, og default
├─ scripts/                  # placeholder guard, link check
└─ .github/workflows/        # CI
```

## 8. What is deliberately not in the system

User accounts, donor dashboards, online payments (Phase 2), a database, a custom admin
panel, self-hosted video, analytics cookies, public "request help" submissions.
