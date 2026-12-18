<p align="center">
  <img src="docs/brand/umbrella-foundation-tanzania-logo.svg" alt="The Umbrella Foundation Tanzania" width="320">
</p>

<h3 align="center">The official website of The Umbrella Foundation Tanzania</h3>

<p align="center">
  Kiswahili first, English second · fast on a phone and a 3G connection · every claim backed by proof
</p>

<p align="center">
  <a href="https://github.com/ANNOTECH-ORGANIZATION/umbrella-foundation-tanzania-website/actions/workflows/ci.yml"><img src="https://github.com/ANNOTECH-ORGANIZATION/umbrella-foundation-tanzania-website/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <img src="https://img.shields.io/badge/stage-pre--launch-FBB321" alt="Stage: pre-launch">
  <img src="https://img.shields.io/badge/stack-Astro%20%2B%20Cloudflare-14325C" alt="Stack">
</p>

---

## Why this site exists

The Umbrella Foundation Tanzania started with an audience, not an institution. Its
founder, Esco Donald Mkandawile, built a large following as a storyteller on TikTok and
Instagram. When he asked that following to help people in hard situations (a student who
could not return to university, families who needed a small business to stand on, children
without shoes for school), many ordinary Tanzanians answered, a few shillings at a
time. That community calls itself *Wana-Umbrella*.

A personal following runs on personal trust. An institution needs trust that works
for people who have never met the founder: a registered name, a team, a record of what
was done, where, when and with whose money, and **one** safe way to give. Popular creators
in Tanzania are often impersonated by fake accounts asking for money, so the last point
matters most.

This website is that institution's public record. It is inspired by how
[UNDP](https://www.undp.org/tanzania) documents its work (clear focus areas, one page per
activity, proof behind every figure), scaled honestly to a young, volunteer-led
foundation: a few documented, dated activities instead of big numbers.

> Research behind these choices: [docs/reference/research-2026-12.md](docs/reference/research-2026-12.md)

## What it does

| For | The site gives them |
| --- | --- |
| **A supporter arriving from TikTok** | A Swahili page that loads fast on a cheap phone, says what the foundation does, and shows real stories |
| **A donor** | One M-Pesa channel in the foundation's registered name, step by step, with the exact name to check before confirming, plus a warning about fake accounts |
| **A company or partner** | What a partnership looks like and a contact form that reaches the team |
| **A volunteer** | How to help, and a form or WhatsApp in one tap |
| **The foundation's team** | Its own admin page at `/admin/` (email and password) to publish a story from a phone, without a developer: fixed pages per language, a "Create the English version" button, a checklist on every story, and a site-wide notice for fraud warnings |
| **Anyone following along** | Stories by region, an RSS feed per language, WhatsApp and Facebook share buttons, and a clean printout of each story |

Every story answers the same questions, UNDP-style: **what was done, where, when, who
funded it, and what changed.**

## Screenshots

<p align="center">
  <img src="docs/screenshots/home-desktop.png" alt="Home page on desktop, in Kiswahili" width="720">
</p>
<p align="center">
  <img src="docs/screenshots/home-mobile.png" alt="Home page on a phone" width="230">
  &nbsp;
  <img src="docs/screenshots/story-mobile.png" alt="A story page with its fact box" width="230">
  &nbsp;
  <img src="docs/screenshots/donate-mobile.png" alt="M-Pesa donation steps" width="230">
</p>
<p align="center"><sub>Pre-launch build with sample content. The yellow "placeholder" labels mark everything still waiting on the foundation.</sub></p>

## Ground rules

These are built into the code, not just written down.

1. **Nothing unverified goes live.** Registration, awards and money totals appear only
   with proof (`src/config/facts.ts`). A production build **fails** while any placeholder
   content remains.
2. **No photo or name without written consent** (a parent or guardian for anyone under 18).
   The editor will not publish a story without consent, an approver and a date.
3. **One payment channel, changed by two people.** Payment details live in code
   (`src/config/donation.ts`), not in the editor, so a stolen editor password cannot
   redirect donations. Every change needs two reviewers and a phone check
   ([doc 05](docs/05-donations-and-forms.md)).
4. **Never machine-translate a beneficiary's story.**
5. **Light pages:** under 500 KB per page without images, images ≤ 200 KB, under 3 s on
   throttled 3G.

## Status

| Milestone | State |
| --- | --- |
| Requirements, research, questionnaire | ✅ Done |
| Docs and working plan | ✅ Approved |
| Logo (vector redraw) | ✅ Final |
| Project proposal (PDF) | ✅ Approved v1.2, to be submitted with the preview link |
| Site, editor, contact form, CI | ✅ Built, all checks passing, sample content |
| Phase 1 features (regions, gallery, sharing, notices, feeds, keyboard and tap-target checks) | 🔍 In review as stacked pull requests |
| Real content from the foundation | ⏳ Waiting: stories with consent, photos, founder bio, proof documents |
| Admin page (login, accounts, editing, publish) | 🔍 In review as stacked pull requests |
| Accounts (Cloudflare, Resend, domain) | ⏳ Waiting on the foundation |
| Kiswahili review by a native speaker | ⏳ Waiting |
| Launch | Planned after the proposal is approved |

Full plan and what is waiting on whom: [docs/01-project-plan.md](docs/01-project-plan.md).

## How it works

```mermaid
flowchart LR
  ED[Foundation admin<br/>phone or laptop] -->|logs in, publishes| AD[Admin page /admin/<br/>D1 database, R2 photos]
  AD -->|deploy hook: rebuild| CF[Cloudflare Pages<br/>static Astro site]
  CF -->|reads published content at build| AD
  NB[Nightly rebuild<br/>GitHub Actions] -->|deploy hook| CF
  GH[GitHub repo<br/>code, payment details] -->|CI passes, deploy| CF
  V[Visitor] -->|reads, donates via M-Pesa| CF
  V -->|contact form| FN[Pages Function<br/>/api/inquiry]
  FN -->|Turnstile check| T[Cloudflare Turnstile]
  FN -->|email, nothing stored| IN[Foundation inbox]
```

- **Static pages.** Astro builds plain HTML at deploy time. No server to hack, nothing to
  slow down a 3G visitor, almost no JavaScript.
- **The admin page** (`/admin/`, our own, on Cloudflare) holds stories, page text and
  photos. Admins log in with email and password. If `CONTENT_TOKEN` is not set, the site
  builds from the sample content in `src/content-seed/`, so it works out of the box.
- **One small function** handles the contact form: it refuses posts from other sites and
  oversized bodies, then runs a honeypot, validation and a Turnstile spam check, and sends an
  email through Resend. No database; the email is the record. If sending fails, the visitor's
  text is kept in their own browser tab so they need not type it again.
- **Rebuilt on publish and every night.** Publishing in the admin rebuilds the site in about two
  minutes; a nightly rebuild just after midnight in Tanzania starts and ends dated notices.
- **Weekly content backup** of the admin database as a GitHub Actions artifact (90 days).
- **Two languages** with matching URLs: `/sw/kuhusu/` ↔ `/en/about/`, `/sw/hadithi/` ↔
  `/en/stories/`, linked with `hreflang` for search engines.

More: [docs/02-architecture.md](docs/02-architecture.md).

## Tech stack

| Part | Choice |
| --- | --- |
| Site | [Astro](https://astro.build) 7, static output, TypeScript |
| Content | Our own admin page: Pages Functions, Cloudflare D1 (database) and R2 (photos), free plan |
| Hosting | Cloudflare Pages + Pages Functions (contact form, admin) |
| Spam protection | Cloudflare Turnstile |
| Form email | [Resend](https://resend.com) HTTP API |
| Tests | Vitest, `astro check`, ESLint, post-build checks, Playwright + axe, Lighthouse CI |
| CI | GitHub Actions; Dependabot monthly |
| Fonts | System font stack (no web-font download); logo is an image |

Running cost at launch: the domain only. Everything else fits in free plans
([doc 08](docs/08-deployment-and-operations.md)).

## Project structure

```text
.
├─ src/
│  ├─ pages/            # routes: sw/ (kuhusu, hadithi, shiriki, mawasiliano, faragha) and en/
│  ├─ views/            # one view per page, shared by both languages
│  ├─ components/       # Header, Footer, StoryCard, DonateSteps, InquiryForm, Timeline …
│  ├─ layouts/          # Base layout: SEO, hreflang, Open Graph, JSON-LD
│  ├─ config/           # site.ts (contacts, accounts), donation.ts (protected), facts.ts (proof)
│  ├─ i18n/             # sw.ts, en.ts (typed: a missing key fails the build)
│  ├─ lib/              # content loading (admin or seed), form parsing, feeds, notices, strict-mode guard
│  ├─ content-seed/     # sample content used until the admin is connected
│  └─ styles/           # one global stylesheet, mobile first
├─ functions/          # Cloudflare Pages Functions
│  ├─ api/              # inquiry.ts (contact form), content.ts (published content for the build)
│  ├─ admin/            # the admin page: login, password, admins, editing (doc 12)
│  └─ _lib/             # sessions, passwords, content types and their checks, photos
├─ migrations/          # the admin database tables (D1)
├─ public/              # logos, favicons, _headers (security), _redirects
├─ scripts/             # verify-build, qa (browser checks), readiness (launch report), lhci-summary
├─ tests/               # unit tests
└─ docs/                # plan, system docs, brand, proposal, research (start at docs/README.md)
```

## Getting started

You need Node 22.23.4 or newer and pnpm 10 (check with `node -v`). With an older Node, `pnpm install`
stops with `ERR_PNPM_UNSUPPORTED_ENGINE`: update Node, for example with `nvm install 22`.

```bash
pnpm install
```

```bash
cp .env.example .env
```

```bash
pnpm dev
```

Open http://localhost:4321/ (it redirects to `/sw/`). Without `CONTENT_TOKEN`, the site
uses the sample content.

### Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Local dev server |
| `pnpm build` | Build the static site into `dist/` |
| `pnpm preview` | Serve the built site |
| `pnpm check` | Type-check Astro and TypeScript |
| `pnpm test` | Unit tests (form, donation check, content, feeds, admin) |
| `pnpm verify` | Check the build: both languages, hreflang, sitemap, JSON-LD, feeds, security headers, page and image weight, no placeholders in strict mode |
| `pnpm qa` | Open every built page in Chromium: accessibility (axe, WCAG 2.2), keyboard walk, 44 px tap targets, broken links, language toggle, Donate link, contact form round trip, no-JavaScript fallback |
| `pnpm readiness` | List what still waits on the foundation before launch: payment check, facts, contacts, placeholders, open questions (also in each CI run's summary) |
| `pnpm admin:dev` | Run the site with the admin page locally at `http://localhost:8788/admin/` (doc 12) |
| `pnpm admin:first` | Create the first admin account with a one-time password (doc 12) |
| `pnpm admin:seed` | Load the current texts into the admin's database (doc 12) |
| `pnpm sw-review` | Write the Kiswahili review sheet (`docs/reference/kiswahili-review.md` and `.csv`) for the native-speaker check |
| `pnpm lhci` | Lighthouse on a throttled phone: speed, accessibility and SEO scores, page-weight budget |
| `pnpm lint` / `pnpm format` | ESLint and Prettier: check / fix |

The admin page runs in the local Cloudflare runtime:

```bash
pnpm admin:dev
```

### Settings

| Variable | Where | Purpose |
| --- | --- | --- |
| `PUBLIC_SITE_URL` | build | Canonical URL |
| `CONTENT_TOKEN` | build and Cloudflare secret | Lets the build read published content from the admin; empty means sample content |
| `STRICT_CONTENT` | build | `true` on production: fails on placeholders or unverified payment details |
| `PUBLIC_TURNSTILE_SITE_KEY` | build | Spam check widget (test key in `.env.example`) |
| `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY` | Cloudflare secrets | Form spam check and email |
| `EMAIL_PROVIDER`, `INQUIRY_TO`, `INQUIRY_FROM` | Cloudflare variables | `resend` or `log`; where form emails go |

Secrets never go in the repo. See [.env.example](.env.example).

## Documentation

All docs are in [`docs/`](docs/README.md):

| | |
| --- | --- |
| [01 Project plan](docs/01-project-plan.md) | Milestones, timeline, what is waiting on whom |
| [02 Architecture](docs/02-architecture.md) | How the parts fit and why |
| [03 Site map and pages](docs/03-site-map-and-pages.md) | Every page in both languages |
| [04 Content model](docs/04-content-model.md) | What editors fill in |
| [05 Donations and forms](docs/05-donations-and-forms.md) | Payment safety and the contact form |
| [06 Security and privacy](docs/06-security-and-privacy.md) | Accounts, 2FA, headers, consent, personal data |
| [07 Performance, SEO, accessibility](docs/07-performance-seo-accessibility.md) | Budgets and rules |
| [08 Deployment and operations](docs/08-deployment-and-operations.md) | Setup, runbook, backups, costs |
| [09 Editor guide](docs/09-editor-guide.md) | Publishing a story, step by step |
| [10 Testing and acceptance](docs/10-testing-and-acceptance.md) | Requirement IDs and how each is proved |
| [11 Decisions and risks](docs/11-decisions-and-risks.md) | Decision log and risk register |

Also: [brand and logo files](docs/brand/README.md) ·
[project proposal (PDF)](docs/proposal/Umbrella-Foundation-Tanzania-Website-Proposal.pdf) ·
[original requirements and research](docs/reference/).

## Contributing

- Nobody pushes to `main`. Start each piece of work on its own branch from the latest `main`
  (`<who>/<topic>`, e.g. `claude/editor-preview`), open one pull request for it, and merge
  only when CI passes and the project sponsor agrees ([D-16](docs/11-decisions-and-risks.md)).
  Delete the branch after merging.
- Any change to `src/config/donation.ts` needs both payment reviewers (see
  [CODEOWNERS](.github/CODEOWNERS)) and a phone confirmation with the foundation.
- New UI text goes in **both** `src/i18n/sw.ts` and `src/i18n/en.ts`.
- Decisions that change scope or the docs get an entry in
  [doc 11](docs/11-decisions-and-risks.md).

## Ownership

Built by **Annotech** for **The Umbrella Foundation Tanzania**. The foundation owns its
name, logo, content and photographs. Whether the code repository moves to the foundation
at handover is decision D-06 in [doc 11](docs/11-decisions-and-risks.md). All rights
reserved until then.

<p align="center"><img src="docs/brand/umbrella-foundation-tanzania-mark.svg" alt="" width="40"></p>
