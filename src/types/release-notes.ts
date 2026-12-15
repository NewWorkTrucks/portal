import type { LucideIcon } from "lucide-react";

export type ReleaseNote = {
  Icon: LucideIcon;
  /** Short headline in plain words. */
  title: string;
  /** One or two sentences: what changed and where to find it. */
  description: string;
};

export type ReleaseNotesEntry = {
  /** Matches the portal version in package.json, for example "0.10.0". */
  version: string;
  /** Release day as YYYY-MM-DD. */
  date: string;
  notes: ReleaseNote[];
};

export type ReleaseNotesCardProps = {
  releaseNotesEntry: ReleaseNotesEntry;
  isNewest: boolean;
};
