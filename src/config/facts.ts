/**
 * Facts for the trust strip and structured data. A fact renders on the site ONLY when
 * `verified` is true and `proofUrl` links to one post or document (R-CON-02).
 */
export interface Fact {
  id: "registration" | "award";
  label: { sw: string; en: string };
  detail: { sw: string; en: string };
  proofUrl: string | null;
  verified: boolean;
}

export const facts: Fact[] = [
  {
    id: "registration",
    label: { sw: "Taasisi Isiyo ya Kiserikali (NGO) iliyosajiliwa", en: "Registered NGO" },
    // [OPEN Q2] registration type, body and number
    detail: { sw: "Usajili Na. —", en: "Reg. No. —" },
    proofUrl: null,
    verified: false,
  },
  {
    id: "award",
    label: { sw: "Mshindi: CSR Initiative of the Year", en: "Winner: CSR Initiative of the Year" },
    detail: { sw: "Tanzania Marketing Awards, 13 Nov 2026", en: "Tanzania Marketing Awards, 13 Nov 2026" },
    proofUrl: null, // [OPEN Q15] organiser post or certificate photo
    verified: false,
  },
];

// No imports here: scripts/readiness.mjs loads this file directly. The trust strip also
// checks that the proof link points at one post (shownLink in src/lib/strict.ts).
export const visibleFacts = () => facts.filter((f) => f.verified && f.proofUrl);
