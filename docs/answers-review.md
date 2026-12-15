# Review of the foundation's answers (round 1, December 2026)

Source: `foundation-questionnaire-answers.md`. This note sorts the answers into what the
build can use now, what needs a fix, and what is still missing.

## 1. Facts register, updated

| Fact | Answer | Status |
| --- | --- | --- |
| Official name | The Umbrella Foundation Tanzania | Usable |
| Founder | **Esco** Donald Mkandawile, Founder | Spelling to confirm (see §2.1) |
| Registration | Tanzanian NGO, announced 13 Aug 2026 | Certificate, number and registering body still missing |
| Award | CSR Initiative of the Year, Tanzania Marketing Awards, 13 Nov 2026, Mlimani City | Proof link missing (see §2.2) |
| Focus areas | Low-income individuals and families; education and learning; women, children and youth | Usable (from foundation's Instagram bio) |
| Areas | Dar es Salaam, Dodoma, **plus Arusha and Pwani (Msata)** | Usable; BRD listed only Dar and Dodoma |
| Donation | M-Pesa 0723 654 885, name shown "THE UMBRELLA FOUNDATION", foundation account | Screenshot still missing (see §2.4) |
| Social | Foundation IG `@theumbrella_foundation`; founder TikTok and IG `@esko_donald` | Usable |
| Partners | CRDB Bank (Umbrella Walk, Arusha, Sep 2026); Safari Avventura Arusha (Oct 2026) | Written permission and logos missing |
| Total raised | "Over TZS 108.1 million in 12 months" | Not publishable yet (see §2.5) |

## 2. Answers that need a fix before they go on the site

1. **Founder's name spelling.** The answers say "Esco"; the TikTok and Instagram handles and
   the BRD say "Esko". Which is correct on official documents?
2. **Links are placeholders.** Every post link is just `https://instagram.com` or
   `https://tiktok.com`. We need the full post URLs, above all the award announcement
   (Q15) and the 10 best posts (Q21).
3. **Beneficiary dignity rules (BRD §6).** The answers name beneficiaries in full with
   sensitive details: Haji Athumani (age, homeless, collecting scrap), Mama Saimon,
   Abuubakari, Aziza, Alex, Anderson, Joyce. These stories are already public on social
   media, but the site keeps its own rule: **each story goes up only with the person's
   written consent** (a parent or guardian's if they are under 18), and first names by
   default. Is Abuubakari ("young student") under 18?
4. **M-Pesa number.** Please send the screenshot of the name payers see, and check the
   number against it. On the site the number has to be exactly right, and the
   Instagram bio has to show the same details.
5. **TZS 108.1 million.** BRD §6: totals go on the site only if they match the
   foundation's records. Can the treasurer confirm it from M-Pesa statements? Until then the
   site will list activities without a grand total.
6. **Fundraising permit.** The answer says one exists. We need the permit number, or we
   leave the claim off the site.
7. **Dodoma.** "August 2026 registration rollout outreach" has no date or details.
   Aziza (UDOM, 24 Nov 2026) is the only documented Dodoma activity so far.

## 3. Still missing (MUST)

| # | Item | Can the build start without it? |
| --- | --- | --- |
| 2 | Registration certificate, number, body | Yes. The trust strip shows "Registered NGO" only once proven |
| 7, 20 | Founder photo and consent; 3 to 5 activity photos and consent | Yes, with placeholder images |
| 24 | Who may change payment details, and the second approver | Yes, but needed before launch |
| 26, 29 | Public email and shared inbox for the form | Yes, but the form can't be tested without it |
| 30 | Help line for people asking for help | Yes, but needed before launch |
| 33–35 | Content owner, story approver, first language | Yes; default is Swahili first |
| **36** | **Who maintains the site: (a) Astro + Sanity or (b) WordPress** | **No. This picks the stack** |
| 37 | Technical owner | Yes, but needed before launch |
| 38 | Is `umbrellafoundation.or.tz` registered, and in whose name? | Yes; the build uses a temporary address |

## 4. What changes in the plan

- "Where we work" shows **four places**: Dar es Salaam, Dodoma, Arusha, Pwani.
- "Wana-Umbrella" and "Jeshi la The Umbrella" can be used as the community's names.
- The About page timeline can be built from the dates in Q14.
- Stories are ready to draft from Q18, held back until consent is confirmed for each.
- The mission mentions **small-business capital**, which is a large share of the
  activities (Nelson, Alex, the 12 Dec training). Suggest naming it on the
  Programs page under "low-income individuals and families".
