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
 * A production build (STRICT_CONTENT=true) fails while `verifiedOn` is null.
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

export function formatNumber(n: string): string {
  return n.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");
}
