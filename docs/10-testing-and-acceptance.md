# 10. Testing and acceptance

Each requirement has an ID, a source and a check. Launch happens when every **Launch**
item passes. Sources: BRD/TSD in [reference/](reference/BRD-and-TSD.md).

## 1. Requirements and checks

### Content and credibility

| ID | Requirement | Source | Check | Gate |
| --- | --- | --- | --- | --- |
| R-CON-01 | Every fact on the site is verified or removed | BRD A§1, TSD B§11 | Walk through `facts.ts` and the facts register with the foundation lead | Launch |
| R-CON-02 | Trust strip shows only verified facts, each with a proof link | BRD A§5 | Unit test: unverified fact does not render | Build |
| R-CON-03 | Name always "The Umbrella Foundation Tanzania" in header, titles and JSON-LD | BRD risk "name confusion" | Automated text check on built pages | Build |
| R-CON-04 | No placeholder content in production | Plan | Build guard fails on `[PLACEHOLDER]`/`TODO` | Build |
| R-CON-05 | Stories need consent and approver | BRD A§6 | Publish checks in the admin + build guard (`scripts/admin-content-e2e.mjs`, `tests/admin-content.test.ts`) | Build |
| R-CON-06 | Story fact box: what, where, when, who funded, outcome | BRD A§5 | Schema required fields | Build |

### Languages

| ID | Requirement | Check | Gate |
| --- | --- | --- | --- |
| R-LNG-01 | All pages exist in `/sw/` and `/en/`; `/` goes to `/sw/` | Crawl built site; compare page lists | Launch |
| R-LNG-02 | Language toggle on every page links to the matching page | `pnpm verify` and `pnpm qa` | Build |
| R-LNG-03 | One-language story shows a banner in the other language list | Test with a Swahili-only story | Launch |
| R-LNG-04 | Foundation lead approves both languages | Native speaker fills in [reference/kiswahili-review.csv](reference/kiswahili-review.csv) (interface texts; a test keeps it in step with the code); page texts reviewed in the admin; sign-off | Launch |

### Donations

| ID | Requirement | Check | Gate |
| --- | --- | --- | --- |
| R-DON-01 | Donation steps within 2 taps of any page | Manual test on phone from every page type | Launch |
| R-DON-02 | Unverified payment details cannot deploy | Build guard test | Build |
| R-DON-03 | Payment details change only through the two-person procedure | CODEOWNERS on `donation.ts`; procedure in runbook | Launch |
| R-DON-04 | Number and name match the M-Pesa screenshot and Instagram bio | Two people compare; TZS 1,000 test payment shows "THE UMBRELLA FOUNDATION" | Launch |
| R-DON-05 | Copy button works; number readable without JavaScript | Manual test | Launch |

### Form

| ID | Requirement | Check | Gate |
| --- | --- | --- | --- |
| R-FRM-01 | Valid submission arrives in the shared inbox | End-to-end test on preview and production | Launch |
| R-FRM-02 | Honeypot-filled and no-Turnstile submissions are rejected | Function unit tests + manual | Launch |
| R-FRM-03 | Repeated submissions from one IP are blocked by the WAF rule (doc 08 §3b) | Manual: submit quickly until blocked | Launch |
| R-FRM-04 | Nothing is stored server-side | Code review: no storage bindings | Launch |
| R-FRM-05 | Works without JavaScript except Turnstile fallback message | `qa` with JavaScript off: the contact pages show the note with WhatsApp and phone links | Build |
| R-FRM-06 | Errors shown in the page language, next to each field; typed text kept after an error | `qa` browser round trip, both languages (mocked reply) | Launch |

### Performance, SEO, accessibility

| ID | Requirement | Check | Gate |
| --- | --- | --- | --- |
| R-PERF-01 | Home and Get Involved load < 3 s on throttled 3G | `pnpm lhci` (LCP < 3 s, 300 ms RTT, 700 kbps) + real phone | Build + Launch |
| R-PERF-02 | Page weight < 500 KB without images; images ≤ 200 KB, WebP | Lighthouse budget | Build |
| R-SEO-01 | Titles, descriptions, hreflang, canonical, OG tags on every page | Automated HTML check | Build |
| R-SEO-02 | Sitemap and robots.txt present | Automated | Build |
| R-SEO-03 | Search for "The Umbrella Foundation Tanzania" finds the site | Check 4 weeks after launch | Post-launch |
| R-A11Y-01 | No critical, serious or moderate axe violations (WCAG 2.2 AA + best practice) | `pnpm qa` (axe on every page) in CI | Build |
| R-A11Y-02 | Usable with TalkBack and keyboard | Keyboard: `qa` on every page (skip link first and working; every focused element has a focus ring and is not hidden under the sticky header or phone bar, Tab and Shift+Tab, phone and desktop). TalkBack: manual on a real phone | Build + Launch |
| R-A11Y-03 | Tap targets at least 44×44 px on phones (links inside sentences exempt) | `qa` on every page, phone layout | Build |
| R-A11Y-04 | Usable in high-contrast mode (forced colours): buttons, chips, notices and payment boxes keep their shape | `qa` with forced colours on Home, Stories, Get Involved and the form error | Build |

### Operations and ownership

| ID | Requirement | Check | Gate |
| --- | --- | --- | --- |
| R-OPS-01 | Editor publishes a story with no developer help | Done live during handover training | Handover |
| R-OPS-02 | Domain, hosting, CMS owned by the foundation with 2FA on | Check account settings together | Handover |
| R-OPS-03 | Security headers present (CSP, HSTS, nosniff, referrer policy) | `pnpm verify` checks `_headers`, that the CSP allows every external script, image and frame on every page, and that each page's `<meta>` CSP lists the hash of every inline script without `'unsafe-inline'`; `pnpm qa` fails on any CSP violation and checks that an injected script is blocked; securityheaders-style check on the live domain | Build + Launch |
| R-OPS-04 | Rollback tested | Roll back a preview deploy once | Launch |
| R-OPS-05 | Content backup job runs | Check first artifact | Handover |

## 2. Test devices

- Mid-range Android phone (e.g. a Samsung Galaxy A-series), Chrome, throttled to 3G
- Low-end Android with Opera Mini or the default browser (basic rendering check)
- iPhone Safari
- Desktop Chrome and Firefox (partners)
- In-app browsers: open the link from TikTok and Instagram (most visitors arrive this way)

## 3. Sign-off

| Gate | Who signs | Date |
| --- | --- | --- |
| Docs approved (M0) | Sponsor | |
| Content correct in Swahili and English | Foundation lead | |
| Launch checks passed | Developer + sponsor | |
| Handover complete | Technical owner | |
