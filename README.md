# The Umbrella Foundation Tanzania: Website

Bilingual (Swahili first, English) website for **The Umbrella Foundation Tanzania**.

**Status:** planning docs ready for review. No code yet; the build starts once the docs
are approved.

**Stack (approved):** Astro (static) + Sanity CMS + Cloudflare Pages, one Pages Function
for the inquiry form, no site-owned database.

## Documentation

Everything is in [`docs/`](docs/README.md). Start with:

- [01 Project plan](docs/01-project-plan.md): milestones, timeline, what is waiting on the foundation
- [02 Architecture](docs/02-architecture.md): how the system fits together
- [11 Decisions and risks](docs/11-decisions-and-risks.md): what was decided and what is still open

Original requirements and the foundation's answers are in [`docs/reference/`](docs/reference/).

## Ground rules

- Nothing unverified goes live: registration, award and money totals need proof.
- No photo or name of a beneficiary without written consent (parent or guardian for children).
- Never machine-translate beneficiary stories.
- Payment details change only through the two-person procedure in [doc 05](docs/05-donations-and-forms.md).
- Budget: < 500 KB per page without images, images ≤ 200 KB, < 3 s on throttled 3G.
