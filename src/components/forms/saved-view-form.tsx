"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SavedBoardViewFormValues } from "@/types/saved-view";

const MAX_SAVED_VIEW_NAME_LENGTH = 60;

type SavedViewFormProps = {
  initialValues: SavedBoardViewFormValues;
  /** Names already in use by this person's other views, so a duplicate is caught before saving. */
  takenNames: string[];
  submitLabel: string;
  /** Explains what will be saved, e.g. the filters in plain words. */
  description?: string;
  onSubmit: (values: SavedBoardViewFormValues) => void | Promise<void>;
  onCancel?: () => void;
};

/** Names a saved board view, for saving a new one or renaming. Not tied to a dialog, so it can be reused anywhere. */
export default function SavedViewForm({
  initialValues,
  takenNames,
  submitLabel,
  description,
  onSubmit,
  onCancel,
}: SavedViewFormProps) {
  const [viewName, setViewName] = useState(initialValues.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function getNameError(trimmedName: string): string | null {
    if (!trimmedName) {
      return "Give the view a name.";
    }
    if (trimmedName.length > MAX_SAVED_VIEW_NAME_LENGTH) {
      return `Keep the name to ${MAX_SAVED_VIEW_NAME_LENGTH} characters or fewer.`;
    }
    const lowerCaseName = trimmedName.toLowerCase();
    if (takenNames.some((takenName) => takenName.toLowerCase() === lowerCaseName)) {
      return "You already have a view with this name. Pick another name.";
    }
    return null;
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = viewName.trim();
    const validationError = getNameError(trimmedName);
    if (validationError) {
      setNameError(validationError);
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit({ name: trimmedName });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-6">
      <Field data-invalid={Boolean(nameError)}>
        <FieldLabel htmlFor="saved-view-name">Name</FieldLabel>
        <Input
          id="saved-view-name"
          value={viewName}
          onChange={(event) => {
            setViewName(event.target.value);
            setNameError(null);
          }}
          onFocus={(event) => event.target.select()}
          placeholder="e.g. My overdue high priority"
          maxLength={MAX_SAVED_VIEW_NAME_LENGTH}
          aria-invalid={Boolean(nameError)}
          autoFocus
        />
        {description && <FieldDescription>{description}</FieldDescription>}
        <FieldError>{nameError}</FieldError>
      </Field>

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
