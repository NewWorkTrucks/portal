"use client";

import { type FormEvent, useState } from "react";
import Combobox from "@/components/ui/combobox";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { PERMISSION_DEFINITIONS } from "@/constants/permissions";
import { PERMISSION_KEYS, type PermissionGrantsByPermission } from "@/types/permissions";

type PersonOption = {
  id: string;
  name: string;
};

type PermissionGrantsFormProps = {
  initialValues: PermissionGrantsByPermission;
  /** People in the business who can be granted a permission (admins are left out; they have all of them). */
  personOptions: PersonOption[];
  /** Saves every permission; resolves to an error message, or null when saved. */
  onSubmit: (grantsByPermission: PermissionGrantsByPermission) => Promise<string | null>;
};

function haveSamePeople(firstPersonIds: string[], secondPersonIds: string[]): boolean {
  return (
    firstPersonIds.length === secondPersonIds.length &&
    firstPersonIds.every((personId) => secondPersonIds.includes(personId))
  );
}

/** Who holds each extra permission in one business. One Save covers every permission. */
export default function PermissionGrantsForm({ initialValues, personOptions, onSubmit }: PermissionGrantsFormProps) {
  const [formValues, setFormValues] = useState<PermissionGrantsByPermission>(initialValues);
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [saveStatusMessage, setSaveStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const personOptionsForCombobox = personOptions.map((personOption) => ({
    value: personOption.id,
    label: personOption.name,
  }));

  const hasChanges = PERMISSION_KEYS.some(
    (permission) => !haveSamePeople(formValues[permission], initialValues[permission]),
  );

  function handleChangePermissionHolders(permission: (typeof PERMISSION_KEYS)[number], personIds: string[]) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, [permission]: personIds }));
    setSaveErrorMessage(null);
    setSaveStatusMessage(null);
  }

  function handleClickDiscardChanges() {
    setFormValues(initialValues);
    setSaveErrorMessage(null);
    setSaveStatusMessage(null);
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const errorMessage = await onSubmit(formValues);
      setSaveErrorMessage(errorMessage);
      setSaveStatusMessage(errorMessage ? null : "Saved.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {saveErrorMessage && (
          <p role="alert" className="mr-auto text-sm text-destructive">
            {saveErrorMessage}
          </p>
        )}
        {saveStatusMessage && (
          <p role="status" className="mr-auto text-sm text-muted-foreground">
            {saveStatusMessage}
          </p>
        )}
        <Button type="button" variant="outline" onClick={handleClickDiscardChanges} disabled={isSubmitting || !hasChanges}>
          Discard
        </Button>
        <Button type="submit" disabled={isSubmitting || !hasChanges}>
          Save permissions
        </Button>
      </div>

      <FieldGroup className="flex flex-col gap-5">
        {PERMISSION_KEYS.map((permission) => (
          <Field key={permission}>
            <FieldLabel htmlFor={`permission-${permission}`}>{PERMISSION_DEFINITIONS[permission].label}</FieldLabel>
            <FieldDescription>{PERMISSION_DEFINITIONS[permission].description}</FieldDescription>
            <Combobox
              id={`permission-${permission}`}
              ariaLabel={`People with ${PERMISSION_DEFINITIONS[permission].label}`}
              options={personOptionsForCombobox}
              selectedValues={formValues[permission]}
              onChangeSelectedValues={(personIds) => handleChangePermissionHolders(permission, personIds)}
              placeholder="Search people"
              emptyText="No one matches."
            />
          </Field>
        ))}
      </FieldGroup>
    </form>
  );
}
