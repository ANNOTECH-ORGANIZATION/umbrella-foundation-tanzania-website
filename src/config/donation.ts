/**
 * PAYMENT DETAILS: highest-risk file in the project.
 *
 * Change procedure (docs/05-donations-and-forms.md §1):
 *  1. Foundation lead asks for the change in writing.
 *  2. A second named person confirms by PHONE CALL.
 *  3. A pull request changes only this file and names both people and the call date.
 *  4. The technical owner reviews it (CODEOWNERS).
 *  5. After deploy, a TZS 1,000 test payment confirms the payer name.
 *
 * A production build (STRICT_CONTENT=true) fails until `isVerified` is true: a valid date,
 * two different named people, and a 10-digit Tanzanian mobile number (R-DON-02).
 */
export interface DonationChannel {
  type: "mpesa";
  /** Digits only, no spaces. */
  number: string;
  /** Exactly what M-Pesa shows the payer before they confirm. */
  registeredName: string;
  /** ISO date of the two-person confirmation, or null if not yet confirmed. */
  verifiedOn: string | null;
  /** Names of the two people who confirmed. */
  verifiedBy: string[];
}

export const donation: { channels: DonationChannel[] } = {
  channels: [
    {
      type: "mpesa",
      number: "0723654885", // [OPEN Q22] check against the M-Pesa screenshot
      registeredName: "THE UMBRELLA FOUNDATION",
      verifiedOn: null, // [OPEN Q24]
      verifiedBy: [],
    },
  ],
};

/** Why a channel is not yet verified; an empty list means it is verified. */
export function verificationProblems(ch: DonationChannel): string[] {
  const problems: string[] = [];
  if (!ch.verifiedOn || !/^\d{4}-\d{2}-\d{2}$/.test(ch.verifiedOn) || Number.isNaN(Date.parse(ch.verifiedOn)))
    problems.push("verifiedOn is not a date (YYYY-MM-DD)");
  const people = new Set(ch.verifiedBy.map((n) => n.trim().toLowerCase()).filter(Boolean));
  if (people.size < 2) problems.push("verifiedBy needs two different people");
  if (!/^0[67]\d{8}$/.test(ch.number)) problems.push("number is not a 10-digit mobile number");
  if (!ch.registeredName.trim()) problems.push("registeredName is empty");
  return problems;
}

export const isVerified = (ch: DonationChannel) => verificationProblems(ch).length === 0;

export function formatNumber(n: string): string {
  return n.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");
}
