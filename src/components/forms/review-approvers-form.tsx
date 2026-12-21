"use client";

import { Lock, RotateCcw } from "lucide-react";
import { type FormEvent, useState } from "react";
import ApproverListField from "@/components/forms/approver-list-field";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getNoteLengthError } from "@/lib/rich-note";
import { showRequestErrorToast } from "@/lib/toast";
import type { ReviewApproversFormProps } from "@/types/kanban-review";

const NOTE_ID = "review-approvers-note";

/** Chooses the extra approvers after the usual reviewer, for one card or a business's default. */
export default function ReviewApproversForm({
  initialValues,
  candidates,
  usualReviewerName,
  isNoteRequired,
  canUseDefault,
  onSubmit,
  onCancel,
}: ReviewApproversFormProps) {
  const [approverIds, setApproverIds] = useState<string[]>(initialValues.approverIds);
  const [note, setNote] = useState(initialValues.note);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitApprovers(submittedApproverIds: string[] | null) {
    const missingNoteError = isNoteRequired && !note.trim() ? "Say why you're changing the approvers." : null;
    const problem = missingNoteError ?? getNoteLengthError(note);
    if (problem) {
      setNoteError(problem);
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit({ approverIds: submittedApproverIds, note: note.trim() });
    } catch (saveError) {
      showRequestErrorToast(saveError, "change who approves cards");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmitApproversForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitApprovers(approverIds);
  }

  return (
    <form onSubmit={handleSubmitApproversForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        <ApproverListField
          idPrefix="review"
          approverIds={approverIds}
          candidates={candidates}
          onChange={setApproverIds}
          error={null}
          isDisabled={isSubmitting}
          description="They approve in this order, after the usual reviewer. An empty list means one-step review."
          lockedRow={
            usualReviewerName ? (
              <p className="flex items-center gap-2 rounded-md border border-dashed px-2.5 py-1.5 text-sm">
                <Lock aria-hidden className="size-4 text-muted-foreground" />
                <span className="font-medium">{usualReviewerName}</span>
                <span className="text-muted-foreground">usual reviewer, always first</span>
              </p>
            ) : null
          }
        />

        {isNoteRequired && (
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
        )}
      </FieldGroup>

      <div className="flex flex-wrap justify-end gap-2">
        {canUseDefault && (
          <Button
            type="button"
            variant="outline"
            className="mr-auto"
            disabled={isSubmitting}
            onClick={() => void submitApprovers(null)}
          >
            <RotateCcw aria-hidden />
            Use the business default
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
