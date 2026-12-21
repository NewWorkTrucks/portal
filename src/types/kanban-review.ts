/** One person in a card's approval chain, or in a proposal's, and where they stand. */
export type ApprovalStep = {
  key: string;
  name: string;
  state: "approved" | "current" | "later" | "skipped";
  /** Set when the person has an account to preview. */
  personId?: string;
};
