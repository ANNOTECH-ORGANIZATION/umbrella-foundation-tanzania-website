# 09. Editor guide: publishing a story

For the content owner. No developer needed. Takes about 15 minutes once the text and
photos are ready. (This guide will get screenshots after the Studio is built.)

## Before you start: the checklist

Do not open the Studio until all of these are "yes".

- [ ] The activity really happened, and you know the **date**, **place** (district), **what
      was done**, **who funded it** and **the result**.
- [ ] You have **written consent** from each person shown or named (a parent or guardian
      for anyone under 18). The paper or photo of the form is kept by the foundation, **not
      uploaded**.
- [ ] You use **first names** (or initials) unless the person agreed to their full name.
- [ ] No street address, no health details, no household income, no school grades.
- [ ] Any money amount matches the foundation's records.
- [ ] The **approver** has said yes in writing (WhatsApp is fine).
- [ ] Photos: clear, respectful (no one shown in a humiliating way), under 5 MB each before upload.

## Steps

1. Open the Studio at `https://<name>.sanity.studio` and log in (with 2FA).
2. **Stories → Create new.** Choose the language: **Kiswahili** first.
3. Fill in: title, date of the activity, focus area, place, short summary (one or two
   sentences), what was done, who funded it, outcome.
4. Add the main photo. Write the **alt text**: describe the photo for someone who can't see it.
5. Optional: write the longer story in "Body"; add up to 6 more photos; paste the full
   link to the TikTok or Instagram post. Open the post, tap **Share → Copy link** and paste
   it. Studio refuses a link to just instagram.com or a profile, because that proves nothing.
6. Choose how people are named (first name is the default).
7. Tick **"Written consent is on file"**. Fill in **Approved by** and **Approved on**.
8. Open the **Ready to publish?** tab at the top of the story. It lists what is still
   missing (✗) in plain words and shows the fact box as the website will show it. When it
   says "Ready to publish", go back to **Edit**. The same tab tells you whether the other
   language's version exists, is still a draft, or is published, with a button to open it.

   ![The "Ready to publish?" tab for a draft story: missing facts, photo description, consent and approver are marked ✗ with what to do](screenshots/studio-ready-to-publish.png)

9. Press **Publish**. The website updates in about 2 minutes.
10. Check the story on the live site on your phone.

### Adding the English version

1. Open the Swahili story. In the menu next to **Publish**, choose **Create English
   version**. (If it already exists, the button opens it instead.)
2. A new English draft opens, already linked to the Swahili one. The date, place, focus
   area, photos and post link are filled in for you.
3. Write the title, summary, fact box and body in English, yourself or with the
   translator. **Do not use machine translation for stories.**
4. Write the **alt text and captions** for the photos in English.
5. Tick consent and fill in **Approved by** and **Approved on** again: every language
   version is approved on its own.
6. Publish. The language toggle now links the two versions.

The same button works for focus areas, timeline events, the page texts and site notices.
The **SW** / **EN** label at the top of each document shows which language you are editing.

## Editing page texts (home, about, get involved, privacy)

Open **Pages / Kurasa**, pick the page, then **Kiswahili** or **English**. There is exactly one
of each: you edit it, you never create a new one. After publishing, **View on website** (in
the menu next to Publish) opens the live page; stories have the same button.

## Warning visitors: the site notice

Use this when someone pretends to be the foundation (a fake account, a fake M-Pesa number),
or for short news such as an event date.

1. In Studio, open **Site notice / Tangazo** → **Create**.
2. Language: Kiswahili. Type: **Warning** for fraud, **Information** for news.
3. Message, one or two sentences. Example: "Akaunti ya Instagram @… si yetu. Tunapokea
   michango kupitia namba ya M-Pesa iliyo kwenye tovuti hii pekee."
4. "Show from": today. "Show until": leave empty for fraud warnings.
5. Publish, then make the English one the same way.
6. To remove it: open the notice, untick **Show on the website**, publish.

The yellow bar appears on every page in about 2 minutes. A notice with a "Show from" date in
the future, or a "Show until" date, starts or stops by itself: the site is rebuilt every night
just after midnight, so it appears on the morning of its start date and is gone the morning
after its end date.

## Short links for posts and posters

Use these in TikTok and Instagram bios, captions, posters and WhatsApp messages. They are
easy to say and type, and they always open the right page:

| Kiswahili | English | Opens |
| --- | --- | --- |
| umbrellafoundation.or.tz/changia | umbrellafoundation.or.tz/donate | How to donate (M-Pesa steps) |
| umbrellafoundation.or.tz/jitolee | umbrellafoundation.or.tz/volunteer | The form, set to "volunteer" |
| umbrellafoundation.or.tz/hadithi | umbrellafoundation.or.tz/stories | All stories |
| umbrellafoundation.or.tz/kuhusu | umbrellafoundation.or.tz/about | About the foundation |
| umbrellafoundation.or.tz/mawasiliano | umbrellafoundation.or.tz/contact | Contact |

New short links are added by the developer (`public/_redirects`).

## If something goes wrong

| Problem | What to do |
| --- | --- |
| "Publish" is greyed out | A required field is empty or consent isn't ticked. Red markers show which |
| Story doesn't appear after 5 minutes | Message the technical owner; the build log will say why |
| A person asks to remove their story | Open it, press **Unpublish** within 48 hours, tell the person it's done |
| You published a mistake | Fix it and publish again, or unpublish |

## What editors cannot change

- The M-Pesa number and payment instructions (protected; see doc 05)
- Registration and award details in the trust strip
- Phone numbers and official accounts

Ask the technical owner for any of these.
