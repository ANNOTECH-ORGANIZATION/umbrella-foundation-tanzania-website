# 05. Donations and forms

## 1. Donations (Phase 1)

### What the visitor sees (Get Involved → Donate)

1. "Tuma mchango kwa M-Pesa" / "Give by M-Pesa"
2. Steps for M-Pesa on the phone (menu path from the `*150*00#` USSD menu or the M-Pesa
   app) [OPEN: foundation confirms exact steps and whether it is a regular number, Lipa
   Namba or business number]
3. Number: **0723 654 885** with a **Copy** button [OPEN Q22: check against screenshot]
4. "Before you confirm, the name must read: **THE UMBRELLA FOUNDATION**. If you see any
   other name, stop and contact us."
5. "We never ask for donations through any other number, or through private messages."
6. Optional: bank account [OPEN Q22]

No payment processing: no payment keys, no webhooks, no card data, no PCI scope.

### Where the details live and how they change

Payment details live in `src/config/donation.ts`, not in the CMS:

```ts
export const donation = {
  channels: [
    {
      type: "mpesa",
      number: "0723654885",          // [OPEN Q22] verify against screenshot
      registeredName: "THE UMBRELLA FOUNDATION",
      verifiedOn: null,               // set when two people confirm
      verifiedBy: [],                 // [OPEN Q24] lead + second approver
    },
  ],
} as const;
```

**Change procedure (R-DON-03):**

1. Foundation lead asks for the change in writing.
2. Second named person confirms by **phone call** (not by message).
3. Developer opens a PR changing only this file. The PR description names both people
   and the call date.
4. `CODEOWNERS` requires the technical owner's review for this file.
5. After deploy, one of the two people checks the live site and sends a test of TZS 1,000
   to confirm the payer name.
6. Instagram bio and pinned posts are updated the same day to match.

The production build fails if `verifiedOn` is empty (R-DON-02), so unverified details
can never go live.

### Phase 2 (not in this build)

Online payment through a local aggregator that supports mobile money, once the foundation
confirms a registered business account the provider accepts [OPEN Q25]. Server-side keys,
webhook signature checks, reconciliation. Separate design document when approved.

## 2. Inquiry form

### Fields

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| `name` | text | Yes | 2 to 80 characters |
| `contact` | text | Yes | Phone (Tanzanian or international) or email |
| `type` | select: donor, volunteer, partner, media, other | Yes | One of the list |
| `message` | textarea | Yes | 10 to 2,000 characters |
| `language` | hidden | Yes | `sw` or `en`, from the page |
| `website` | hidden honeypot | Must be empty | |
| `cf-turnstile-response` | Turnstile token | Yes | Verified server-side |

No consent checkbox for marketing: the form is only for replying. The privacy notice
explains this.

### Flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant F as /api/inquiry (Pages Function)
  participant T as Turnstile siteverify
  participant E as Email (Resend API)
  B->>F: POST form (works without JavaScript)
  F->>F: Honeypot empty? Fields valid? Rate limit ok?
  F->>T: Verify token + visitor IP
  T-->>F: success / fail
  F->>E: Send email to foundation inbox (Reply-To: visitor email if given)
  F-->>B: Redirect to thank-you message (303) or show errors
```

- **Rate limit:** Cloudflare rate-limiting rule on `POST /api/inquiry` per IP. 5 per 10 minutes needs a paid
  plan; on the free plan the window is short, so the rule is tighter and Turnstile does the rest (doc 08 §3b, D-15).
- **Email:** subject `[Website] <type>: <name>`, body with all fields and the page
  language. Sent through the Resend HTTP API (`RESEND_API_KEY`, `INQUIRY_TO`, `INQUIRY_FROM` set as
  Cloudflare Pages secrets) to the foundation inbox (D-05). Reply-To is the visitor's email when given.
- **Nothing is stored.** No database, no logs of message content. The email is the record (R-FRM-04).
- **If sending fails, the visitor does not lose their message.** The browser keeps a copy in that tab only (sessionStorage) and puts it back on the error page; the copy is deleted once the message is sent or the tab is closed. The server still stores nothing. The privacy page says so.
- **Each field that needs fixing is explained** next to the field, in the page language, and the cursor moves to the first one. The send button is disabled after one tap so a slow connection does not send twice.
- **Failure:** if email sending fails, the visitor sees "Please message us on WhatsApp"
  with the click-to-chat link, and the error (without personal data) is logged.
- **WhatsApp:** a click-to-chat link `https://wa.me/255766698793` sits beside the form
  [OPEN: confirm number]. No automated WhatsApp messages in Phase 1.

### Environment variables

| Name | Where | Secret |
| --- | --- | --- |
| `TURNSTILE_SITE_KEY` | Build (public) | No |
| `TURNSTILE_SECRET_KEY` | Pages Function | **Yes** |
| `INQUIRY_TO` | Pages Function | No (but not shown on site) |
| `INQUIRY_FROM` | Pages Function | No |
