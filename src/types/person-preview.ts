import type { TeamMember } from "@/types/team";

export type PersonNameProps = {
  /** Shown as the name, and used to find the person when there's no id. */
  name: string;
  /** Finds the right person even when two people share a name. */
  personId?: string;
  className?: string;
};

export type PersonPreviewProps = {
  person: TeamMember;
};
