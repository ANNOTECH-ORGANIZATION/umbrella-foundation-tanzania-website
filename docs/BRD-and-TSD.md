# The Umbrella Foundation Tanzania: Website BRD and TSD (v2)

Status: Draft v2, December 2026. Replaces v1. Facts marked **[VERIFY]** could not be
confirmed from public sources and must be confirmed by the foundation before publishing.

---

# Part A. Business Requirements Document

## 1. Facts register

The website will state these publicly, so each needs a source document or the
foundation's written confirmation.

| Fact | Status | Evidence needed |
| --- | --- | --- |
| Founder: Esko Donald | [VERIFY] | Spelling, title, consent to be named |
| Formal registration, about August 2026 | [VERIFY] | Registration certificate, registering body, registration number |
| CSR Initiative of the Year, Tanzania Marketing Awards, November 2026 | [VERIFY] | Award certificate, organiser announcement |
| Focus: low-income families, education access, women, children, youth | [VERIFY] | Foundation's own mission wording |
| Areas: Dar es Salaam, Dodoma | [VERIFY] | List of actual activities per location |
| Donation channel: M-Pesa under "The Umbrella Foundation" | [VERIFY] | Exact number, registered account name, screenshot of the name shown to payers |
| Instagram and TikTok handles, WhatsApp number | [VERIFY] | Handles confirmed by the foundation |

Rule: nothing goes live in the "credibility" section without a document behind it.

## 2. Goals

1. Give sponsors and CSR partners one page that proves the foundation is real: registration, award, leadership, contact.
2. Give supporters a safe, unambiguous way to donate.
3. Keep outreach stories in one place that the team can update without a developer.

Success measures at 90 days after launch (targets are placeholders, agree them with the foundation):

- Donation instruction page is reachable in at most 2 taps from any page.
- At least 1 partner or volunteer inquiry per month through the site.
- At least 1 new story published per month.
- Site loads in under 3 seconds on a mid-range phone on 3G.

## 3. Audiences, ranked by priority

1. **Supporters on mobile** (the "Wana-Umbrella" following). Arrive from Instagram or TikTok links. Need: what this is, is it legitimate, how to give.
2. **CSR and institutional partners.** Usually on desktop. Need: registration proof, award, past activities, who to contact.
3. **Volunteers and referrals.** Need: how to reach a real person.
4. **Beneficiaries.** Do not build a public "request help" form in Phase 1 (see Risks). Provide a contact number instead.

## 4. Scope

**Phase 1 (launch):**

- Home, About, Programs and Stories, Get Involved (donate, volunteer, partner), Contact, Privacy and Consent notice
- Swahili and English
- Donation instructions (no payment gateway)
- Inquiry form (one form with a type selector)

**Phase 2 (after launch, only if Phase 1 traffic justifies it):**

- Online payment gateway
- Annual or impact report page
- Newsletter
- Story filtering and search

**Out of scope:** user accounts, donor dashboards, public beneficiary submissions, custom admin panel, self-hosted video.

## 5. Page requirements

| Page | Must contain | Source of content |
| --- | --- | --- |
| Home | One-sentence mission, 3 focus areas, trust strip (registration and award, with proof links), 3 latest stories, Donate button | Foundation |
| About | Story of the foundation, founder, mission and vision, timeline of milestones, registration details | Foundation + documents |
| Programs and Stories | Stories tagged by focus area and location, with date. Each story: what was done, where, when, who funded it, outcome | Team, per story |
| Get Involved | Donation steps, volunteer interest, partnership inquiry. Partnership section names what a company gets (reporting, recognition) | Foundation |
| Contact | Phone, WhatsApp link, email, Instagram, TikTok, form | Foundation |
| Privacy and Consent | What personal data the site collects, how images of beneficiaries are handled | Foundation + legal check |

## 6. Dignity, consent and content rules

- No photo, video or name of a child or beneficiary family without written consent from a parent or guardian. Keep consent records offline.
- Default to first names or initials, general location (district, not street), and no sensitive details such as health, household income or school grades.
- Every story needs a named approver on the foundation side before publishing.
- Reports of money received or spent must match the foundation's records. Do not publish totals that are not backed by records.

## 7. Operating model

- **Content owner:** one named person at the foundation, with a backup.
- **Update rhythm:** at least one story per month. A stale site with a 2026 award and no 2027 updates harms credibility more than a short site.
- **Technical owner:** one named person responsible for hosting, domain renewal and security updates.
- **Donation page owner:** only the foundation lead can change payment details. Every change is confirmed by phone with a second person.

## 8. Risks

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Name confusion | Several unrelated "Umbrella Foundation" organisations exist online (US, India, Uganda-focused and others) | Always write "The Umbrella Foundation Tanzania", use a Tanzania-specific domain, show registration number and Tanzanian contacts |
| Donation fraud | Someone could copy the site or swap the number | Display the registered payer name, publish the same details on Instagram, tell supporters to confirm the name before sending |
| Unverified claims | An unsupported claim about registration or awards damages partner trust | Facts register in section 1 |
| Beneficiary harm | Public stories can expose children and families | Section 6 rules, no public help-request form |
| Legal compliance | Public fundraising and personal data handling carry obligations in Tanzania | Confirm with the registering body and a lawyer what permits apply to public fundraising, and check obligations under Tanzania's Personal Data Protection Act before collecting form data (Likely applicable; confirm) |
| Key person dependency | Site breaks if one person leaves | Written handover, credentials in a shared password manager |

## 9. Open questions for the foundation

1. What is the registration type and number, and which body issued it?
2. Is there a bank account or mobile-money business account in the foundation's name, or is the M-Pesa number a personal line?
3. Who writes and approves content, and in which language first?
4. Does the foundation own the Instagram and TikTok accounts, or are they in the founder's personal name?
5. What budget exists for domain, hosting and a year of maintenance?
6. Are there existing photos and consent forms?

---

# Part B. Technical Specification Document

## 1. Recommendation

Build a **static site** with a lightweight CMS. For this scope (about 6 page types, one
monthly story, no accounts), a full web application adds cost and failure points without benefit.

| Option | Fit | Note |
| --- | --- | --- |
| **Astro + Sanity (free tier) on Cloudflare Pages** | Best if a developer stays involved | Fast on weak networks, near-zero hosting cost, editors use a web dashboard |
| **WordPress with a lightweight theme** | Best if no developer will remain after launch | Familiar dashboard, but needs regular updates and plugin discipline |
| Next.js, Strapi, Contentful | Not recommended | Over-built for this scope |

Decision needed from the foundation: who maintains the site after launch. That answer picks between rows 1 and 2.

## 2. Architecture (Astro option)

- Astro static build, content from Sanity via API at build time, rebuild triggered by a CMS webhook when an editor publishes.
- Cloudflare Pages for hosting, CDN and HTTPS.
- One serverless function (Cloudflare Pages Function) for the inquiry form.
- No database owned by the site.

## 3. Information architecture and languages

- Routes: `/sw/` (default) and `/en/`, with a language toggle on every page.
- Story content type fields: title, language, date, focus area, district, summary, body, images with alt text, consent-confirmed (required checkbox), approver.
- A story available in one language only shows in that language list, with a banner on the other language page. Never auto-translate beneficiary stories.
- UI labels in a single translation file per language.

## 4. Donations

**Phase 1:** a Get Involved section with step-by-step mobile money instructions, the
registered account name, and a copy-number button. Stored as one CMS field editable only
by the admin role. No payment processing, so no payment keys, webhooks or PCI scope.

**Phase 2:** a local payment aggregator that supports mobile money, with server-side keys
and webhook verification. Pick the provider after confirming the foundation has a
registered business account that the provider will accept.

## 5. Forms

- One inquiry form: name, contact, inquiry type (donor, volunteer, partner, media, other), message, language.
- Spam protection: honeypot field plus Cloudflare Turnstile.
- Delivery: email to a shared foundation inbox, and a WhatsApp click-to-chat link shown next to the form. Do not automate WhatsApp messaging in Phase 1.
- Store nothing on the server. The email is the record. State this in the privacy notice.

## 6. Performance targets

- Mobile first, tested on a mid-range Android phone on throttled 3G.
- Page weight under 500 KB excluding images, images in WebP, lazy-loaded, max 200 KB each.
- No self-hosted video. Link to Instagram or TikTok posts instead of embedding autoplay iframes.
- System fonts or one subsetted web font.

## 7. Security and privacy

- HTTPS only, HSTS, standard security headers via Cloudflare.
- CMS roles: Admin (1 or 2 people), Editor (content team). Two-factor authentication on CMS, hosting, domain registrar and email.
- No analytics cookies, so no cookie banner is needed. Use Plausible or Cloudflare Web Analytics.
- Dependency updates monthly. Lockfile committed.
- Domain registered in the foundation's name, not a developer's personal account.

## 8. SEO and sharing

- Page titles and descriptions per language, `hreflang` between `/sw/` and `/en/`.
- OpenGraph image and text per page so WhatsApp and Instagram link previews look right.
- Sitemap and robots.txt.
- Structured data (Organization) including registration details once verified.
- Goal is that searching "The Umbrella Foundation Tanzania" returns this site first.

## 9. Cost and ownership (estimates, confirm with quotes)

- Domain: yearly fee, Tanzanian domain (`.or.tz` or `.co.tz`) preferred as a trust signal. Registration requirements for `.or.tz` should be checked.
- Hosting, CDN, forms and CMS on free tiers for expected traffic.
- Real recurring costs are the domain and a person's time to publish stories.

## 10. Delivery plan

Durations are a guess for one developer working part time, assuming the foundation
supplies content on time. Content delay is the most common cause of slippage.

| Phase | Work | Estimate |
| --- | --- | --- |
| 0. Discovery | Facts register closed, content owner named, domain secured, photos and consents collected | 1 to 2 weeks |
| 1. Design and build | Layout, components, CMS model, bilingual templates, form, donation page | 2 to 3 weeks |
| 2. Content and QA | Populate pages and 3 to 5 stories, device and 3G testing, accessibility check, privacy notice reviewed | 1 to 2 weeks |
| 3. Launch | DNS, analytics, announce on Instagram and TikTok with the same donation details | 2 to 3 days |
| 4. Handover | Editor training, written runbook, credentials handover | 1 day |

## 11. Acceptance criteria

- Every item in the Part A facts register is verified or removed from the site.
- All pages exist in Swahili and English, with the language toggle working.
- An editor can publish a story without developer help, tested during handover.
- Donation details match the foundation's records and the Instagram bio.
- Mobile load under 3 seconds on throttled 3G for Home and Get Involved.
- Form submission arrives in the shared inbox, and spam test submissions are blocked.
- Domain, hosting and CMS accounts are owned by the foundation with two-factor authentication on.
