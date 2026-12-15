# 04. Content model (Sanity)

## 1. Principles

- **One document per language.** A Swahili story and its English version are two
  documents linked by a shared `translationGroup` key. Either can exist alone.
- **Validation blocks unsafe publishing.** A story cannot be published without consent
  confirmed and a named approver.
- **No payment details in Sanity** (see D-03). Editors cannot change the M-Pesa number.
- Keep fields few. Editors on a phone must be able to finish a story in 15 minutes.

## 2. Document types

### `story`

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `language` | `sw` \| `en` | Yes | |
| `translationGroup` | string | Yes | Same value for both language versions (auto-generated, copyable) |
| `title` | string | Yes | Max 90 characters |
| `slug` | slug | Yes | From title; unique per language |
| `date` | date | Yes | Date of the activity, not of publishing |
| `focusArea` | reference → `focusArea` | Yes | One |
| `location` | reference → `location` | Yes | Region and district |
| `summary` | text | Yes | Max 200 characters; used on cards and link previews |
| `whatWasDone` | text | Yes | Fact box |
| `fundedBy` | string | Yes | e.g. "Wana-Umbrella via M-Pesa", "CRDB Bank and Wana-Umbrella" |
| `outcome` | text | Yes | Fact box; no money totals unless backed by records |
| `body` | portable text | No | Paragraphs, headings, images |
| `mainImage` | image + `alt` (required) + `caption` | Yes | Hotspot enabled |
| `gallery` | array of images + `alt` | No | Max 6 |
| `sourcePostUrl` | url | No | TikTok/Instagram post; must link to one post (`studio/lib/links.ts`): Studio refuses a bare site or profile, the site leaves it out, and a production build stops |
| `beneficiaryNaming` | `firstName` \| `initials` \| `fullNameWithConsent` | Yes | Default `firstName` |
| `consentConfirmed` | boolean | **Yes, must be true** | Label: "Written consent is on file (parent/guardian for anyone under 18)" |
| `consentNote` | string | No | Where the paper form is kept; **never upload the form** |
| `approvedBy` | string | **Yes** | Name of the foundation approver |
| `approvedOn` | date | **Yes** | |

### `focusArea` (3 documents per language)

`language`, `translationGroup`, `title`, `slug`, `description`, `order`.

### `location`

`region` (Dar es Salaam, Dodoma, Arusha, Pwani …), `district` (e.g. Ilala, Ubungo,
Bagamoyo), `slug`. Shared across languages (place names are the same).

### `timelineEvent`

`language`, `translationGroup`, `date`, `datePrecision` (`day` | `month` | `year`),
`title`, `description`, `proofUrl` (optional; same one-post rule as `sourcePostUrl`), `order`.

### `teamMember`

`name`, `role` (sw/en strings), `photo` + `alt`, `bio` (sw/en), `consentToPublish`
(must be true), `order`.

### `partner`

`name`, `logo`, `url`, `permissionConfirmed` (must be true to show), `since`.

### `siteNotice` (optional, one per language)

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `language` | `sw` \| `en` | Yes | Make one notice per language |
| `active` | boolean | Yes | Untick to remove the notice |
| `level` | `warning` \| `info` | Yes | Warning (yellow) for fraud or fake accounts |
| `message` | text | Yes | 10 to 280 characters |
| `from` | date | Yes | First day shown; printed on the notice |
| `until` | date | No | Last day shown; empty means until switched off |
| `linkUrl`, `linkText` | url, string | No | e.g. to the donation steps |

Only the newest active notice per language is shown, on every page under the header. The
site is static: a notice appears or disappears at the next rebuild after its dates (every
publish rebuilds).

### Singleton pages (one per language)

Fixed document IDs (`homePage-sw`, `homePage-en`, …, `legalPage-privacy-sw`), listed in the
Studio under **Pages / Kurasa → page → Kiswahili | English**. Editors cannot create, duplicate
or delete them, so there is never a second home page.

| Type | Fields |
| --- | --- |
| `homePage` | `mission`, `heroImage`, `heroCtaText`, `communityCallout` |
| `aboutPage` | `origin` (portable text), `founderBio`, `founderImage`, `vision` |
| `getInvolvedPage` | `donateIntro`, `volunteerText`, `partnerText`, `partnerBenefits[]` |
| `legalPage` | `title`, `body`, `lastReviewed`, `reviewedBy` |
| `siteSettings` | `seoDefaultTitle`, `seoDefaultDescription`, `ogImage` |

## 3. Code-managed content (not in Sanity)

| File | Content | Why not Sanity |
| --- | --- | --- |
| `src/config/donation.ts` | Payment channel(s), number, registered payer name, verified date, verified by | Fraud protection (doc 05, D-03) |
| `src/config/facts.ts` | Registration (type, body, number, date, proof), award (name, organiser, date, proof), each with `verified: boolean` | Only verified facts render; changes reviewed in PRs |
| `src/config/site.ts` | Phone, WhatsApp, email, official social accounts | Same list as the fraud warning; changes reviewed |
| `src/i18n/*.ts` | UI labels | Rarely change |

## 4. Roles

Sanity's free plan offers fixed roles (Administrator, Editor, Viewer). [DECIDE D-04]:
confirm role options on the plan at setup.

| Person | Sanity role |
| --- | --- |
| Technical owner, developer | Administrator |
| Content owner, backup | Editor |
| Story approver (if not editing) | Viewer |

Approval is recorded in the story fields (`approvedBy`, `approvedOn`). Because these are
filled in by the editor, the process rule is: the approver gives approval in writing
(WhatsApp is fine) before the editor fills them in.

## 5. Queries (GROQ, build time)

- Published stories for a language, newest first, with focus area and location expanded
- Three latest stories for Home
- Story by slug and language, plus the slug of its other-language version (via `translationGroup`)
- Timeline events for a language, ordered by date
- Counts of stories per region for "Where we work"

Drafts are never fetched in production builds.
