# Documentation: The Umbrella Foundation Tanzania website

Status: **approved, 15 December 2026; kept up to date with the build.** Stack: **Astro +
Sanity on Cloudflare Pages** (questionnaire question 36, option a). The site is built with
sample content; see the [project README](../README.md) for how to run it.

## Read in this order

| # | Document | What it answers | Main reader |
| --- | --- | --- | --- |
| 01 | [Project plan](01-project-plan.md) | What gets done, by whom, when; milestones and what blocks them | Everyone |
| 02 | [Architecture](02-architecture.md) | How the system fits together and why | Developer, technical owner |
| 03 | [Site map and pages](03-site-map-and-pages.md) | Every page, in both languages, and what is on it | Foundation, developer |
| 04 | [Content model](04-content-model.md) | What editors fill in for stories, pages and settings in Sanity | Developer, content owner |
| 05 | [Donations and forms](05-donations-and-forms.md) | How payment details are shown and protected; how the inquiry form works | Foundation lead, developer |
| 06 | [Security and privacy](06-security-and-privacy.md) | Accounts, roles, 2FA, headers, personal data, consent | Technical owner, foundation lead |
| 07 | [Performance, SEO and accessibility](07-performance-seo-accessibility.md) | Budgets and rules that keep the site fast on 3G and findable | Developer |
| 08 | [Deployment and operations](08-deployment-and-operations.md) | Environments, CI/CD, accounts, runbook, backups | Technical owner |
| 09 | [Editor guide](09-editor-guide.md) | How to publish a story without a developer | Content owner |
| 10 | [Testing and acceptance](10-testing-and-acceptance.md) | How we prove each requirement before launch | Everyone |
| 11 | [Decisions and risks](11-decisions-and-risks.md) | Decision log, open questions, risk register | Everyone |

## Reference material (inputs, not maintained)

Kept in [`reference/`](reference/):

- `BRD-and-TSD.md` and `BRD-and-TSD-v2.pdf`: the original requirements (BRD) and technical spec (TSD)
- `research-2026-12.md`: public-source research and the UNDP-inspired model
- `foundation-questionnaire.md`: blank questionnaire
- `foundation-questionnaire-answers.md`: the foundation's answers, round 1
- `answers-review.md`: review of those answers and remaining gaps

Logo files and colours: [`brand/`](brand/README.md). Screenshots of the current build: [`screenshots/`](screenshots/).

Project proposal (PDF, for the foundation): [`proposal/`](proposal/Umbrella-Foundation-Tanzania-Website-Proposal.pdf). Regenerate with `python3 docs/proposal/build_proposal.py <output.pdf>` (needs reportlab and DejaVu fonts).

Where these docs differ from the TSD, the difference is listed in
[11 Decisions and risks](11-decisions-and-risks.md).

## Conventions

- **[OPEN]** marks something waiting on the foundation. Each one is tracked in
  [01 Project plan §5](01-project-plan.md#5-what-is-waiting-on-the-foundation).
- **[DECIDE]** marks a choice still to be made, listed in doc 11.
- Requirement IDs (`R-…`) are defined in doc 10 and referenced from the other docs.
