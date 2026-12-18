/**
 * Contact details and official accounts. Changes go through a reviewed pull request:
 * this list is also the "official accounts" fraud warning shown on every page.
 * Items with `verified: false` are placeholders (see docs/01-project-plan.md §5).
 */
export const site = {
  name: "The Umbrella Foundation Tanzania",
  shortName: "The Umbrella Foundation",
  city: "Dar es Salaam",
  country: "TZ",
  founder: {
    // Q6: name and title confirmed by the foundation on 18 Dec 2026 ("Esco", not "Esko").
    // The founder's own accounts are still @esko_donald: that is the account name.
    name: "Esco Donald Mkandawile",
    title: { sw: "Mwanzilishi", en: "Founder" },
    verified: true,
  },
  contact: {
    whatsapp: { display: "0766 698 793", e164: "255766698793", verified: false }, // [OPEN Q26]
    phone: { display: "0766 698 793", e164: "255766698793", verified: false }, // [OPEN Q26]
    helpLine: { display: "", e164: "", verified: false }, // [OPEN Q30]
    email: { address: "", verified: false }, // [OPEN Q26]
  },
  social: [
    {
      platform: "Instagram",
      handle: "@theumbrella_foundation",
      url: "https://www.instagram.com/theumbrella_foundation/",
      owner: "foundation",
    },
    {
      platform: "TikTok",
      handle: "@esko_donald",
      url: "https://www.tiktok.com/@esko_donald",
      owner: "founder",
    },
    {
      platform: "Instagram",
      handle: "@esko_donald",
      url: "https://www.instagram.com/esko_donald/",
      owner: "founder",
    },
  ],
} as const;

export type Lang = "sw" | "en";
