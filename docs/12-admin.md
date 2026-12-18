# 12. Admin page (`/admin/`)

The foundation's own admin page, on the website itself at `/admin/`. Admins log in with
email and password. It replaces Sanity Studio, step by step:

| Step | What | Status |
| --- | --- | --- |
| 1 | Login, one-time passwords, admin accounts, activity list | This document |
| 2 | Editing content: stories with photos, page texts, timeline, notice, partners, team; Publish | Next |
| 3 | The website reads its content from the admin; Sanity is removed | After step 2 |

## 1. How it works

- Runs as Cloudflare Pages Functions (`functions/admin/`) next to the website. Accounts live
  in a Cloudflare **D1** database named `umbrella-admin` in the foundation's own Cloudflare
  account (free tier).
- Pages are plain HTML forms that work on any phone. Labels are in English and Kiswahili.
- Nobody signs up. An admin adds a colleague and gets a **one-time password** to hand over in
  person or by phone. At the first login the colleague must choose their own password.

## 2. Setting it up (technical owner, once)

1. Cloudflare dashboard → **Storage & Databases → D1** → **Create**: name `umbrella-admin`.
2. Open the database → **Console**. Paste everything in `migrations/0001_admin_accounts.sql`
   and run it. It is safe to run again.
3. **Workers & Pages** → the website project → **Settings → Bindings** → **Add** →
   **D1 database**: variable name `DB`, database `umbrella-admin`. Do this for both
   Production and Preview, then redeploy (Deployments → ⋯ → Retry deployment).
4. On your computer, in the project folder:
   ```bash
   pnpm admin:first you@example.org "Your Name"
   ```
   It prints one line of SQL and a one-time password. Paste the SQL into the D1 **Console**
   and run it. Keep the password for the next step; it is shown only once.
5. Open `https://<your site>/admin/`, log in with your email and the one-time password, and
   choose your own password.
6. Add the other admins on the **Admins** page.

## 3. Everyday use

| Task | Where |
| --- | --- |
| Log in | `/admin/` |
| Change your password | Admin home → **My password** |
| Add a colleague | **Admins** → Add an admin. Give them the one-time password in person or by phone |
| Someone forgot their password | **Admins** → their row → **New one-time password** |
| Someone leaves | **Admins** → their row → tick **Yes** → **Remove**. Their sessions end at once |
| See who did what | **Admins** → Recent activity |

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
| Injected scripts | Strict CSP: only the site's own files, no inline scripts; all text is escaped |

Optional extra layer: Cloudflare **Zero Trust → Access** can put an email-code check in front
of `/admin/*`. It is free for up to 50 people and needs no code change.

## 5. Developing and testing locally

```bash
pnpm build
```
```bash
pnpm admin:first you@example.org "Your Name" --local
```
```bash
pnpm admin:dev
```
Then open `http://localhost:8788/admin/`. The local database lives in `.wrangler/` (not
committed). `scripts/admin-e2e.mjs` drives a real browser through login, the one-time password,
lockout, adding and removing an admin, CSRF, headers and accessibility. CI runs it on every
pull request.
