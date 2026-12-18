# 11. Decisions and risks

## 1. Decision log

| ID | Decision | Status | Reason |
| --- | --- | --- | --- |
| D-01 | Static site: Astro + Cloudflare Pages (content first in Sanity; since D-17 in the own admin page) | **Decided** (sponsor, 15 Dec 2026) | TSD Part B §1; a developer stays involved |
| D-02 | Swahili is the default language, at `/sw/` | **Decided** | TSD; most visitors come from Swahili TikTok |
| D-03 | Payment details live in the repo (`donation.ts`), **not in the admin page**. Changes to the TSD | Proposed | TSD wanted an admin-only CMS field. All admins are equal (D-17), so any admin could change it. Git gives history, review (CODEOWNERS) and a build guard. Cost: a developer is needed to change the number, which is the intended friction |
| D-04 | ~~Use Sanity free plan roles~~ Replaced by D-17: all admins are equal and manage each other | Superseded | Keep the admin list short; review quarterly (doc 08 §6) |
| D-05 | Form email through the Resend HTTP API (free tier) | Decided in build | `send_email` in Pages Functions could not be confirmed; Resend is a plain HTTPS call, easy to test and to swap. Nothing is stored |
| D-06 | GitHub repository stays in `ANNOTECH-ORGANIZATION`; foundation owns domain and Cloudflare (which holds the admin page and its data) | **Open** | Agree whether to transfer the repo at handover |
| D-07 | Draft preview for editors (see a story before publishing) | Open | Useful but adds a read token and a preview route. Suggest Phase 1.1 |
| D-08 | Swahili URL slugs (`kuhusu`, `hadithi`, `shiriki`, `mawasiliano`, `faragha`) | Proposed | Foundation to confirm wording |
| D-09 | Shared password manager for credentials | Open | e.g. Bitwarden Organizations (free tier for 2 users) |
| D-10 | Fonts: system font stack for body text; logo stays an image (text outlined) | Proposed | Logo is final (D-14), so no web font is needed for it |
| D-11 | Long-term storage for content backups | Open | Workflow artifacts last 90 days; consider a private storage bucket |
| D-12 | Impact total (TZS 108.1M) shown only with records behind it | **Decided** | BRD §6 |
| D-13 | Areas shown: Dar es Salaam, Dodoma, Arusha, Pwani (BRD listed two) | **Decided** | Foundation answers Q18, Q19 |
| D-14 | Logo: redrawn vector logo reading "The Umbrella FOUNDATION TANZANIA" (files in `brand/`) is the official logo | **Decided** (sponsor, 15 Dec 2026, final) | Orange full-colour version is primary; white version for dark blue backgrounds |
| D-15 | Form rate limit uses the Cloudflare free-plan WAF rule (short window) plus Turnstile, instead of 5 per 10 minutes | **Approved** 15 Dec 2026 by the project sponsor | The 10-minute window needs a paid plan. Revisit if spam gets through (doc 08 §3b) |
| D-16 | `main` changes only through pull requests with passing CI and the sponsor's go-ahead (working agreement) | **Approved** 15 Dec 2026 by the project sponsor | GitHub's free plan does not enforce branch protection on private repositories. Make it an enforced rule after a plan upgrade or at handover (D-06) |
| D-17 | Replace Sanity Studio with the foundation's own admin page at `/admin/`: email and password login, one-time passwords for new admins, content in Cloudflare D1 and R2 (doc 12) | **Approved** 18 Dec 2026 by the project sponsor | Sanity's management was too hard for non-technical admins. Built in three steps: accounts, content editing, then the site reads from the admin and Sanity is removed |

## 2. Risk register

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R1 | Name confusion with other "Umbrella Foundation"s (Nepal, Uganda, India, US) | High | Medium | Always the full name with "Tanzania"; `.or.tz` domain; registration number shown; JSON-LD `sameAs` | Developer |
| R2 | Donation fraud: fake accounts or copied site with another number | **High** (popular creator) | **High** | Official-accounts list and warning on every page; payer name shown; two-person change procedure; same details in Instagram bio | Foundation lead |
| R3 | Unverified claims (registration, award, totals) hurt partner trust | Medium | High | Facts verified flag; build guard; proof links | Developer + foundation |
| R4 | Beneficiary harm from public stories | Medium | High | Consent and approver required; first names; removal within 48 h | Content owner |
| R5 | Content arrives late (most common cause of slippage) | **High** | Medium | Placeholders; launch with 3 stories; weekly check-in; list in plan §5 | Foundation lead |
| R6 | Holiday period (late Dec to early Jan) slows answers | High | Low | Timeline allows for it | Sponsor |
| R7 | Legal: fundraising permit and data protection obligations | Medium | High | Lawyer review before launch [OPEN Q4, Q41] | Foundation lead |
| R8 | Key person dependency (one editor, one tech owner) | Medium | Medium | Backup editor; runbook; shared password manager | Foundation lead |
| R9 | Accounts created under a developer's personal email | Medium | High | Foundation email from day one; checked at handover (R-OPS-02) | Developer |
| R10 | Site goes stale (2026 award, no 2027 news) | Medium | Medium | One story per month; quarterly review | Content owner |
| R11 | Free-plan limits change (Cloudflare Pages, D1, R2) | Low | Medium | Yearly check; static output makes moving hosts easy | Technical owner |
| R12 | Founder's personal accounts are the main channels | Medium | Medium | Foundation Instagram listed first; plan separate foundation TikTok [OPEN Q27] | Foundation lead |

## 3. Changes from the TSD

| TSD said | This design | Why |
| --- | --- | --- |
| Donation details as one admin-only CMS field | In the repo with two-person procedure (D-03) | Free CMS plan can't restrict one field; fraud risk is higher than assumed |
| Areas: Dar es Salaam, Dodoma | Plus Arusha and Pwani (D-13) | Foundation's activity list |
| Story fields | Added `beneficiaryNaming`, `approvedOn`, `sourcePostUrl`, `translationGroup` | Consent rules, audit, linking languages |
| Form delivery: email | Resend HTTP API from the Pages Function (D-05) | Concrete, free choice |
