"use client";

import { Repeat2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import KanbanRecurrenceDialog from "@/components/kanban/kanban-recurrence-dialog";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import MentionTextarea from "@/components/mention-textarea";
import UserAvatar from "@/components/user-avatar";
import { KANBAN_COLUMNS } from "@/constants/kanban-columns";
import { KANBAN_TASK_PRIORITY_OPTIONS } from "@/constants/kanban-task-priorities";
import { KANBAN_CREATABLE_STATUSES } from "@/constants/kanban-stages";
import TurnaroundInput from "@/components/turnaround-input";
import { getTodayIsoDate, parseTurnaroundAmount } from "@/lib/kanban";
import { describeRecurrence } from "@/lib/kanban-recurrence";
import { getNoteLengthError } from "@/lib/rich-note";
import type {
  KanbanStatus,
  KanbanTaskFormMode,
  KanbanTaskFormValues,
  KanbanTaskPriority,
  KanbanTurnaroundUnit,
} from "@/types/kanban";
import type { Mentionable } from "@/types/mention";
import type { TeamMember } from "@/types/team";

const KANBAN_STATUS_OPTIONS = KANBAN_COLUMNS.map((column) => ({
  value: column.status,
  label: column.title,
}));

// New cards start in a stage without required fields; the rest are entered by moving the card (Epic 2).
const KANBAN_CREATE_STATUS_OPTIONS = KANBAN_STATUS_OPTIONS.filter((statusOption) =>
  KANBAN_CREATABLE_STATUSES.includes(statusOption.value),
);

type KanbanTaskFormErrors = Partial<Record<keyof KanbanTaskFormValues, string>>;

type KanbanTaskFormProps = {
  /** "create" lets the user pick the starting status; "edit" shows it read-only (status changes by moving the card). */
  mode: KanbanTaskFormMode;
  initialValues: KanbanTaskFormValues;
  teamMembers: TeamMember[];
  mentionables: Mentionable[];
  /** False locks the owner field, for users who may not reassign this card (E4-1). */
  canChangeOwner?: boolean;
  /** Shows the start date on Not Started cards, when the business's Not Started clock is on. */
  canSetStartDate?: boolean;
  submitLabel?: string;
  onSubmit: (values: KanbanTaskFormValues) => void | Promise<void>;
  onCancel?: () => void;
};

function validateKanbanTaskForm(
  values: KanbanTaskFormValues,
  initialStartDate: string | null,
  turnaroundAmountInput: string,
): KanbanTaskFormErrors {
  const formErrors: KanbanTaskFormErrors = {};
  // Creating or editing, a card only needs a title and an owner; everything else is optional.

  if (!values.title.trim()) {
    formErrors.title = "Title is required.";
  }
  if (!values.ownerName) {
    formErrors.ownerName = "Choose an owner.";
  }
  // A start date that has already passed can stay, but can't be picked.
  if (values.startDate && values.startDate !== initialStartDate && values.startDate < getTodayIsoDate()) {
    formErrors.startDate = "Pick a start date from today on.";
  }
  const isTurnaroundEmpty = !turnaroundAmountInput.trim();
  if (!isTurnaroundEmpty && parseTurnaroundAmount(turnaroundAmountInput) === null) {
    formErrors.estimatedTurnaround = "Enter an estimated turnaround greater than 0.";
  }
  const noteLengthError = getNoteLengthError(values.note);
  if (noteLengthError) {
    formErrors.note = noteLengthError;
  }

  return formErrors;
}

/**
 * Create/edit form for a Kanban task. Not tied to a dialog, so it can be reused anywhere.
 * A card needs only a title and an owner, whether it's new or edited; the description, due date,
 * estimated turnaround, note and repeat are optional. Every edit is still logged (E1-2, E1-5, E2-1).
 */
export default function KanbanTaskForm({
  mode,
  initialValues,
  teamMembers,
  mentionables,
  canChangeOwner = true,
  canSetStartDate = false,
  submitLabel = "Save changes",
  onSubmit,
  onCancel,
}: KanbanTaskFormProps) {
  const [formValues, setFormValues] = useState<KanbanTaskFormValues>(initialValues);
  const [turnaroundAmountInput, setTurnaroundAmountInput] = useState(
    initialValues.estimatedTurnaround ? String(initialValues.estimatedTurnaround.amount) : "",
  );
  const [turnaroundUnit, setTurnaroundUnit] = useState<KanbanTurnaroundUnit>(
    initialValues.estimatedTurnaround?.unit ?? "hours",
  );
  const [formErrors, setFormErrors] = useState<KanbanTaskFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecurrenceDialogOpen, setIsRecurrenceDialogOpen] = useState(false);

  const isStartDateShown = canSetStartDate && formValues.status === "not-started";

  function updateFormValue<FieldName extends keyof KanbanTaskFormValues>(
    fieldName: FieldName,
    fieldValue: KanbanTaskFormValues[FieldName],
  ) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, [fieldName]: fieldValue }));
    setFormErrors((previousFormErrors) => ({ ...previousFormErrors, [fieldName]: undefined }));
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedFormValues: KanbanTaskFormValues = {
      ...formValues,
      title: formValues.title.trim(),
      description: formValues.description.trim(),
      estimatedTurnaround: turnaroundAmountInput.trim()
        ? { amount: Number(turnaroundAmountInput), unit: turnaroundUnit }
        : null,
      note: formValues.note.trim(),
      startDate: isStartDateShown ? (formValues.startDate ?? null) : undefined,
    };
    const validationErrors = validateKanbanTaskForm(
      trimmedFormValues,
      initialValues.startDate ?? null,
      turnaroundAmountInput,
    );

    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(trimmedFormValues);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmitRecurrence(recurrenceValues: KanbanTaskFormValues["recurrence"]) {
    updateFormValue("recurrence", recurrenceValues ?? undefined);
    setIsRecurrenceDialogOpen(false);
  }

  const optionalLabel = <span className="font-normal text-muted-foreground">(optional)</span>;

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={Boolean(formErrors.title)}>
          <FieldLabel htmlFor="kanban-task-title">Title</FieldLabel>
          <Input
            id="kanban-task-title"
            value={formValues.title}
            onChange={(event) => updateFormValue("title", event.target.value)}
            aria-invalid={Boolean(formErrors.title)}
            autoFocus
          />
          <FieldError>{formErrors.title}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="kanban-task-description">
            Description <span className="font-normal text-muted-foreground">(optional)</span>
          </FieldLabel>
          <Textarea
            id="kanban-task-description"
            value={formValues.description}
            onChange={(event) => updateFormValue("description", event.target.value)}
            rows={3}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="kanban-task-status">Status</FieldLabel>
          <Select
            items={mode === "create" ? KANBAN_CREATE_STATUS_OPTIONS : KANBAN_STATUS_OPTIONS}
            value={formValues.status}
            onValueChange={(status) => status && updateFormValue("status", status as KanbanStatus)}
            disabled={mode === "edit"}
          >
            <SelectTrigger id="kanban-task-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(mode === "create" ? KANBAN_CREATE_STATUS_OPTIONS : KANBAN_STATUS_OPTIONS).map((statusOption) => (
                <SelectItem key={statusOption.value} value={statusOption.value}>
                  {statusOption.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>
            {mode === "edit"
              ? "Move the card on the board to change its status."
              : "Other stages need their own details, so move the card there once it exists."}
          </FieldDescription>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field data-invalid={Boolean(formErrors.ownerName)}>
            <FieldLabel htmlFor="kanban-task-owner">Owner</FieldLabel>
            <Select
              value={formValues.ownerName}
              disabled={!canChangeOwner}
              onValueChange={(ownerName) => updateFormValue("ownerName", ownerName ?? "")}
            >
              <SelectTrigger
                id="kanban-task-owner"
                className="w-full"
                aria-invalid={Boolean(formErrors.ownerName)}
              >
                <SelectValue placeholder="Choose an owner" />
              </SelectTrigger>
              <SelectContent>
                {teamMembers.map((teamMember) => (
                  <SelectItem key={teamMember.id} value={teamMember.name}>
                    <UserAvatar name={teamMember.name} className="size-5" />
                    {teamMember.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!canChangeOwner && (
              <FieldDescription>Your role can&rsquo;t reassign this card.</FieldDescription>
            )}
            <FieldError>{formErrors.ownerName}</FieldError>
          </Field>

          <Field>
            <FieldLabel htmlFor="kanban-task-priority">Priority</FieldLabel>
            <Select
              items={KANBAN_TASK_PRIORITY_OPTIONS}
              value={formValues.priority}
              onValueChange={(priority) =>
                priority && updateFormValue("priority", priority as KanbanTaskPriority)
              }
            >
              <SelectTrigger id="kanban-task-priority" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KANBAN_TASK_PRIORITY_OPTIONS.map((priorityOption) => (
                  <SelectItem key={priorityOption.value} value={priorityOption.value}>
                    {priorityOption.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field data-invalid={Boolean(formErrors.dueDate)}>
            <FieldLabel htmlFor="kanban-task-due-date">
              Due date {optionalLabel}
            </FieldLabel>
            <Input
              id="kanban-task-due-date"
              type="date"
              value={formValues.dueDate ?? ""}
              onChange={(event) => updateFormValue("dueDate", event.target.value || null)}
              aria-invalid={Boolean(formErrors.dueDate)}
            />
            <FieldError>{formErrors.dueDate}</FieldError>
          </Field>

          <Field data-invalid={Boolean(formErrors.estimatedTurnaround)}>
            <FieldLabel htmlFor="kanban-task-turnaround">
              Estimated turnaround {optionalLabel}
            </FieldLabel>
            <TurnaroundInput
              id="kanban-task-turnaround"
              amountInput={turnaroundAmountInput}
              unit={turnaroundUnit}
              onChangeAmountInput={(amountInput) => {
                setTurnaroundAmountInput(amountInput);
                setFormErrors((previousFormErrors) => ({
                  ...previousFormErrors,
                  estimatedTurnaround: undefined,
                }));
              }}
              onChangeUnit={setTurnaroundUnit}
              aria-invalid={Boolean(formErrors.estimatedTurnaround)}
            />
            <FieldError>{formErrors.estimatedTurnaround}</FieldError>
          </Field>
        </div>

        {isStartDateShown && (
          <Field data-invalid={Boolean(formErrors.startDate)}>
            <FieldLabel htmlFor="kanban-task-start-date">
              Start date {optionalLabel}
            </FieldLabel>
            <Input
              id="kanban-task-start-date"
              type="date"
              value={formValues.startDate ?? ""}
              onChange={(event) => updateFormValue("startDate", event.target.value || null)}
              aria-invalid={Boolean(formErrors.startDate)}
              aria-describedby="kanban-task-start-date-description"
            />
            <FieldDescription id="kanban-task-start-date-description">
              The owner has 2 working hours to start, counted from 8 AM US Central that day. Leave it empty to
              count from now. Working hours are 8 AM to 5 PM, Monday to Friday.
            </FieldDescription>
            <FieldError>{formErrors.startDate}</FieldError>
          </Field>
        )}

        <Field data-invalid={Boolean(formErrors.note)}>
          <FieldLabel htmlFor="kanban-task-note">
            {mode === "create" ? <>Note {optionalLabel}</> : <>What changed and why? {optionalLabel}</>}
          </FieldLabel>
          <MentionTextarea
            id="kanban-task-note"
            value={formValues.note}
            onChange={(noteValue) => updateFormValue("note", noteValue)}
            mentionables={mentionables}
            placeholder={
              mode === "create"
                ? "Context for the owner, e.g. why this is needed and the first step."
                : "e.g. Pushed the due date after the supplier delayed their quote."
            }
            aria-invalid={Boolean(formErrors.note)}
            rows={2}
          />
          <FieldDescription>
            Type @ to mention someone. Saved to the audit log and shown on the card.
          </FieldDescription>
          <FieldError>{formErrors.note}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="kanban-task-repeat">
            Repeat {optionalLabel}
          </FieldLabel>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              id="kanban-task-repeat"
              type="button"
              variant="outline"
              onClick={() => setIsRecurrenceDialogOpen(true)}
            >
              <Repeat2 aria-hidden />
              {formValues.recurrence ? "Change repeat" : "Set repeat"}
            </Button>
            <span className="text-sm text-muted-foreground">
              {formValues.recurrence
                ? `Repeats ${describeRecurrence(formValues.recurrence.rule, formValues.recurrence.time)} (US Central).`
                : "Doesn\u2019t repeat."}
            </span>
          </div>
          <KanbanRecurrenceDialog
            taskTitle={formValues.title.trim() || "New task"}
            initialRecurrence={
              formValues.recurrence
                ? { rule: formValues.recurrence.rule, time: formValues.recurrence.time, nextOccurrenceAt: null }
                : null
            }
            isOpen={isRecurrenceDialogOpen}
            onOpenChange={setIsRecurrenceDialogOpen}
            onSubmit={handleSubmitRecurrence}
          />
        </Field>
      </FieldGroup>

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
