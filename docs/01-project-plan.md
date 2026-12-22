# 01. Project plan

## 1. Goal

Launch Phase 1 of the bilingual (Swahili first, English) website of The Umbrella
Foundation Tanzania: a fast, mobile-first site that proves the foundation is real, gives
one safe way to donate, and lets the team publish stories without a developer.

Phase 1 scope is fixed in [reference/BRD-and-TSD.md](reference/BRD-and-TSD.md) Part A §4.
Anything else is Phase 2 or a change request.

## 2. People and responsibilities

| Role | Who | Responsible for |
| --- | --- | --- |
| Project sponsor | Annotech (repo owner) | Approves plan, scope and launch |
| Developer | Annotech developer (with Claude Code) | Build, CI/CD, setup, handover |
| Foundation lead | Esco Donald Mkandawile (spelling confirmed 18 Dec 2026) | Facts, approvals, payment details |
| Content owner + backup | [OPEN Q33] | Writing and publishing stories |
| Story approver | [OPEN Q34], recommended: founder | Approves each story before publishing |
| Payment details approver (2nd person) | [OPEN Q24] | Confirms every change to payment details by phone |
| Technical owner | [OPEN Q37] | Domain, hosting, security updates after launch |

## 3. Milestones and timeline

Week 1 starts on the day these docs are approved. If approved by **18 Dec 2026**, the
target launch is **the week of 18 Jan 2027**. The Christmas and New Year break is
allowed for: expect slower answers from the foundation in the last week of December.

| Milestone | Week | Done when | Blocked by |
| --- | --- | --- | --- |
| M0. Docs approved | 0 | This folder approved by the sponsor | Sponsor review |
| M1. Foundations | 1 | Repo scaffold, CI green, preview URL live, admin page running | Accounts (§4) |
| M2. Pages and components | 1–2 | All Phase 1 pages render in `/sw/` and `/en/` with placeholder content | M1 |
| M3. CMS and content flow | 2 | Admin publishes a story in `/admin/`, preview site rebuilds automatically | M1 |
| M4. Donations and form | 2 | Donation section from protected config; form delivers to a test inbox; spam blocked | Email inbox [OPEN Q26, Q29] for final test |
| M5. Real content | 2–4 | Real text, timeline, 3 to 5 consented stories, photos, proof documents | Foundation items (§5) |
| M6. QA and acceptance | 4 | All checks in doc 10 pass | M5 |
| M7. Launch | 4–5 | Domain live with HTTPS, announced on TikTok and Instagram | Domain [OPEN Q38], M6 |
| M8. Handover | 5 | Editor trained, runbook delivered, credentials moved to the foundation | Content owner named |

## 4. Work breakdown

### M1. Foundations (developer, about 1 day)

- [x] Scaffold Astro project (TypeScript, strict), Node LTS, pnpm, lockfile committed
- [x] Code quality: ESLint, Prettier, `astro check`
- [x] GitHub Actions: install, lint, type check, tests, build, link check, axe, Lighthouse CI budget; weekly content backup
- [x] Changes to `main` only through pull requests with a passing `site` check: working agreement (D-16, doc 08 §1); enforced rule after a plan upgrade
- [ ] Cloudflare Pages project connected to the repo: `main` deploys production, other branches deploy previews
- [x] Admin page at `/admin/` (login, accounts, editing, publish) replaces Sanity Studio (D-17, doc 12)
- [ ] Cloudflare D1 database, R2 bucket, bindings and `CONTENT_TOKEN` set up; first admin created (doc 12 §2; needs the accounts)
- [x] Environment variables documented in doc 08

### M2. Pages and components (developer, about 1 day)

- [x] Layout: header with language toggle, Donate button on every page, footer with official accounts
- [x] Pages per doc 03: Home, About, Programs and Stories, Story detail, Get Involved, Contact, Privacy and Consent, 404
- [x] UI strings in `src/i18n/sw.ts` and `src/i18n/en.ts`
- [x] Placeholder guard: production build fails if placeholder content remains (doc 10, R-CON-04)

### M3. CMS and content flow (developer, half a day)

- [x] Schemas per doc 04, with validation (consent and approver required)
- [ ] Deploy hook saved as `DEPLOY_HOOK_URL` so Publish rebuilds the site (doc 08 §3a; needs the accounts)
- [ ] Draft preview for editors [DECIDE D-07]

### M4. Donations and form (developer, half a day)

- [x] Donation section reads from protected config file (doc 05), copy-number button
- [x] `/api/inquiry` Pages Function: validation, honeypot, Turnstile, email delivery (tested)
- [ ] Rate-limit rule in Cloudflare (doc 08 §3b; needs the account)
- [x] Privacy notice text states the form stores nothing

### M5. Real content (foundation plus developer, 1 to 2 weeks, runs alongside M2 to M4)

- [ ] Final mission, vision, focus areas, founder bio (have; spelling to confirm)
- [ ] Timeline (have)
- [ ] 3 to 5 stories written, translated, consent confirmed, approved
- [ ] Photos (WebP, 200 KB max each, alt text in both languages)
- [ ] Proof documents for the trust strip: registration certificate, award announcement link

### M6. QA (developer, 2 to 3 days)

- [ ] All checks in doc 10, including real-phone test on throttled 3G
- [ ] Foundation lead reads every page in both languages and signs off

### M7. Launch (both, 2 to 3 days)

- [ ] Domain registered in the foundation's name; DNS on Cloudflare
- [ ] Email routing for the form inbox
- [ ] Payment details checked against the M-Pesa screenshot and the Instagram bio, by two people
- [ ] Founder adds the site link to TikTok and Instagram bios [OPEN Q28]
- [ ] Announcement posts with the same donation details

### M8. Handover (developer, 1 day)

- [ ] Editor training session (record it), using doc 09
- [ ] Owner role on Cloudflare, registrar moved to foundation accounts with 2FA
- [ ] Runbook (doc 08) walked through with the technical owner

## 5. What is waiting on the foundation

Numbers refer to the questionnaire ([reference/foundation-questionnaire-answers.md](reference/foundation-questionnaire-answers.md)).

`pnpm readiness` prints what in the code still waits on these answers (unverified payment
details, facts, contacts, placeholders, and every `[OPEN Qnn]` marker with its file). Each CI
run shows the same report in its summary, so progress can be checked before each meeting.

| Item | Q | Needed by | Blocks |
| --- | --- | --- | --- |
| ~~Founder name spelling (Esco or Esko)~~ Confirmed: Esco Donald Mkandawile, Founder (18 Dec 2026) | 6 | M2 | All pages |
| Registration certificate, number, body | 2 | M5 | "Registered NGO" in trust strip |
| Award proof (post URL or certificate photo) | 15 | M5 | Award in trust strip |
| M-Pesa screenshot showing "THE UMBRELLA FOUNDATION" | 22 | M4 | Donation section |
| Payment details editor and 2nd approver | 24 | M7 | Launch |
| Public email and form inbox | 26, 29 | M4 test | Form |
| Help line for people asking for help | 30 | M5 | Contact page |
| Content owner, backup, story approver, first language | 33–35 | M3 | Handover |
| Photos and written consent, per story | 7, 20 | M5 | Stories |
| Full post URLs (not just instagram.com) | 15, 21 | M5 | Stories, trust strip |
| Statement backing the TZS 108.1M total | 16 | M5 (optional) | Total on Home page |
| Fundraising permit number | 4 | M5 (optional) | Permit claim |
| Partner permissions and logos (CRDB, Safari Avventura) | 17 | M5 (optional) | Partner logos |
| Domain registered in foundation's name | 38 | M7 | Launch |
| Technical owner | 37 | M8 | Handover |

## 6. Ways of working

- One branch and pull request per milestone; `main` is always deployable.
- Every PR gets a preview URL; the foundation reviews previews, not screenshots.
- Weekly 20-minute check-in with the foundation lead until launch: what is done, what we
  need from them.
- Scope changes go into doc 11 as a decision before work starts.

## 7. Definition of done (Phase 1)

All acceptance checks in [10 Testing and acceptance](10-testing-and-acceptance.md) pass,
and the foundation lead has signed off the content in both languages.
