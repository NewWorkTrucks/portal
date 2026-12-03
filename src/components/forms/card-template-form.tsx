"use client";

import { Plus, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import TurnaroundInput from "@/components/turnaround-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { KANBAN_TASK_PRIORITY_OPTIONS } from "@/constants/kanban-task-priorities";
import {
  MAX_CARD_TEMPLATE_SUBTASK_LENGTH,
  MAX_CARD_TEMPLATE_SUBTASKS,
} from "@/lib/card-templates";
import { parseTurnaroundAmount } from "@/lib/kanban";
import type { CardTemplateFormValues } from "@/types/card-template";
import type { KanbanTaskPriority, KanbanTurnaroundUnit } from "@/types/kanban";

const MAX_CARD_TEMPLATE_NAME_LENGTH = 60;

type CardTemplateFormErrors = Partial<Record<"name" | "title" | "estimatedTurnaround" | "subtasks", string>>;

type CardTemplateFormProps = {
  initialValues: CardTemplateFormValues;
  /** Names of this person's other templates, so a duplicate is caught before saving. */
  takenNames: string[];
  submitLabel: string;
  onSubmit: (values: CardTemplateFormValues) => void | Promise<void>;
  onCancel?: () => void;
};

/** Names and fills a card template, with its subtasks. Not tied to a dialog, so it can be reused anywhere. */
export default function CardTemplateForm({
  initialValues,
  takenNames,
  submitLabel,
  onSubmit,
  onCancel,
}: CardTemplateFormProps) {
  const [formValues, setFormValues] = useState<CardTemplateFormValues>(initialValues);
  const [turnaroundAmountInput, setTurnaroundAmountInput] = useState(
    initialValues.estimatedTurnaround ? String(initialValues.estimatedTurnaround.amount) : "",
  );
  const [turnaroundUnit, setTurnaroundUnit] = useState<KanbanTurnaroundUnit>(
    initialValues.estimatedTurnaround?.unit ?? "hours",
  );
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [formErrors, setFormErrors] = useState<CardTemplateFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateFormValue<FieldName extends keyof CardTemplateFormValues>(
    fieldName: FieldName,
    fieldValue: CardTemplateFormValues[FieldName],
  ) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, [fieldName]: fieldValue }));
    setFormErrors((previousFormErrors) => ({ ...previousFormErrors, [fieldName]: undefined }));
  }

  function handleClickAddSubtask() {
    const trimmedSubtaskTitle = newSubtaskTitle.trim();
    if (!trimmedSubtaskTitle) {
      return;
    }
    if (formValues.subtaskTitles.length >= MAX_CARD_TEMPLATE_SUBTASKS) {
      setFormErrors((previousFormErrors) => ({
        ...previousFormErrors,
        subtasks: `A template can hold up to ${MAX_CARD_TEMPLATE_SUBTASKS} subtasks.`,
      }));
      return;
    }
    updateFormValue("subtaskTitles", [...formValues.subtaskTitles, trimmedSubtaskTitle.slice(0, MAX_CARD_TEMPLATE_SUBTASK_LENGTH)]);
    setNewSubtaskTitle("");
  }

  function handleClickRemoveSubtask(subtaskIndex: number) {
    updateFormValue(
      "subtaskTitles",
      formValues.subtaskTitles.filter((_subtaskTitle, index) => index !== subtaskIndex),
    );
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = formValues.name.trim();
    const trimmedTitle = formValues.title.trim();
    const hasTurnaroundInput = turnaroundAmountInput.trim() !== "";
    const validationErrors: CardTemplateFormErrors = {};
    if (!trimmedName) {
      validationErrors.name = "Give the template a name.";
    } else if (trimmedName.length > MAX_CARD_TEMPLATE_NAME_LENGTH) {
      validationErrors.name = `Keep the name to ${MAX_CARD_TEMPLATE_NAME_LENGTH} characters or fewer.`;
    } else if (takenNames.some((takenName) => takenName.toLowerCase() === trimmedName.toLowerCase())) {
      validationErrors.name = "You already have a template with this name. Pick another name.";
    }
    if (!trimmedTitle) {
      validationErrors.title = "A card needs a title.";
    }
    if (hasTurnaroundInput && parseTurnaroundAmount(turnaroundAmountInput) === null) {
      validationErrors.estimatedTurnaround = "Enter an estimated turnaround greater than 0.";
    }
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: trimmedName,
        title: trimmedTitle,
        description: formValues.description.trim(),
        priority: formValues.priority,
        estimatedTurnaround: hasTurnaroundInput
          ? { amount: Number(turnaroundAmountInput), unit: turnaroundUnit }
          : null,
        subtaskTitles: formValues.subtaskTitles,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const optionalLabel = <span className="font-normal text-muted-foreground">(optional)</span>;

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-6">
      <FieldGroup>
        <Field data-invalid={Boolean(formErrors.name)}>
          <FieldLabel htmlFor="card-template-name">Template name</FieldLabel>
          <Input
            id="card-template-name"
            value={formValues.name}
            onChange={(event) => updateFormValue("name", event.target.value)}
            maxLength={MAX_CARD_TEMPLATE_NAME_LENGTH}
            placeholder="e.g. Vendor onboarding"
            aria-invalid={Boolean(formErrors.name)}
            autoFocus
          />
          <FieldDescription>Only you see your templates.</FieldDescription>
          <FieldError>{formErrors.name}</FieldError>
        </Field>

        <Field data-invalid={Boolean(formErrors.title)}>
          <FieldLabel htmlFor="card-template-title">Card title</FieldLabel>
          <Input
            id="card-template-title"
            value={formValues.title}
            onChange={(event) => updateFormValue("title", event.target.value)}
            aria-invalid={Boolean(formErrors.title)}
          />
          <FieldError>{formErrors.title}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="card-template-description">
            Description {optionalLabel}
          </FieldLabel>
          <Textarea
            id="card-template-description"
            value={formValues.description}
            onChange={(event) => updateFormValue("description", event.target.value)}
            rows={3}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field>
            <FieldLabel htmlFor="card-template-priority">Priority</FieldLabel>
            <Select
              items={KANBAN_TASK_PRIORITY_OPTIONS}
              value={formValues.priority}
              onValueChange={(priority) => priority && updateFormValue("priority", priority as KanbanTaskPriority)}
            >
              <SelectTrigger id="card-template-priority" className="w-full">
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

          <Field data-invalid={Boolean(formErrors.estimatedTurnaround)}>
            <FieldLabel htmlFor="card-template-turnaround">
              Estimated turnaround {optionalLabel}
            </FieldLabel>
            <TurnaroundInput
              id="card-template-turnaround"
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

        <Field data-invalid={Boolean(formErrors.subtasks)}>
          <FieldLabel htmlFor="card-template-subtask">Subtasks {optionalLabel}</FieldLabel>
          {formValues.subtaskTitles.length > 0 && (
            <ul className="flex flex-col gap-1">
              {formValues.subtaskTitles.map((subtaskTitle, subtaskIndex) => (
                <li key={`${subtaskIndex}-${subtaskTitle}`} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{subtaskTitle}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove subtask ${subtaskTitle}`}
                    onClick={() => handleClickRemoveSubtask(subtaskIndex)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <Input
              id="card-template-subtask"
              value={newSubtaskTitle}
              onChange={(event) => setNewSubtaskTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleClickAddSubtask();
                }
              }}
              placeholder="Add a subtask, then press Enter"
              maxLength={MAX_CARD_TEMPLATE_SUBTASK_LENGTH}
            />
            <Button type="button" variant="outline" onClick={handleClickAddSubtask} disabled={!newSubtaskTitle.trim()}>
              <Plus aria-hidden />
              Add
            </Button>
          </div>
          <FieldDescription>
            Each becomes a subtask when you start a card from this template. The owner is picked then.
          </FieldDescription>
          <FieldError>{formErrors.subtasks}</FieldError>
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
