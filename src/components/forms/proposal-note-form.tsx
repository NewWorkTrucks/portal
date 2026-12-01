"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { getNoteLengthError } from "@/lib/rich-note";
import type { ProposalNoteFormProps } from "@/types/proposal";

/** A single note, for asking for changes, declining or withdrawing a proposal (US-3.9). */
export default function ProposalNoteForm({
  noteLabel,
  notePlaceholder,
  isNoteRequired,
  submitLabel,
  isDestructive = false,
  onSubmit,
  onCancel,
}: ProposalNoteFormProps) {
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmitNoteForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isNoteRequired && !note.trim()) {
      setNoteError("Add a note first.");
      return;
    }
    const noteLengthError = getNoteLengthError(note);
    if (noteLengthError) {
      setNoteError(noteLengthError);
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
    <form onSubmit={handleSubmitNoteForm} noValidate className="flex flex-col gap-6">
      <Field data-invalid={Boolean(noteError)}>
        <FieldLabel htmlFor="proposal-decision-note">
          {noteLabel}{" "}
          {!isNoteRequired && <span className="font-normal text-muted-foreground">(optional)</span>}
        </FieldLabel>
        <Textarea
          id="proposal-decision-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setNoteError(null);
          }}
          placeholder={notePlaceholder}
          rows={3}
          aria-invalid={Boolean(noteError)}
          autoFocus
        />
        <FieldError>{noteError}</FieldError>
      </Field>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" variant={isDestructive ? "destructive" : "default"} disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
