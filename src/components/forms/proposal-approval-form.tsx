"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import UserAvatar from "@/components/user-avatar";
import { getNoteLengthError } from "@/lib/rich-note";
import type { ProposalApprovalFormProps, ProposalApprovalFormValues } from "@/types/proposal";

/**
 * Approves the current version of a proposal (US-3.9). The final approval also picks who owns the
 * card it becomes. A department head or admin below the top can instead add it now, with a reason.
 */
export default function ProposalApprovalForm({
  isFinalApproval,
  canAddEarly,
  nextApproverName,
  skippedApproverNames,
  initialValues,
  ownerOptions,
  isOwnerAnyone,
  overrideNextApprovers,
  onSubmit,
  onCancel,
}: ProposalApprovalFormProps) {
  const [formValues, setFormValues] = useState<ProposalApprovalFormValues>(initialValues);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdminOverride = overrideNextApprovers !== null;
  const isAddedEarly = canAddEarly && formValues.isAddedEarly;
  const isAddingCard = isFinalApproval || isAddedEarly;
  const skippedNames = skippedApproverNames.join(" and ");
  const chosenNextIndex = overrideNextApprovers?.findIndex((teamMember) => teamMember.id === formValues.nextApproverId) ?? -1;
  // Every manager between this step and the chosen one is skipped.
  const overrideSkippedNames = overrideNextApprovers?.slice(0, Math.max(chosenNextIndex, 0)).map((teamMember) => teamMember.name) ?? [];

  function handleChangeIsAddedEarly(nextIsAddedEarly: boolean) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, isAddedEarly: nextIsAddedEarly }));
    setNoteError(null);
  }

  async function handleSubmitApprovalForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const noteLengthError = getNoteLengthError(formValues.note);
    const missingReasonError =
      (isAddedEarly && !formValues.note.trim()) || (isAdminOverride && !formValues.note.trim())
        ? isAdminOverride
          ? "Say why you're approving for them."
          : "Say why it can't wait."
        : null;
    if (missingReasonError || noteLengthError) {
      setNoteError(missingReasonError ?? noteLengthError);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ ...formValues, isAddedEarly, isAdminOverride, note: formValues.note.trim() });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitApprovalForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        {canAddEarly && (
          <FieldSet className="min-w-0 gap-2">
            <FieldLegend variant="label">What happens next?</FieldLegend>
            {[
              {
                isEarlyOption: false,
                title: `Send to ${nextApproverName}`,
                description: `${nextApproverName} approves next.`,
              },
              {
                isEarlyOption: true,
                title: "Add to the board now",
                description: `Skips ${skippedNames}. They're told, with your reason.`,
              },
            ].map((choice) => (
              <label
                key={choice.title}
                className="flex cursor-pointer items-start gap-2 rounded-md border p-2.5 text-sm has-checked:border-primary has-checked:bg-muted/50 has-focus-visible:outline-2 has-focus-visible:outline-ring"
              >
                <input
                  type="radio"
                  name="proposal-approval-choice"
                  className="mt-0.5 accent-primary"
                  checked={isAddedEarly === choice.isEarlyOption}
                  onChange={() => handleChangeIsAddedEarly(choice.isEarlyOption)}
                />
                <span className="flex flex-col">
                  <span className="font-medium">{choice.title}</span>
                  <span className="text-muted-foreground">{choice.description}</span>
                </span>
              </label>
            ))}
          </FieldSet>
        )}
        {overrideNextApprovers !== null && overrideNextApprovers.length > 0 && (
          <Field>
            <FieldLabel htmlFor="proposal-next-approver">Send it to</FieldLabel>
            <Select
              value={formValues.nextApproverId}
              onValueChange={(nextApproverId) =>
                nextApproverId && setFormValues((previousFormValues) => ({ ...previousFormValues, nextApproverId }))
              }
            >
              <SelectTrigger id="proposal-next-approver" className="w-full">
                <SelectValue>
                  {(nextApproverId: string) =>
                    overrideNextApprovers.find((teamMember) => teamMember.id === nextApproverId)?.name ?? ""
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {overrideNextApprovers.map((teamMember) => (
                  <SelectItem key={teamMember.id} value={teamMember.id}>
                    <UserAvatar name={teamMember.name} className="size-5" />
                    {teamMember.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription>
              {overrideSkippedNames.length > 0
                ? `Skips ${overrideSkippedNames.join(" and ")}. Their step is closed in the history.`
                : "Nobody is skipped."}
            </FieldDescription>
          </Field>
        )}
        {isAddingCard && (
          <Field>
            <FieldLabel htmlFor="proposal-card-owner">Card owner</FieldLabel>
            <Select
              value={formValues.ownerId}
              onValueChange={(ownerId) =>
                ownerId && setFormValues((previousFormValues) => ({ ...previousFormValues, ownerId }))
              }
            >
              <SelectTrigger id="proposal-card-owner" className="w-full">
                <SelectValue>
                  {(ownerId: string) => ownerOptions.find((teamMember) => teamMember.id === ownerId)?.name ?? ""}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {ownerOptions.map((teamMember) => (
                  <SelectItem key={teamMember.id} value={teamMember.id}>
                    <UserAvatar name={teamMember.name} className="size-5" />
                    {teamMember.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription>
              {isOwnerAnyone
                ? "The card starts in Not Started. You can give it to anyone in this business."
                : "The card starts in Not Started. You can assign it to yourself or anyone who reports to you."}
            </FieldDescription>
          </Field>
        )}

        <Field data-invalid={Boolean(noteError)}>
          <FieldLabel htmlFor="proposal-approval-note">
            {isAddedEarly ? (
              "Why add it now?"
            ) : isAdminOverride ? (
              "Why are you approving for them?"
            ) : (
              <>
                Note <span className="font-normal text-muted-foreground">(optional)</span>
              </>
            )}
          </FieldLabel>
          <Textarea
            id="proposal-approval-note"
            value={formValues.note}
            onChange={(event) => {
              setFormValues((previousFormValues) => ({ ...previousFormValues, note: event.target.value }));
              setNoteError(null);
            }}
            rows={2}
            aria-invalid={Boolean(noteError)}
          />
          <FieldError>{noteError}</FieldError>
        </Field>
      </FieldGroup>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving…"
            : isAddedEarly
              ? "Add to board"
              : isFinalApproval
                ? "Approve and add to board"
                : isAdminOverride
                  ? "Approve and choose next step"
                  : "Approve"}
        </Button>
      </div>
    </form>
  );
}
