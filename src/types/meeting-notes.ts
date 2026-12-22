/** One speaker's back-to-back transcript lines, read as a single paragraph. */
export type TranscriptTurn = {
  speaker: string;
  startMs: number;
  text: string;
};

export type ActionItemGroup = {
  /** Null for items that name nobody. */
  owner: string | null;
  items: string[];
};
