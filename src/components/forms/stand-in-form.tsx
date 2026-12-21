"use client";

import { Check, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import UserAvatar from "@/components/user-avatar";
import type { StandInFormProps } from "@/types/stand-in";

/** The dates someone is away and who approves for them. */
export default function StandInForm({ initialValues, candidateNames, today, onSubmit, onCancel }: StandInFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError =
      !values.startsOn || !values.endsOn
        ? "Pick both dates."
        : values.endsOn < values.startsOn
          ? "The last day can't be before the first."
          : values.endsOn < today
            ? "Those dates have passed. Pick a last day from today on."
            : !values.standInName
              ? "Pick a stand-in."
              : null;
    setErrorMessage(validationError);
    if (!validationError) {
      await onSubmit(values);
    }
  }

  function handleClickCancel() {
    setValues(initialValues);
    setErrorMessage(null);
    onCancel();
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmitForm(event)}>
      <FieldGroup className="grid gap-4 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="stand-in-from">From</FieldLabel>
          <Input
            id="stand-in-from"
            type="date"
            value={values.startsOn}
            onChange={(event) => setValues({ ...values, startsOn: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="stand-in-to">To</FieldLabel>
          <Input
            id="stand-in-to"
            type="date"
            min={values.startsOn > today ? values.startsOn : today}
            value={values.endsOn}
            onChange={(event) => setValues({ ...values, endsOn: event.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="stand-in-person">Stand-in</FieldLabel>
          <Select
            value={values.standInName || null}
            onValueChange={(standInName) => setValues({ ...values, standInName: standInName ?? "" })}
          >
            <SelectTrigger id="stand-in-person" className="w-full">
              <SelectValue placeholder="Pick a person" />
            </SelectTrigger>
            <SelectContent>
              {candidateNames.map((candidateName) => (
                <SelectItem key={candidateName} value={candidateName}>
                  <UserAvatar name={candidateName} className="size-4" />
                  {candidateName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>
      {errorMessage && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={handleClickCancel}>
          <X aria-hidden />
          Cancel
        </Button>
        <Button type="submit">
          <Check aria-hidden />
          Save
        </Button>
      </div>
    </form>
  );
}
