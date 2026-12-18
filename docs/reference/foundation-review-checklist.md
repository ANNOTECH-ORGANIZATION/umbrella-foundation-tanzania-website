# Review checklist for the foundation / Orodha ya ukaguzi kwa taasisi

For the CEO and team of The Umbrella Foundation Tanzania, to use with the **review copy** of
the website (a test version on a `pages.dev` address, see doc 08 §2a). The site goes live on
its real address only after Part A is approved and everything in Part B has arrived.

Kwa Mkurugenzi na timu ya The Umbrella Foundation Tanzania, kutumia pamoja na **toleo la
majaribio** la tovuti. Tovuti itawekwa hewani rasmi baada tu ya Sehemu A kuidhinishwa na
kila kitu cha Sehemu B kufika.

> The review copy says on every page that it is a test version. Search engines do not list
> it, and the M-Pesa number stays hidden until Part B item 1 is done. Text in a yellow
> "placeholder" box is waiting for something from Part B.
>
> Toleo la majaribio linaonyesha kwenye kila ukurasa kuwa ni la majaribio. Namba ya M-Pesa
> imefichwa hadi kipengele 1 cha Sehemu B kikamilike.

## A. What to look at / Nini cha kuangalia

Open each page on a phone first, then on a computer, in both languages (the **SW / EN**
button at the top). For each page, note anything wrong, missing or unclear.

| # | Page (Kiswahili / English) | Check |
| --- | --- | --- |
| 1 | Mwanzo `/sw/` / Home `/en/` | The mission sentence, the three focus areas, the Donate and Stories buttons |
| 2 | Kuhusu `/sw/kuhusu/` / About `/en/about/` | How the foundation started, the founder's name and title, mission and vision, the timeline |
| 3 | Hadithi `/sw/hadithi/` / Stories `/en/stories/` | Which stories to show first; every fact in each story (date, place, who funded it, outcome) |
| 4 | Shiriki `/sw/shiriki/` / Get involved `/en/get-involved/` | The M-Pesa steps, volunteer and partner text |
| 5 | Mawasiliano `/sw/mawasiliano/` / Contact `/en/contact/` | Phone and WhatsApp numbers; send a test message with the form (on the review copy it is not emailed) |
| 6 | Faragha `/sw/faragha/` / Privacy `/en/privacy/` | To be read by whoever reviews data protection (Part B, item 9) |
| 7 | The Kiswahili wording everywhere | A native speaker goes through `kiswahili-review.md` (or the `.csv` in Excel) and writes corrections in the last column |

Send the notes back in any form (WhatsApp voice notes, a document, screenshots). Each note
becomes a fix on the review copy, and the copy is updated for another look.

## B. What we still need / Tunachohitaji bado

These are the items the production build refuses to publish without (`pnpm readiness` lists
them). The question numbers refer to the foundation questionnaire.

| # | Item | Why | Q |
| --- | --- | --- | --- |
| 1 | **M-Pesa number checked by two different people.** One sends a small amount to `0723 654 885` and confirms the name shown is exactly *THE UMBRELLA FOUNDATION*; a second person confirms by phone. Send both names and the date, plus a screenshot | Donors must never send money to a wrong number. The site will not go live without this | Q22, Q24 |
| 2 | **Founder's name and title** exactly as they should appear (e.g. *Esco Donald Mkandawile, Founder and Executive Director*), a short bio, a photo, and his consent to be named and pictured | Shown on the About page | Q6, Q7 |
| 3 | **NGO registration:** type, registering body, number, date, and a copy of the certificate | Shown as a trust fact; hidden until confirmed | Q2 |
| 4 | **CSR Initiative of the Year award:** the link to the organiser's own post (not just tiktok.com), or a photo of the certificate | Shown as a trust fact; hidden until confirmed | Q15 |
| 5 | **Contacts:** confirm `0766 698 793` is the official phone and WhatsApp line; the official email address; the number people needing help should call | Contact page, footer, WhatsApp button | Q26, Q30 |
| 6 | **Stories:** for each story to publish, written consent (a parent or guardian for anyone under 18), 1 to 7 photos, the link to the original post, and who approved it | No story is shown without consent and approval | Stories |
| 7 | **Volunteers and partners:** where volunteers can help, any minimum age, and what a partner company receives | Get Involved page | Q31, Q32 |
| 8 | **Web address:** is `umbrellafoundation.or.tz` registered, and in the foundation's name? If not, the foundation registers it with a tzNIC-accredited registrar (needs organisation documents, takes a few days) | The real address of the site | Q38 |
| 9 | **Privacy:** who reviews the privacy notice against Tanzania's Personal Data Protection Act | Privacy page | Q41 |
| 10 | **Accounts in the foundation's name:** Cloudflare (hosting and the admin page), and an email sender for the contact form. We set them up together | The foundation owns its site | D-06 |

## C. After approval / Baada ya kuidhinishwa

1. Items from Part B are entered in the admin page or in `src/config/` (payment details).
2. `pnpm readiness` shows **Ready**.
3. The production build (`STRICT_CONTENT=true`) passes and goes live on the real address.
4. Two editors get a one-hour session with the editor guide (doc 09).
