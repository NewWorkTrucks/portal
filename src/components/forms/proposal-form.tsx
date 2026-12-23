"use client";

import { type FormEvent, useState } from "react";
import RichNoteEditor from "@/components/rich-note-editor";
import TurnaroundInput from "@/components/turnaround-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { KANBAN_TASK_PRIORITY_OPTIONS } from "@/constants/kanban-task-priorities";
import { parseTurnaroundAmount } from "@/lib/kanban";
import { getNoteLengthError } from "@/lib/rich-note";
import type { KanbanTaskPriority, KanbanTurnaroundUnit } from "@/types/kanban";
import type { ProposalFormProps, ProposalFormValues } from "@/types/proposal";

const TITLE_MAX_LENGTH = 200;
// The database refuses a longer one (kanban_private.require_proposal_fields).
const MAX_PROPOSAL_DESCRIPTION_LENGTH = 10_000;

type ProposalFormErrors = Partial<Record<"title" | "description" | "estimatedTurnaround" | "note", string>>;

/** Propose work, or change a proposal (US-3.9). The fields match the card it becomes. */
export default function ProposalForm({
  initialValues,
  mode,
  isNoteRequired,
  submitLabel,
  onSubmit,
  onCancel,
}: ProposalFormProps) {
  const [formValues, setFormValues] = useState<ProposalFormValues>(initialValues);
  const [turnaroundAmountInput, setTurnaroundAmountInput] = useState(
    initialValues.estimatedTurnaround ? String(initialValues.estimatedTurnaround.amount) : "",
  );
  const [turnaroundUnit, setTurnaroundUnit] = useState<KanbanTurnaroundUnit>(
    initialValues.estimatedTurnaround?.unit ?? "hours",
  );
  const [formErrors, setFormErrors] = useState<ProposalFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateFormValue<FieldName extends keyof ProposalFormValues>(
    fieldName: FieldName,
    fieldValue: ProposalFormValues[FieldName],
  ) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, [fieldName]: fieldValue }));
    setFormErrors((previousFormErrors) => ({ ...previousFormErrors, [fieldName]: undefined }));
  }

  function validateProposalForm(): ProposalFormErrors {
    const validationErrors: ProposalFormErrors = {};
    const trimmedTitle = formValues.title.trim();
    if (!trimmedTitle) {
      validationErrors.title = "Give the proposal a title.";
    } else if (trimmedTitle.length > TITLE_MAX_LENGTH) {
      validationErrors.title = `Keep the title to ${TITLE_MAX_LENGTH} characters or fewer.`;
    }
    if (turnaroundAmountInput.trim() && parseTurnaroundAmount(turnaroundAmountInput) === null) {
      validationErrors.estimatedTurnaround = "Enter an estimated turnaround greater than 0.";
    }
    if (isNoteRequired && !formValues.note.trim()) {
      validationErrors.note = "Say what you changed and why, so the proposer knows.";
    } else {
      const noteLengthError = getNoteLengthError(formValues.note);
      if (noteLengthError) {
        validationErrors.note = noteLengthError;
      }
    }
    const descriptionLength = formValues.description.trim().length;
    if (descriptionLength > MAX_PROPOSAL_DESCRIPTION_LENGTH) {
      validationErrors.description = `Shorten the description to ${MAX_PROPOSAL_DESCRIPTION_LENGTH.toLocaleString("en-US")} characters or fewer, formatting included (now ${descriptionLength.toLocaleString("en-US")}).`;
    }
    return validationErrors;
  }

  async function handleSubmitProposalForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationErrors = validateProposalForm();
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    const turnaroundAmount = parseTurnaroundAmount(turnaroundAmountInput);
    setIsSubmitting(true);
    try {
      await onSubmit({
        ...formValues,
        estimatedTurnaround: turnaroundAmount === null ? null : { amount: turnaroundAmount, unit: turnaroundUnit },
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const optionalLabel = <span className="font-normal text-muted-foreground">(optional)</span>;

  return (
    <form onSubmit={handleSubmitProposalForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={Boolean(formErrors.title)}>
          <FieldLabel htmlFor="proposal-title">Title</FieldLabel>
          <Input
            id="proposal-title"
            value={formValues.title}
            onChange={(event) => updateFormValue("title", event.target.value)}
            aria-invalid={Boolean(formErrors.title)}
            autoFocus
          />
          <FieldError>{formErrors.title}</FieldError>
        </Field>

        <Field data-invalid={Boolean(formErrors.description)}>
          <FieldLabel htmlFor="proposal-description">Description {optionalLabel}</FieldLabel>
          <RichNoteEditor
            id="proposal-description"
            value={formValues.description}
            onChange={(description) => updateFormValue("description", description)}
            aria-invalid={Boolean(formErrors.description)}
          />
          <FieldError>{formErrors.description}</FieldError>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="proposal-priority">Priority</FieldLabel>
            <Select
              items={KANBAN_TASK_PRIORITY_OPTIONS}
              value={formValues.priority}
              onValueChange={(priority) => priority && updateFormValue("priority", priority as KanbanTaskPriority)}
            >
              <SelectTrigger id="proposal-priority" className="w-full">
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

          <Field>
            <FieldLabel htmlFor="proposal-due-date">Due date {optionalLabel}</FieldLabel>
            <Input
              id="proposal-due-date"
              type="date"
              value={formValues.dueDate ?? ""}
              onChange={(event) => updateFormValue("dueDate", event.target.value || null)}
            />
          </Field>

          <Field data-invalid={Boolean(formErrors.estimatedTurnaround)}>
            <FieldLabel htmlFor="proposal-turnaround">Turnaround {optionalLabel}</FieldLabel>
            <TurnaroundInput
              id="proposal-turnaround"
              amountInput={turnaroundAmountInput}
              unit={turnaroundUnit}
              onChangeAmountInput={(amountInput) => {
                setTurnaroundAmountInput(amountInput);
                setFormErrors((previousFormErrors) => ({ ...previousFormErrors, estimatedTurnaround: undefined }));
              }}
              onChangeUnit={setTurnaroundUnit}
              aria-invalid={Boolean(formErrors.estimatedTurnaround)}
            />
            <FieldError>{formErrors.estimatedTurnaround}</FieldError>
          </Field>
        </div>

        <Field data-invalid={Boolean(formErrors.note)}>
          <FieldLabel htmlFor="proposal-note">
            {mode === "propose" ? "Why is this needed?" : "What changed and why?"}{" "}
            {!isNoteRequired && optionalLabel}
          </FieldLabel>
          <Textarea
            id="proposal-note"
            value={formValues.note}
            onChange={(event) => updateFormValue("note", event.target.value)}
            rows={2}
            aria-invalid={Boolean(formErrors.note)}
          />
          <FieldDescription>
            {mode === "propose"
              ? "Your managers see this when they review it."
              : "Saving a change starts approval over from your nearest manager."}
          </FieldDescription>
          <FieldError>{formErrors.note}</FieldError>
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
