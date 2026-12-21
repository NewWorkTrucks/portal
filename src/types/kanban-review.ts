import type { ReactNode } from "react";
import type { KanbanTask } from "@/types/kanban";

/** One person in a card's approval chain, or in a proposal's, and where they stand. */
export type ApprovalStep = {
  key: string;
  name: string;
  state: "approved" | "current" | "later" | "skipped";
  /** Set when the person has an account to preview. */
  personId?: string;
};

export type ApprovalStepsProps = {
  label: string;
  /** What comes before the first approver: the proposer, or "Submitted". */
  leading: ReactNode;
  steps: ApprovalStep[];
  trailing?: ReactNode;
};

export type KanbanApprovalSectionProps = { task: KanbanTask };
