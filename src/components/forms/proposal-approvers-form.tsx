"use client";

import { RotateCcw } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import ApproverListField from "@/components/forms/approver-list-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getNoteLengthError } from "@/lib/rich-note";
import type { ProposalApproversFormProps } from "@/types/proposal";

const NOTE_ID = "proposal-approvers-note";

/**
 * Chooses who approves a proposal, in order (US-3.9). Anyone in the business can be added, including
 * people outside the admin's own team. The last approver adds the card, so they must be a department
 * head or admin. Changing the list starts the approvals again from the first person.
 */
export default function ProposalApproversForm({
  initialApproverIds,
  candidates,
  ownTeamIds,
  canGoBackToChain,
  onSubmit,
  onCancel,
}: ProposalApproversFormProps) {
  const [approverIds, setApproverIds] = useState<string[]>(initialApproverIds);
  const [note, setNote] = useState("");
  const [listError, setListError] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const candidatesById = useMemo(
    () => new Map(candidates.map((candidate) => [candidate.id, candidate])),
    [candidates],
  );
  function handleChangeApprovers(nextApproverIds: string[]) {
    setApproverIds(nextApproverIds);
    setListError(null);
  }

  function getListProblem(): string | null {
    if (approverIds.length === 0) {
      return "Add at least one approver.";
    }
    const lastApprover = candidatesById.get(approverIds[approverIds.length - 1]);
    if (lastApprover && lastApprover.role === "member") {
      return `${lastApprover.name} is last, and the last approver adds the card to the board. Pick a department head or admin for the last step.`;
    }
    return null;
  }

  async function submitApprovers(isBackToChain: boolean) {
    const noteLengthError = getNoteLengthError(note);
    const missingNoteError = note.trim() ? null : "Say why you're changing the approvers.";
    const problem = isBackToChain ? null : getListProblem();
    if (problem || missingNoteError || noteLengthError) {
      setListError(problem);
      setNoteError(missingNoteError ?? noteLengthError);
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit({ approverIds, note: note.trim(), isBackToChain });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmitApproversForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitApprovers(false);
  }

  return (
    <form onSubmit={handleSubmitApproversForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        <ApproverListField
          idPrefix="proposal"
          approverIds={approverIds}
          candidates={candidates}
          onChange={handleChangeApprovers}
          error={listError}
          isDisabled={isSubmitting}
          description="Anyone in this business can approve. Changing the approvers clears the approvals so far, and the first person is asked again."
          renderBadges={(approverId, approverIndex) => (
            <>
              {!ownTeamIds.includes(approverId) && <Badge variant="outline">Outside your team</Badge>}
              {approverIndex === approverIds.length - 1 && (
                <span className="text-xs text-muted-foreground">Adds the card</span>
              )}
            </>
          )}
          renderOptionHint={(candidateId) =>
            !ownTeamIds.includes(candidateId) && <span className="text-muted-foreground"> · outside your team</span>
          }
        />

        <Field data-invalid={Boolean(noteError)}>
          <FieldLabel htmlFor={NOTE_ID}>Why are you changing the approvers?</FieldLabel>
          <Textarea
            id={NOTE_ID}
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setNoteError(null);
            }}
            rows={2}
            aria-invalid={Boolean(noteError)}
          />
          <FieldError>{noteError}</FieldError>
        </Field>
      </FieldGroup>

      <div className="flex flex-wrap justify-end gap-2">
        {canGoBackToChain && (
          <Button
            type="button"
            variant="outline"
            className="mr-auto"
            disabled={isSubmitting}
            onClick={() => void submitApprovers(true)}
          >
            <RotateCcw aria-hidden />
            Back to the chain of command
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save approvers"}
        </Button>
      </div>
    </form>
  );
}
