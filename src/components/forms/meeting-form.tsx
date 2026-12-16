"use client";

import { Building2, Repeat2, UserRoundPlus, UsersRound, type LucideIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import MeetingRecurrenceDialog from "@/components/meetings/meeting-recurrence-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import UserAvatar from "@/components/user-avatar";
import { getCentralToday } from "@/lib/daily-tasks";
import { describeRecurrence } from "@/lib/kanban-recurrence";
import { doesRuleOccurOn, moveRuleToDate } from "@/lib/meeting-schedule";
import { getCentralTimestamp, isHttpsUrl, parseMeetingAudienceValue } from "@/lib/meetings";
import type { KanbanRecurrenceRule } from "@/types/kanban-recurrence";
import type {
  MeetingAudience,
  MeetingAudienceValue,
  MeetingFormProps,
  MeetingFormValues,
} from "@/types/meeting";

const TITLE_MAX_LENGTH = 200;
const URL_MAX_LENGTH = 2000;
const MAX_GUESTS = 100;

const AUDIENCE_ICONS: Record<MeetingAudience, LucideIcon> = {
  guests: UserRoundPlus,
  business: Building2,
  team: UsersRound,
};

/** Why a link can't be used, or undefined when it's fine or empty. */
function getUrlError(url: string): string | undefined {
  const trimmedUrl = url.trim();
  return trimmedUrl && (!isHttpsUrl(trimmedUrl) || trimmedUrl.length > URL_MAX_LENGTH)
    ? "Enter a full link that starts with https://"
    : undefined;
}

type MeetingFormErrors = Partial<Record<keyof MeetingFormValues, string>>;

/** Adds or changes a meeting (US-2.1). Dates and times are US Central. */
export default function MeetingForm({
  initialValues,
  invitablePeople,
  audienceOptions,
  submitLabel,
  onSubmit,
  onCancel,
}: MeetingFormProps) {
  const [formValues, setFormValues] = useState<MeetingFormValues>(initialValues);
  const [formErrors, setFormErrors] = useState<MeetingFormErrors>({});
  const [isRecurrenceDialogOpen, setIsRecurrenceDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateFormValue<FieldName extends keyof MeetingFormValues>(
    fieldName: FieldName,
    fieldValue: MeetingFormValues[FieldName],
  ) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, [fieldName]: fieldValue }));
    setFormErrors((previousFormErrors) => ({ ...previousFormErrors, [fieldName]: undefined }));
  }

  function handleChangeDate(date: string) {
    updateFormValue("date", date);
    if (date && formValues.recurrence) {
      updateFormValue("recurrence", moveRuleToDate(formValues.recurrence, date));
    }
  }

  function handleSubmitRecurrence(recurrence: KanbanRecurrenceRule | null) {
    updateFormValue("recurrence", recurrence);
    setIsRecurrenceDialogOpen(false);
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
    if (formValues.recurrence && formValues.date) {
      if (!doesRuleOccurOn(formValues.recurrence, formValues.date)) {
        validationErrors.recurrence = "The date isn't one of the repeat days. Change the date or the repeat.";
      } else if (formValues.recurrence.endsOn && formValues.recurrence.endsOn < formValues.date) {
        validationErrors.recurrence = "The repeat ends before this date. Change the date or the repeat.";
      }
    }
    const joinUrlError = getUrlError(formValues.joinUrl);
    if (joinUrlError) {
      validationErrors.joinUrl = joinUrlError;
    }
    const eventUrlError = getUrlError(formValues.eventUrl);
    if (eventUrlError) {
      validationErrors.eventUrl = eventUrlError;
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
        ...parseMeetingAudienceValue(formValues.audience),
        joinUrl: formValues.joinUrl.trim() || null,
        eventUrl: formValues.eventUrl.trim() || null,
        recurrence: formValues.recurrence,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const optionalLabel = <span className="font-normal text-muted-foreground">(optional)</span>;

  return (
    <>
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
                onChange={(event) => handleChangeDate(event.target.value)}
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

          <Field data-invalid={Boolean(formErrors.recurrence)}>
            <FieldLabel htmlFor="meeting-repeat">Repeat {optionalLabel}</FieldLabel>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                id="meeting-repeat"
                type="button"
                variant="outline"
                disabled={!formValues.date}
                onClick={() => setIsRecurrenceDialogOpen(true)}
              >
                <Repeat2 aria-hidden />
                {formValues.recurrence ? "Change repeat" : "Set repeat"}
              </Button>
              <span className="text-sm text-muted-foreground">
                {formValues.recurrence ? `Repeats ${describeRecurrence(formValues.recurrence)}.` : "Doesn\u2019t repeat."}
              </span>
            </div>
            <FieldError>{formErrors.recurrence}</FieldError>
          </Field>

          {audienceOptions.length > 1 && (
            <Field>
              <FieldLabel htmlFor="meeting-audience">Who it&rsquo;s for</FieldLabel>
              <Select
                items={audienceOptions}
                value={formValues.audience}
                onValueChange={(audience: MeetingAudienceValue | null) =>
                  audience && updateFormValue("audience", audience)
                }
              >
                <SelectTrigger id="meeting-audience" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {audienceOptions.map((audienceOption) => {
                    const AudienceIcon = AUDIENCE_ICONS[parseMeetingAudienceValue(audienceOption.value).audience];
                    return (
                      <SelectItem key={audienceOption.value} value={audienceOption.value}>
                        <AudienceIcon aria-hidden />
                        {audienceOption.label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              <FieldDescription>
                Important meetings include people who join later. Your team is everyone below you in the reporting chain.
              </FieldDescription>
            </Field>
          )}

          <FieldSet className="min-w-0">
            <FieldLegend variant="label">
              {formValues.audience === "guests" ? "Guests" : "Other guests"} {optionalLabel}
            </FieldLegend>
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
              Only people in the meeting can see it. On weekdays, it&rsquo;s a Daily Tasks to-do for each of them to mark as
              attended, and you can see who did. It only counts if the time and people are set before it starts. People
              aren&rsquo;t notified, so let them know.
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

          <Field data-invalid={Boolean(formErrors.eventUrl)}>
            <FieldLabel htmlFor="meeting-event-url">Calendar event link {optionalLabel}</FieldLabel>
            <Input
              id="meeting-event-url"
              type="url"
              value={formValues.eventUrl}
              onChange={(event) => updateFormValue("eventUrl", event.target.value)}
              placeholder="https://calendar.google.com/…"
              aria-invalid={Boolean(formErrors.eventUrl)}
            />
            <FieldDescription>
              Only the organizer can link it. When you save, the title, times, video link and guests fill in from Google Calendar.
            </FieldDescription>
            <FieldError>{formErrors.eventUrl}</FieldError>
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

      {/* Outside the form above: it has its own form, and its submit event would submit this one too. */}
      <MeetingRecurrenceDialog
        meetingTitle={formValues.title.trim() || "New meeting"}
        startDate={formValues.date}
        rule={formValues.recurrence}
        isOpen={isRecurrenceDialogOpen}
        onOpenChange={setIsRecurrenceDialogOpen}
        onSubmit={handleSubmitRecurrence}
      />
    </>
  );
}
