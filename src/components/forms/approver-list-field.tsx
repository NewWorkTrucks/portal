"use client";

import { ArrowDown, ArrowUp, UserPlus, X } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import UserAvatar from "@/components/user-avatar";
import type { ApproverListFieldProps } from "@/types/kanban-review";

/** An ordered list of approvers: add, move and remove people. */
export default function ApproverListField({
  idPrefix,
  approverIds,
  candidates,
  onChange,
  error,
  isDisabled,
  description,
  lockedRow,
  renderBadges,
  renderOptionHint,
}: ApproverListFieldProps) {
  const candidatesById = useMemo(
    () => new Map(candidates.map((candidate) => [candidate.id, candidate])),
    [candidates],
  );
  const addableCandidates = candidates.filter((candidate) => !approverIds.includes(candidate.id));
  const addApproverId = `${idPrefix}-add-approver`;

  function getCandidateName(candidateId: string): string {
    return candidatesById.get(candidateId)?.name ?? "Someone";
  }

  function handleAddApprover(candidateId: string | null) {
    if (candidateId) {
      onChange([...approverIds, candidateId]);
    }
  }

  function handleRemoveApprover(candidateId: string) {
    onChange(approverIds.filter((approverId) => approverId !== candidateId));
  }

  function handleMoveApprover(approverIndex: number, step: -1 | 1) {
    const movedApproverIds = [...approverIds];
    const targetIndex = approverIndex + step;
    [movedApproverIds[approverIndex], movedApproverIds[targetIndex]] = [
      movedApproverIds[targetIndex],
      movedApproverIds[approverIndex],
    ];
    onChange(movedApproverIds);
  }

  return (
    <>
      <Field data-invalid={Boolean(error)}>
        <FieldLabel>Approvers, in order</FieldLabel>
        {lockedRow}
        {approverIds.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nobody yet. Add the first approver below.</p>
        ) : (
          <ol className="flex flex-col gap-1.5">
            {approverIds.map((approverId, approverIndex) => (
              <li key={approverId} className="flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm">
                <span className="w-4 text-muted-foreground">{approverIndex + 1}.</span>
                <UserAvatar name={getCandidateName(approverId)} className="size-5" />
                <span className="font-medium">{getCandidateName(approverId)}</span>
                {renderBadges?.(approverId, approverIndex)}
                <span className="ml-auto flex items-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${getCandidateName(approverId)} earlier`}
                    disabled={approverIndex === 0 || isDisabled}
                    onClick={() => handleMoveApprover(approverIndex, -1)}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${getCandidateName(approverId)} later`}
                    disabled={approverIndex === approverIds.length - 1 || isDisabled}
                    onClick={() => handleMoveApprover(approverIndex, 1)}
                  >
                    <ArrowDown aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${getCandidateName(approverId)}`}
                    disabled={isDisabled}
                    onClick={() => handleRemoveApprover(approverId)}
                  >
                    <X aria-hidden />
                  </Button>
                </span>
              </li>
            ))}
          </ol>
        )}
        <FieldError>{error}</FieldError>
      </Field>

      <Field>
        <FieldLabel htmlFor={addApproverId}>
          <UserPlus aria-hidden className="size-4" />
          Add an approver
        </FieldLabel>
        <Select value="" onValueChange={handleAddApprover}>
          <SelectTrigger id={addApproverId} className="w-full" disabled={addableCandidates.length === 0 || isDisabled}>
            <SelectValue placeholder={addableCandidates.length === 0 ? "Everyone is already listed" : "Choose a person"} />
          </SelectTrigger>
          <SelectContent>
            {addableCandidates.map((candidate) => (
              <SelectItem key={candidate.id} value={candidate.id}>
                <UserAvatar name={candidate.name} className="size-5" />
                {candidate.name}
                {renderOptionHint?.(candidate.id)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription>{description}</FieldDescription>
      </Field>
    </>
  );
}
