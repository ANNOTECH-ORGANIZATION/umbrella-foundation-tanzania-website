# 12. Admin page (`/admin/`)

The foundation's own admin page, on the website itself at `/admin/`. Admins log in with
email and password. It replaced Sanity Studio (D-17), in three steps:

| Step | What | Status |
| --- | --- | --- |
| 1 | Login, one-time passwords, admin accounts, activity list | Built |
| 2 | Editing content: stories with photos, page texts, timeline, notice, partners, team; Publish | Built |
| 3 | The website reads its content from the admin; Sanity is removed | Built |

## 1. How it works

- Runs as Cloudflare Pages Functions (`functions/admin/`) next to the website. Accounts and
  content live in a Cloudflare **D1** database named `umbrella-admin`; photos in an **R2**
  bucket named `umbrella-media`. Both are in the foundation's own Cloudflare account (free tier).
- Every item has two states: what the admin last **saved**, and what is **published** on the
  website. **Save** keeps work in progress; **Save and publish** checks the item (for a story:
  photo with description, consent, approver, a date that is not in the future, ...) and only
  then puts it on the website. The website rebuilds itself in about 2 minutes.
- Pages are plain HTML forms that work on any phone. Labels are in English and Kiswahili.
- Nobody signs up. An admin adds a colleague and gets a **one-time password** to hand over in
  person or by phone. At the first login the colleague must choose their own password.

## 2. Setting it up (technical owner, once)

1. Cloudflare dashboard → **Storage & Databases → D1** → **Create**: name `umbrella-admin`.
2. Open the database → **Console**. Paste everything in `migrations/0001_admin_accounts.sql`
   and run it, then the same for `migrations/0002_content.sql`. Both are safe to run again.
3. **Storage & Databases → R2** → **Create bucket**: name `umbrella-media` (for photos).
4. **Workers & Pages** → the website project → **Settings → Bindings** → **Add**:
   - **D1 database**: variable name `DB`, database `umbrella-admin`
   - **R2 bucket**: variable name `MEDIA`, bucket `umbrella-media`

   Do this for both Production and Preview.
5. **Settings → Builds → Deploy hooks** → create a hook for branch `main`, copy its address.
   Then **Settings → Variables and Secrets** → add `DEPLOY_HOOK_URL` with that address, type
   **Secret**. Redeploy (Deployments → ⋯ → Retry deployment).
6. Load the texts the website shows today, so admins start from them:
   ```bash
   pnpm admin:seed > seed.sql
   ```
   Paste the content of `seed.sql` into the D1 **Console** and run it. Items still waiting on
   the foundation (stories, timeline, About, ...) arrive saved but not published.
7. On your computer, in the project folder:
   ```bash
   pnpm admin:first you@example.org "Your Name"
   ```
   It prints one line of SQL and a one-time password. Paste the SQL into the D1 **Console**
   and run it. Keep the password for the next step; it is shown only once.
8. Open `https://<your site>/admin/`, log in with your email and the one-time password, and
   choose your own password.
9. Connect the website to the admin, so the build reads what admins publish. Make a long
   random value (at least 32 characters), for example:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
   In **Settings → Variables and Secrets** add `CONTENT_TOKEN` with that value, type
   **Secret**, for Production and Preview. Check that `PUBLIC_SITE_URL` is the site's own
   address (the build reads `PUBLIC_SITE_URL/api/content`; a review copy whose address differs
   sets `CONTENT_API_URL` to its own `https://.../api/content`). Retry the deployment. The
   token is never typed anywhere else; it is not an admin password.
10. Add the other admins on the **Admins** page.

## 3. Everyday use

| Task | Where |
| --- | --- |
| Log in | `/admin/` |
| Change your password | Admin home → **My password** |
| Add a colleague | **Admins** → Add an admin. Give them the one-time password in person or by phone |
| Someone forgot their password | **Admins** → their row → **New one-time password** |
| Someone leaves | **Admins** → their row → tick **Yes** → **Remove**. Their sessions end at once |
| See who did what | **Admins** → Recent activity |
| Write a new story | **Stories** → **+ New**. Fill in the facts, add the main photo and describe it, then the story. **Save** as often as you like |
| Publish a story | Open it. The box at the top lists anything missing (photo description, consent, approver, ...). When it says **Ready to publish ✓**, press **Save and publish** |
| Make the other language version | Open the story → **Create the Kiswahili/English version**, translate the texts, publish |
| Change the Home, About, Get Involved or Privacy text | Admin home → the page → Kiswahili or English → edit → **Save and publish** |
| Warn visitors (e.g. a fake account) | **Site notice** → **+ New** → message → **Save and publish**. Untick "Show on the website" and publish again to remove it |
| Take something off the website | Open it → **Take off the website** |
| Delete something | Take it off the website first, then tick **Yes** → **Delete** |

**Longer texts** (the story, About, Privacy): leave an empty line between paragraphs, start a
line with `## ` for a heading, and put `_underscores_` around words for italics.

**Photos**: JPEG, PNG or WebP, up to 8 MB. The browser shrinks them before uploading (at most
1200 px wide, plus a small copy), so uploads are quick on a phone. Every photo needs a short
description for people who cannot see it.

## 4. How it is protected

| Risk | Protection |
| --- | --- |
| Stolen database copy | Passwords are stored only as PBKDF2-SHA256 hashes (100 000 rounds, random salt). Session tokens are stored only as SHA-256 |
| Password guessing | 5 wrong passwords lock the account for 15 minutes; 20 failures from one network in an hour block that network for the hour |
| Finding out who is an admin | Wrong password and unknown email get the same message and take the same time |
| A handed-over password being reused | One-time passwords must be changed before anything else; a password change logs out the account's other sessions |
| Weak passwords | At least 10 characters, not the email name, not an obvious pattern |
| Another website submitting forms as you (CSRF) | Cookie is `SameSite=Strict`, and every form post must come from this site (`Origin` check) |
| Stolen session cookie | Cookie is `HttpOnly` and `Secure` (`__Host-` prefix); sessions end after 12 hours or on logout |
| Admin pages in search results or cached | `noindex`, `Cache-Control: no-store` |
| Injected scripts | Strict CSP: only the site's own files, no inline scripts; all text is escaped, including anything typed into a form |
| Harmful uploads | Only JPEG, PNG and WebP, checked by their content (not their name), up to 8 MB; stored under random names and served only from `/media/img/...` |
| Unchecked content going live | Publish runs the same checks as the website build (consent, approver, alt text, links to one post, no future dates); "Take off the website" before delete |

Optional extra layer: Cloudflare **Zero Trust → Access** can put an email-code check in front
of `/admin/*`. It is free for up to 50 people and needs no code change.

## 5. Developing and testing locally

```bash
pnpm build
```
```bash
pnpm admin:seed --local
```
```bash
pnpm admin:first you@example.org "Your Name" --local
```
```bash
pnpm admin:dev
```
Then open `http://localhost:8788/admin/`. The local database and photos live in `.wrangler/`
(not committed; delete that folder to start again).

Three browser tests run on every pull request:

- `scripts/admin-e2e.mjs`: login, the one-time password, lockout, adding and removing an
  admin, CSRF, headers and accessibility.
- `scripts/admin-content-e2e.mjs`: the publish checks, uploading a photo (shrunk to WebP),
  publishing, the other-language version, taking off and deleting, typed HTML shown as text,
  CSRF and accessibility.
- `scripts/admin-site-e2e.mjs`: the content endpoint refuses a missing or wrong token; a
  published text appears on the built website, a saved-only text never does; a notice shows
  in its own language only; the built site passes `pnpm verify`.

## 6. How the website gets its content

At build time (on Publish, every night, and on each code change) the site calls
`/api/content` on itself with `CONTENT_TOKEN` and gets the **published** version of every
item; work that is only saved is never sent. Photos are served from `/media/...` on the same
site. A fixed page (Home, About, Get Involved, Privacy) that nobody has published yet keeps
the agreed draft text. If the admin cannot be reached, a production build (`STRICT_CONTENT`)
fails and the live site stays as it was; a preview build warns and uses the sample content.

## 7. Backup

`.github/workflows/backup-content.yml` exports the D1 database every Monday as a GitHub
Actions artifact kept 90 days. It needs the repository variable `CLOUDFLARE_ACCOUNT_ID` and
the secret `CLOUDFLARE_BACKUP_TOKEN` (a Cloudflare API token with only **D1 → Read**). The
export holds password hashes, so only people with access to this private repository can
download it. Photos in R2 are not in the export; keep the originals the foundation took.
