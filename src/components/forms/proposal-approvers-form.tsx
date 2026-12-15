"use client";

import { ArrowDown, ArrowUp, RotateCcw, UserPlus, X } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import UserAvatar from "@/components/user-avatar";
import { getNoteLengthError } from "@/lib/rich-note";
import type { ProposalApproversFormProps } from "@/types/proposal";

const NOTE_ID = "proposal-approvers-note";
const ADD_APPROVER_ID = "proposal-add-approver";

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
  const addableCandidates = candidates.filter((candidate) => !approverIds.includes(candidate.id));

  function getCandidateName(candidateId: string): string {
    return candidatesById.get(candidateId)?.name ?? "Someone";
  }

  function handleAddApprover(candidateId: string | null) {
    if (!candidateId) {
      return;
    }
    setApproverIds((previousApproverIds) => [...previousApproverIds, candidateId]);
    setListError(null);
  }

  function handleRemoveApprover(candidateId: string) {
    setApproverIds((previousApproverIds) => previousApproverIds.filter((approverId) => approverId !== candidateId));
    setListError(null);
  }

  function handleMoveApprover(approverIndex: number, step: -1 | 1) {
    setApproverIds((previousApproverIds) => {
      const movedApproverIds = [...previousApproverIds];
      const targetIndex = approverIndex + step;
      [movedApproverIds[approverIndex], movedApproverIds[targetIndex]] = [
        movedApproverIds[targetIndex],
        movedApproverIds[approverIndex],
      ];
      return movedApproverIds;
    });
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
        <Field data-invalid={Boolean(listError)}>
          <FieldLabel>Approvers, in order</FieldLabel>
          {approverIds.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody yet. Add the first approver below.</p>
          ) : (
            <ol className="flex flex-col gap-1.5">
              {approverIds.map((approverId, approverIndex) => (
                <li key={approverId} className="flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm">
                  <span className="w-4 text-muted-foreground">{approverIndex + 1}.</span>
                  <UserAvatar name={getCandidateName(approverId)} className="size-5" />
                  <span className="font-medium">{getCandidateName(approverId)}</span>
                  {!ownTeamIds.includes(approverId) && <Badge variant="outline">Outside your team</Badge>}
                  {approverIndex === approverIds.length - 1 && (
                    <span className="text-xs text-muted-foreground">Adds the card</span>
                  )}
                  <span className="ml-auto flex items-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Move ${getCandidateName(approverId)} earlier`}
                      disabled={approverIndex === 0 || isSubmitting}
                      onClick={() => handleMoveApprover(approverIndex, -1)}
                    >
                      <ArrowUp aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Move ${getCandidateName(approverId)} later`}
                      disabled={approverIndex === approverIds.length - 1 || isSubmitting}
                      onClick={() => handleMoveApprover(approverIndex, 1)}
                    >
                      <ArrowDown aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${getCandidateName(approverId)}`}
                      disabled={isSubmitting}
                      onClick={() => handleRemoveApprover(approverId)}
                    >
                      <X aria-hidden />
                    </Button>
                  </span>
                </li>
              ))}
            </ol>
          )}
          <FieldError>{listError}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor={ADD_APPROVER_ID}>
            <UserPlus aria-hidden className="size-4" />
            Add an approver
          </FieldLabel>
          <Select value="" onValueChange={handleAddApprover}>
            <SelectTrigger id={ADD_APPROVER_ID} className="w-full" disabled={addableCandidates.length === 0}>
              <SelectValue placeholder={addableCandidates.length === 0 ? "Everyone is already listed" : "Choose a person"} />
            </SelectTrigger>
            <SelectContent>
              {addableCandidates.map((candidate) => (
                <SelectItem key={candidate.id} value={candidate.id}>
                  <UserAvatar name={candidate.name} className="size-5" />
                  {candidate.name}
                  {!ownTeamIds.includes(candidate.id) && (
                    <span className="text-muted-foreground"> · outside your team</span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            Anyone in this business can approve. Changing the approvers clears the approvals so far, and the first person is asked again.
          </FieldDescription>
        </Field>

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
