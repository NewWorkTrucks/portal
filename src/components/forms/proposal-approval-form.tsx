"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import UserAvatar from "@/components/user-avatar";
import { getNoteLengthError } from "@/lib/rich-note";
import type { ProposalApprovalFormProps, ProposalApprovalFormValues } from "@/types/proposal";

/**
 * Approves the current version of a proposal (US-3.9). The final approval also picks who owns the
 * card it becomes.
 */
export default function ProposalApprovalForm({
  isFinalApproval,
  initialValues,
  ownerOptions,
  onSubmit,
  onCancel,
}: ProposalApprovalFormProps) {
  const [formValues, setFormValues] = useState<ProposalApprovalFormValues>(initialValues);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmitApprovalForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const noteLengthError = getNoteLengthError(formValues.note);
    if (noteLengthError) {
      setNoteError(noteLengthError);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ ...formValues, note: formValues.note.trim() });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitApprovalForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        {isFinalApproval && (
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
            <FieldDescription>The card starts in Not Started. You can assign it to yourself or anyone who reports to you.</FieldDescription>
          </Field>
        )}

        <Field data-invalid={Boolean(noteError)}>
          <FieldLabel htmlFor="proposal-approval-note">
            Note <span className="font-normal text-muted-foreground">(optional)</span>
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
          {isSubmitting ? "Saving…" : isFinalApproval ? "Approve and add to board" : "Approve"}
        </Button>
      </div>
    </form>
  );
}
