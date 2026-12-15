"use client";

import { UserPlus, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { KANBAN_HELPER_OPERATION_OPTIONS } from "@/constants/kanban-helper-operations";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { CardHelpersFormValues, KanbanHelperOperation } from "@/types/kanban-helpers";

type CardHelpersFormProps = {
  /** The helpers and checkboxes as they are now. The note starts empty. */
  initialValues: Omit<CardHelpersFormValues, "note">;
  /** Business members who can be added: everyone in the business except the primary owner. */
  candidateNames: string[];
  /** Saves the changes; resolves to an error message, or null when saved. */
  onSubmit: (formValues: CardHelpersFormValues) => Promise<string | null>;
  onCancel: () => void;
};

/** Helpers on one card and the checkboxes every helper gets. Not tied to a dialog, so it can be reused. */
export default function CardHelpersForm({ initialValues, candidateNames, onSubmit, onCancel }: CardHelpersFormProps) {
  const [helperNames, setHelperNames] = useState<string[]>(initialValues.helperNames);
  const [operations, setOperations] = useState<KanbanHelperOperation[]>(initialValues.operations);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addableNames = candidateNames.filter((candidateName) => !helperNames.includes(candidateName));

  function handleClickAddHelper(helperName: string) {
    setHelperNames((previousHelperNames) => [...previousHelperNames, helperName]);
  }

  function handleClickRemoveHelper(helperName: string) {
    setHelperNames((previousHelperNames) => previousHelperNames.filter((name) => name !== helperName));
  }

  function handleToggleOperation(operation: KanbanHelperOperation, isChecked: boolean) {
    setOperations((previousOperations) =>
      isChecked
        ? [...previousOperations, operation]
        : previousOperations.filter((previousOperation) => previousOperation !== operation),
    );
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedNote = note.trim();
    if (!trimmedNote) {
      setNoteError("Add a note explaining the change.");
      return;
    }

    setIsSubmitting(true);
    setSaveError(null);
    try {
      const errorMessage = await onSubmit({ helperNames, operations, note: trimmedNote });
      if (errorMessage) {
        setSaveError(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Helpers</span>
        <ul className="flex flex-wrap gap-2">
          {helperNames.length === 0 && <li className="text-sm text-muted-foreground">No helpers yet.</li>}
          {helperNames.map((helperName) => (
            <li key={helperName} className="flex items-center gap-1 rounded-full border px-3 py-1 text-sm">
              {helperName}
              <button
                type="button"
                onClick={() => handleClickRemoveHelper(helperName)}
                aria-label={`Remove ${helperName} as a helper`}
                className="text-muted-foreground hover:text-foreground"
              >
                <X aria-hidden className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
        {addableNames.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {addableNames.map((candidateName) => (
              <li key={candidateName}>
                <Button type="button" variant="outline" size="sm" onClick={() => handleClickAddHelper(candidateName)}>
                  <UserPlus aria-hidden />
                  {candidateName}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Every helper can</legend>
        {KANBAN_HELPER_OPERATION_OPTIONS.map((operationOption) => (
          <label key={operationOption.value} className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={operations.includes(operationOption.value)}
              onChange={(event) => handleToggleOperation(operationOption.value, event.target.checked)}
            />
            <span className="flex flex-col">
              <span>{operationOption.label}</span>
              <span className="text-xs text-muted-foreground">{operationOption.description}</span>
            </span>
          </label>
        ))}
        <p className="text-xs text-muted-foreground">
          Helpers never reassign the card or review it. The primary owner and managers always can.
        </p>
      </fieldset>

      <Field data-invalid={Boolean(noteError)}>
        <FieldLabel htmlFor="card-helpers-note">Note</FieldLabel>
        <Textarea
          id="card-helpers-note"
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setNoteError(null);
          }}
          aria-invalid={Boolean(noteError)}
          placeholder="Why the helpers or their operations changed"
        />
        <FieldError>{noteError}</FieldError>
      </Field>

      {saveError && (
        <p role="alert" className="text-sm text-destructive">
          {saveError}
        </p>
      )}

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Save helpers
        </Button>
      </div>
    </form>
  );
}
