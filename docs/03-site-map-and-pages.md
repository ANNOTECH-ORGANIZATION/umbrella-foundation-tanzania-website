# 03. Site map and pages

## 1. Routes

Swahili is the default language. Every page exists at the same path in both languages.

| Page | Swahili | English | Source |
| --- | --- | --- | --- |
| Root | `/` → redirect to `/sw/` | | |
| Home | `/sw/` | `/en/` | Admin: `homePage` + latest stories + `facts.ts` |
| About | `/sw/kuhusu/` | `/en/about/` | Admin: `aboutPage`, `timelineEvent`, `teamMember` |
| Programs and Stories | `/sw/hadithi/` | `/en/stories/` | Admin: `story`, `focusArea`, `location` |
| Story | `/sw/hadithi/<slug>/` | `/en/stories/<slug>/` | Admin: `story` |
| Stories from one region | `/sw/hadithi/mahali/<region>/` | `/en/stories/place/<region>/` | Admin: `story` (by `location.region`); a page exists for each region with a published story |
| Story feed (RSS) | `/sw/hadithi/rss.xml` | `/en/stories/rss.xml` | Published stories in that language, newest 30 |
| Get Involved | `/sw/shiriki/` | `/en/get-involved/` | Admin: `getInvolvedPage` + `donation.ts` |
| Contact | `/sw/mawasiliano/` | `/en/contact/` | `site.ts` (phones, email, official accounts) |
| Privacy and Consent | `/sw/faragha/` | `/en/privacy/` | Admin: `legalPage` |
| Not found | `404` | | Static, both languages; links to Home, Stories, Donate and Contact in each |
| Short links | `/changia`, `/jitolee`, `/hadithi`, `/kuhusu`, `/mawasiliano` | `/donate`, `/volunteer`, `/stories`, `/about`, `/contact` | `public/_redirects` (302); a test checks each target is a real page |

Swahili slugs are a draft: [DECIDE D-08] confirm with the foundation.

The language toggle links to the same page in the other language. If a story exists only
in one language, the toggle goes to the other language's story list with a short banner
(shown only when arriving that way, via the `#only-sw` / `#only-en` anchor, no JavaScript):
"Hadithi uliyokuwa ukisoma inapatikana kwa Kiingereza tu…" / "The story you were reading is
only available in Kiswahili…".
Stories are never machine-translated (TSD Part B §3).

## 2. Global elements (every page)

- **Header:** wordmark "The Umbrella Foundation Tanzania" (never just "Umbrella
  Foundation", see risk R1 in doc 11), menu, language toggle `SW | EN`, **Donate** button.
- **Donate button** goes to the donation steps on Get Involved: at most 2 taps from any
  page (R-DON-01).
- **Footer:** official accounts with a warning line: "Hizi ndizo akaunti zetu rasmi pekee.
  Tutakuomba michango kupitia namba moja tu ya M-Pesa iliyo kwenye tovuti hii." / "These are
  our only official accounts. We only ask for donations through the one M-Pesa number on
  this site." Then registration line (once verified), privacy link.
- **Mobile:** single column, sticky bottom bar with Donate and WhatsApp on phones.

## 3. Page contents

### Home

1. Hero: one-sentence mission, photo (consented), Donate and "Our stories" buttons
2. Trust strip: "Registered NGO, Reg. No. …" [OPEN Q2] and "CSR Initiative of the Year,
   Tanzania Marketing Awards 2026" [OPEN Q15 proof], each linking to its proof. Only
   verified facts render (R-CON-02).
3. Three focus areas, foundation's own words:
   - Supporting individuals and families from low-income communities (including small-business capital)
   - Promoting education and learning opportunities
   - Empowering women, children and youth
4. Three latest stories (card: photo, title, district, date, focus area)
5. Where we work: Dar es Salaam, Dodoma, Arusha, Pwani (plus any other region with a story), each with its number of published stories, linking to that region's stories
6. "Wana-Umbrella" call to action: donate, volunteer, partner
7. Impact total (TZS 108.1M) **only if** backed by records [OPEN Q16]; otherwise hidden

### About

1. How it started: from *The Umbrella* video series (2025) to a registered NGO (2026)
2. Founder: photo, name, title, short bio [OPEN Q6, Q7 consent]
3. Mission and vision
4. Timeline (from questionnaire Q14): 2025 start; 28 Apr 2026 Haji's story; 13 Aug 2026
   registration and Msata drive; 3 Oct 2026 TMA shortlist; 3 Nov 2026 Haji starts at UDSM;
   13 Nov 2026 CSR Initiative of the Year; 12 Dec 2026 business training. Beneficiary names
   in the timeline follow the same consent rule as stories.
5. Team and board [OPEN Q8]: hidden until at least one member is confirmed
6. Registration details and documents [OPEN Q2, Q4]
7. Partners (logos only with permission) [OPEN Q17]

### Programs and Stories

- Intro: three focus areas
- Story list, newest first, filter chips by focus area (jump links) and by place (links to
  the region pages, with counts). No search in Phase 1
- Story card: photo, title, district, date, focus area

### Story detail (modelled on a UNDP project page, scaled down)

- Title, date, place (district and region), focus area
- Fact box: **what** was done, **where**, **when**, **who funded it**, **outcome**
- Body text, then a gallery of up to 6 photos with captions (lazy-loaded, each keeps its own shape)
- Link to the original TikTok or Instagram post (no embedded autoplay video)
- "Support stories like this" → Donate
- Shown only if consent is confirmed and an approver is named (enforced by Publish in the admin, doc 04)

### Get Involved

1. **Donate** (doc 05): step-by-step M-Pesa instructions, number with copy button,
   registered name payers must see, warning to check the name before sending
2. **Volunteer:** what volunteers do (walks, distributions, field logistics), where, age
   rule [OPEN Q31], button to the form with type "volunteer"
3. **Partner:** what a company gets (activity report with photos, recognition on site and
   social media, named contact) [OPEN Q32], past partners with permission, button to the
   form with type "partner"

### Contact

- Phone/WhatsApp `0766 698 793` [OPEN: confirm official], email [OPEN Q26]
- Help line for people asking for help [OPEN Q30]. **No help-request form** (BRD §3).
- Official accounts: Instagram `@theumbrella_foundation`; founder TikTok and Instagram `@esko_donald`
- Inquiry form (doc 05) with WhatsApp click-to-chat link beside it

### Privacy and Consent

- What the site collects (form fields only), where it goes (the foundation inbox), how long
  it is kept, who to contact to have it deleted
- No cookies, analytics without cookies
- How the foundation handles photos and stories of beneficiaries (consent, first names,
  district only, right to have a story removed)
- Legal review [OPEN Q41] before launch

## 4. Components

| Component | Used on | Interactive? |
| --- | --- | --- |
| `Header`, `LanguageToggle`, `MobileBar` | All | No (plain links) |
| `TrustStrip` | Home, About | No |
| `FocusAreaCards` | Home, Stories | No |
| `StoryCard`, `StoryFactBox` | Home, Stories, Story | No |
| `PlacesList` | Home | No |
| `Timeline` | About | No |
| `DonateSteps` with `CopyNumber` | Get Involved | Yes: tiny script, works without it |
| `InquiryForm` | Contact, Get Involved | Yes: Turnstile; plain HTML POST works without JS |
| `OfficialAccounts` | Footer, Contact | No |
| `PlaceholderNotice` | Any | Preview builds only |
