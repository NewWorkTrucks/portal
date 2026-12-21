"use client";

import { CircleCheck, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getNoteLengthError } from "@/lib/rich-note";
import type { QuickApproveFormProps } from "@/types/quick-approve";

/** Confirms an approval, with a note only if the approver wants to leave one. */
export default function QuickApproveForm({ onSubmit, onCancel, submitLabel }: QuickApproveFormProps) {
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const noteError = getNoteLengthError(note);

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (noteError) {
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit(note.trim());
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmitForm(event)}>
      <Field data-invalid={Boolean(noteError)}>
        <FieldLabel htmlFor="quick-approve-note">Note (optional)</FieldLabel>
        <Textarea id="quick-approve-note" value={note} onChange={(event) => setNote(event.target.value)} />
        {noteError && <FieldError>{noteError}</FieldError>}
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X aria-hidden />
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || Boolean(noteError)}>
          <CircleCheck aria-hidden />
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
