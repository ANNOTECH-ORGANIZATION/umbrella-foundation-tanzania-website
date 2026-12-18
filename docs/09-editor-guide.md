# 09. Editor guide: publishing a story

For the content owner. No developer needed. Takes about 15 minutes once the text and
photos are ready. Everything happens on the admin page, `/admin/` on the website (doc 12).

## Before you start: the checklist

Do not open the admin page until all of these are "yes".

- [ ] The activity really happened, and you know the **date**, **place** (district), **what
      was done**, **who funded it** and **the result**.
- [ ] You have **written consent** from each person shown or named (a parent or guardian
      for anyone under 18). The paper or photo of the form is kept by the foundation, **not
      uploaded**.
- [ ] You use **first names** (or initials) unless the person agreed to their full name.
- [ ] No street address, no health details, no household income, no school grades.
- [ ] Any money amount matches the foundation's records.
- [ ] The **approver** has said yes in writing (WhatsApp is fine).
- [ ] Photos: clear, respectful (no one shown in a humiliating way), under 8 MB each (the page shrinks them for you).

## Steps

1. Open `https://<the website>/admin/` and log in with your email and password.
2. **Stories → + New.** Choose the language: **Kiswahili** first.
3. Fill in: title, date of the activity, focus area, place, summary (one or two sentences),
   what was done, who funded it, outcome.
4. Add the main photo and **describe it**: say what the photo shows for someone who cannot
   see it.
5. Optional: write the longer story in "The story" (an empty line between paragraphs);
   add up to 6 more photos; paste the full link to the TikTok or Instagram post. Open the
   post, tap **Share → Copy link** and paste it. A link to just instagram.com or a profile is
   refused, because that proves nothing.
6. Choose how people are named (first name is the default).
7. Tick **"Written consent is on file"**. Fill in **Approved by** and **Approved on**.
8. Press **Save** as often as you like; saved work is not on the website.
9. The box at the top of the story lists what is still missing, in plain words. When it says
   **Ready to publish ✓**, press **Save and publish**. The website updates in about 2 minutes.
10. Check the story on the live site on your phone.

### Adding the English version

1. Open the Kiswahili story and press **Create the English version**. (If it already
   exists, the page shows **Open the English version →** instead.)
2. A new English story opens, already linked to the Kiswahili one. The date, place, focus
   area, photos and post link are filled in for you.
3. Write the title, summary, fact box and story in English, yourself or with the
   translator. **Do not use machine translation for stories.**
4. Write the **photo descriptions and captions** in English.
5. Tick consent and fill in **Approved by** and **Approved on** again: every language
   version is approved on its own.
6. **Save and publish**. The language toggle now links the two versions.

The same button works for focus areas, timeline events, the page texts and site notices.

## Editing page texts (home, about, get involved, privacy)

On the admin home, pick the page, then **Kiswahili** or **English**. There is exactly one
of each: you edit it, you never create a new one. Press **Save and publish** when done.

## Warning visitors: the site notice

Use this when someone pretends to be the foundation (a fake account, a fake M-Pesa number),
or for short news such as an event date.

1. On the admin home, open **Site notice** → **+ New**.
2. Language: Kiswahili. Type: **Warning** for fraud, **Information** for news.
3. Message, one or two sentences. Example: "Akaunti ya Instagram @… si yetu. Tunapokea
   michango kupitia namba ya M-Pesa iliyo kwenye tovuti hii pekee."
4. "Show from": today. "Show until": leave empty for fraud warnings.
5. **Save and publish**, then press **Create the English version** and do the same.
6. To remove it: open the notice, untick **Show on the website**, **Save and publish**.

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
| "Save and publish" says something is missing | The box at the top lists each missing item; fill it in and press it again |
| You forgot your password | Ask another admin for a new one-time password (**Admins** page) |
| Story doesn't appear after 5 minutes | Message the technical owner; the build log will say why |
| A person asks to remove their story | Open it, press **Take off the website** within 48 hours, tell the person it's done |
| You published a mistake | Fix it and press **Save and publish** again, or **Take off the website** |

## What editors cannot change

- The M-Pesa number and payment instructions (protected; see doc 05)
- Registration and award details in the trust strip
- Phone numbers and official accounts

Ask the technical owner for any of these.
