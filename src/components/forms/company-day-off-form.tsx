"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getIsoWeekday } from "@/lib/kanban-recurrence";
import type { CompanyDayOffFormValues } from "@/types/company-days-off";

type CompanyDayOffFormProps = {
  /** The earliest and latest dates an admin can mark (YYYY-MM-DD). */
  minWorkday: string;
  maxWorkday: string;
  /** Saves the day; resolves to an error message, or null when saved. */
  onSubmit: (formValues: CompanyDayOffFormValues) => Promise<string | null>;
};

const EMPTY_FORM_VALUES: CompanyDayOffFormValues = { workday: "", note: "" };

/** Marks one weekday as a company day off for everyone in the business. */
export default function CompanyDayOffForm({ minWorkday, maxWorkday, onSubmit }: CompanyDayOffFormProps) {
  const [formValues, setFormValues] = useState<CompanyDayOffFormValues>(EMPTY_FORM_VALUES);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmitCompanyDayOff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formValues.workday) {
      setErrorMessage("Pick a date.");
      return;
    }
    if (getIsoWeekday(formValues.workday) > 5) {
      setErrorMessage("Pick a Monday to Friday. Weekends are never working days.");
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    const submitError = await onSubmit(formValues);
    setIsSubmitting(false);
    if (submitError) {
      setErrorMessage(submitError);
      return;
    }
    setFormValues(EMPTY_FORM_VALUES);
  }

  return (
    <form onSubmit={handleSubmitCompanyDayOff} className="flex flex-col gap-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="company-day-off-date">Date</FieldLabel>
          <Input
            id="company-day-off-date"
            type="date"
            min={minWorkday}
            max={maxWorkday}
            value={formValues.workday}
            onChange={(event) => setFormValues({ ...formValues, workday: event.target.value })}
          />
          <FieldDescription>Monday to Friday, up to 30 days back and 60 days ahead.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="company-day-off-note">Note (optional)</FieldLabel>
          <Input
            id="company-day-off-note"
            maxLength={200}
            value={formValues.note}
            onChange={(event) => setFormValues({ ...formValues, note: event.target.value })}
          />
        </Field>
      </FieldGroup>
      {errorMessage && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          Mark company day off
        </Button>
      </div>
    </form>
  );
}
