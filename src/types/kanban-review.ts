import type { ReactNode } from "react";
import type { KanbanTask } from "@/types/kanban";
import type { TeamMember } from "@/types/team";

/** One person in a card's approval chain, or in a proposal's, and where they stand. */
export type ApprovalStep = {
  key: string;
  name: string;
  state: "approved" | "current" | "later" | "returned" | "skipped";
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

export type ApproverListFieldProps = {
  /** Keeps the input ids unique when two lists are on one page. */
  idPrefix: string;
  approverIds: string[];
  candidates: TeamMember[];
  onChange: (approverIds: string[]) => void;
  error: string | null;
  isDisabled: boolean;
  description: string;
  /** A row above the list that can't be moved or removed, such as the usual reviewer. */
  lockedRow?: ReactNode;
  renderBadges?: (approverId: string, approverIndex: number) => ReactNode;
  renderOptionHint?: (candidateId: string) => ReactNode;
};

export type ReviewApproversFormValues = {
  /** Extra approvers in order; null goes back to the business default. */
  approverIds: string[] | null;
  note: string;
};

export type ReviewApproversFormProps = {
  initialValues: { approverIds: string[]; note: string };
  candidates: TeamMember[];
  /** Always step 1 on a card; left out for the business default. */
  usualReviewerName?: string | null;
  isNoteRequired: boolean;
  canUseDefault: boolean;
  onSubmit: (formValues: ReviewApproversFormValues) => Promise<void>;
  onCancel: () => void;
};

export type ReviewApproversDialogProps = Omit<ReviewApproversFormProps, "onCancel"> & {
  title: string;
  description: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};
