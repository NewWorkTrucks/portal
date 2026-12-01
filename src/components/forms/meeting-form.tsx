"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import UserAvatar from "@/components/user-avatar";
import { getCentralToday } from "@/lib/daily-tasks";
import { getCentralTimestamp, isHttpsUrl } from "@/lib/meetings";
import type { MeetingFormProps, MeetingFormValues } from "@/types/meeting";

const TITLE_MAX_LENGTH = 200;
const JOIN_URL_MAX_LENGTH = 2000;
const MAX_GUESTS = 100;

type MeetingFormErrors = Partial<Record<keyof MeetingFormValues, string>>;

/** Adds or changes a meeting (US-2.1). Dates and times are US Central. */
export default function MeetingForm({
  initialValues,
  invitablePeople,
  submitLabel,
  onSubmit,
  onCancel,
}: MeetingFormProps) {
  const [formValues, setFormValues] = useState<MeetingFormValues>(initialValues);
  const [formErrors, setFormErrors] = useState<MeetingFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateFormValue<FieldName extends keyof MeetingFormValues>(
    fieldName: FieldName,
    fieldValue: MeetingFormValues[FieldName],
  ) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, [fieldName]: fieldValue }));
    setFormErrors((previousFormErrors) => ({ ...previousFormErrors, [fieldName]: undefined }));
  }

  function handleToggleGuest(guestId: string, isInvited: boolean) {
    updateFormValue(
      "guestIds",
      isInvited
        ? [...formValues.guestIds, guestId]
        : formValues.guestIds.filter((invitedGuestId) => invitedGuestId !== guestId),
    );
  }

  function validateMeetingForm(startsAt: string | null, endsAt: string | null): MeetingFormErrors {
    const validationErrors: MeetingFormErrors = {};
    const trimmedTitle = formValues.title.trim();
    const trimmedJoinUrl = formValues.joinUrl.trim();
    if (!trimmedTitle) {
      validationErrors.title = "Give the meeting a title.";
    } else if (trimmedTitle.length > TITLE_MAX_LENGTH) {
      validationErrors.title = `Keep the title to ${TITLE_MAX_LENGTH} characters or fewer.`;
    }
    if (!formValues.date) {
      validationErrors.date = "Choose a date.";
    } else if (formValues.date < getCentralToday()) {
      validationErrors.date = "Choose today or a later date.";
    }
    if (!formValues.startTime) {
      validationErrors.startTime = "Choose a start time.";
    } else if (formValues.date && !startsAt) {
      validationErrors.startTime = "Clocks skip this time that day. Choose another.";
    }
    if (!formValues.endTime) {
      validationErrors.endTime = "Choose an end time.";
    } else if (formValues.date && !endsAt) {
      validationErrors.endTime = "Clocks skip this time that day. Choose another.";
    } else if (startsAt && endsAt && endsAt <= startsAt) {
      validationErrors.endTime = "Choose a time after the start, on the same day.";
    }
    if (formValues.guestIds.length > MAX_GUESTS) {
      validationErrors.guestIds = `Invite up to ${MAX_GUESTS} people.`;
    }
    if (trimmedJoinUrl && (!isHttpsUrl(trimmedJoinUrl) || trimmedJoinUrl.length > JOIN_URL_MAX_LENGTH)) {
      validationErrors.joinUrl = "Enter a full link that starts with https://";
    }
    return validationErrors;
  }

  async function handleSubmitMeetingForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const startsAt = getCentralTimestamp(formValues.date, formValues.startTime);
    const endsAt = getCentralTimestamp(formValues.date, formValues.endTime);
    const validationErrors = validateMeetingForm(startsAt, endsAt);
    if (Object.keys(validationErrors).length > 0 || !startsAt || !endsAt) {
      setFormErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: formValues.title.trim(),
        startsAt,
        endsAt,
        guestIds: formValues.guestIds,
        joinUrl: formValues.joinUrl.trim() || null,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const optionalLabel = <span className="font-normal text-muted-foreground">(optional)</span>;

  return (
    <form onSubmit={handleSubmitMeetingForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={Boolean(formErrors.title)}>
          <FieldLabel htmlFor="meeting-title">Title</FieldLabel>
          <Input
            id="meeting-title"
            value={formValues.title}
            onChange={(event) => updateFormValue("title", event.target.value)}
            aria-invalid={Boolean(formErrors.title)}
            autoFocus
          />
          <FieldError>{formErrors.title}</FieldError>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field data-invalid={Boolean(formErrors.date)}>
            <FieldLabel htmlFor="meeting-date">Date</FieldLabel>
            <Input
              id="meeting-date"
              type="date"
              value={formValues.date}
              onChange={(event) => updateFormValue("date", event.target.value)}
              aria-invalid={Boolean(formErrors.date)}
            />
            <FieldError>{formErrors.date}</FieldError>
          </Field>
          <Field data-invalid={Boolean(formErrors.startTime)}>
            <FieldLabel htmlFor="meeting-start-time">Starts (US Central)</FieldLabel>
            <Input
              id="meeting-start-time"
              type="time"
              value={formValues.startTime}
              onChange={(event) => updateFormValue("startTime", event.target.value)}
              aria-invalid={Boolean(formErrors.startTime)}
            />
            <FieldError>{formErrors.startTime}</FieldError>
          </Field>
          <Field data-invalid={Boolean(formErrors.endTime)}>
            <FieldLabel htmlFor="meeting-end-time">Ends (US Central)</FieldLabel>
            <Input
              id="meeting-end-time"
              type="time"
              value={formValues.endTime}
              onChange={(event) => updateFormValue("endTime", event.target.value)}
              aria-invalid={Boolean(formErrors.endTime)}
            />
            <FieldError>{formErrors.endTime}</FieldError>
          </Field>
        </div>

        <FieldSet className="min-w-0">
          <FieldLegend variant="label">Guests {optionalLabel}</FieldLegend>
          {invitablePeople.length === 0 ? (
            <FieldDescription>There&rsquo;s no one else in your businesses to invite.</FieldDescription>
          ) : (
            <div className="grid max-h-40 gap-x-4 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
              {invitablePeople.map((person) => (
                <label key={person.id} className="flex min-h-9 items-center gap-2 rounded px-1 text-sm hover:bg-muted">
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-primary"
                    checked={formValues.guestIds.includes(person.id)}
                    onChange={(event) => handleToggleGuest(person.id, event.target.checked)}
                  />
                  <UserAvatar name={person.name} className="size-5" />
                  <span className="min-w-0 truncate">{person.name}</span>
                </label>
              ))}
            </div>
          )}
          <FieldError>{formErrors.guestIds}</FieldError>
          <FieldDescription>
            Only you and your guests can see this meeting. Guests aren&rsquo;t notified, so let them know.
          </FieldDescription>
        </FieldSet>

        <Field data-invalid={Boolean(formErrors.joinUrl)}>
          <FieldLabel htmlFor="meeting-join-url">Call link {optionalLabel}</FieldLabel>
          <Input
            id="meeting-join-url"
            type="url"
            value={formValues.joinUrl}
            onChange={(event) => updateFormValue("joinUrl", event.target.value)}
            placeholder="https://meet.google.com/…"
            aria-invalid={Boolean(formErrors.joinUrl)}
          />
          <FieldError>{formErrors.joinUrl}</FieldError>
        </Field>
      </FieldGroup>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
