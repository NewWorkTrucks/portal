"use client";

import { type FormEvent, useState } from "react";
import RichNoteEditor from "@/components/rich-note-editor";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import UpdateFilesField from "@/components/update-files-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { KANBAN_DAILY_UPDATE_HEALTH_OPTIONS } from "@/constants/kanban-stages";
import { getNoteLengthError } from "@/lib/rich-note";
import type { KanbanDailyUpdate, KanbanDailyUpdateHealth } from "@/types/kanban-stages";
import KanbanDraftBanner from "@/components/kanban/kanban-draft-banner";
import { useTicketDraft } from "@/hooks/use-ticket-draft";
import type { Mentionable } from "@/types/mention";
import type { TicketDraftSaveResult } from "@/types/ticket-draft";

type KanbanDailyUpdateFormProps = {
  mentionables: Mentionable[];
  onSubmit: (values: KanbanDailyUpdate, files: File[]) => TicketDraftSaveResult | Promise<TicketDraftSaveResult>;
  /** The card whose draft this form keeps. Without it nothing is drafted. */
  draftTaskId?: string;
  /** Shows "Add files". Only the card owner, department heads and admins can attach files (E1-4). */
  canAttachFiles?: boolean;
  onCancel?: () => void;
};

type KanbanDailyUpdateErrors = Partial<Record<"progress" | "nextSteps" | "issues", string>>;

/** E2-3: the workday update for a card in Working on It, so someone else could take it over. */
export default function KanbanDailyUpdateForm({
  mentionables,
  onSubmit,
  draftTaskId,
  canAttachFiles = false,
  onCancel,
}: KanbanDailyUpdateFormProps) {
  const [formValues, setFormValues] = useState<KanbanDailyUpdate>({
    progress: "",
    health: "on-track",
    nextSteps: "",
    issues: "",
  });
  const [formErrors, setFormErrors] = useState<KanbanDailyUpdateErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  // Changes when a draft is restored, so the editors start again with that text.
  const [restoreCount, setRestoreCount] = useState(0);
  function restoreFormValue(fieldName: "progress" | "nextSteps" | "issues", restoredText: string) {
    setFormValues((previousValues) => ({ ...previousValues, [fieldName]: restoredText }));
    setFormErrors((previousErrors) => ({ ...previousErrors, [fieldName]: undefined }));
    setRestoreCount((currentCount) => currentCount + 1);
  }
  const progressDraft = useTicketDraft(draftTaskId, "daily-progress", formValues.progress, (progress) =>
    restoreFormValue("progress", progress),
  );
  const nextStepsDraft = useTicketDraft(draftTaskId, "daily-next-steps", formValues.nextSteps, (nextSteps) =>
    restoreFormValue("nextSteps", nextSteps),
  );
  const issuesDraft = useTicketDraft(draftTaskId, "daily-issues", formValues.issues, (issues) =>
    restoreFormValue("issues", issues),
  );
  const fieldDrafts = [progressDraft, nextStepsDraft, issuesDraft];

  function updateFormValue<FieldName extends keyof KanbanDailyUpdate>(
    fieldName: FieldName,
    fieldValue: KanbanDailyUpdate[FieldName],
  ) {
    setFormValues((previousValues) => ({ ...previousValues, [fieldName]: fieldValue }));
    setFormErrors((previousErrors) => ({ ...previousErrors, [fieldName]: undefined }));
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationErrors: KanbanDailyUpdateErrors = {};
    if (!formValues.progress.trim()) {
      validationErrors.progress = "Describe today's progress, or why there was none.";
    }
    if (!formValues.nextSteps.trim()) {
      validationErrors.nextSteps = "List the next steps.";
    }
    for (const fieldName of ["progress", "nextSteps", "issues"] as const) {
      const fieldLengthError = getNoteLengthError(formValues[fieldName]);
      if (fieldLengthError) {
        validationErrors[fieldName] = fieldLengthError;
      }
    }
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const saveResult = await onSubmit({
        ...formValues,
        progress: formValues.progress.trim(),
        nextSteps: formValues.nextSteps.trim(),
        issues: formValues.issues.trim(),
      }, files);
      if (saveResult !== false) {
        fieldDrafts.forEach((fieldDraft) => fieldDraft.discard());
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-6">
      {fieldDrafts.some((fieldDraft) => fieldDraft.savedDraft !== null) && (
        <KanbanDraftBanner
          onClickRestore={() => fieldDrafts.forEach((fieldDraft) => fieldDraft.restore())}
          onClickDiscard={() => fieldDrafts.forEach((fieldDraft) => fieldDraft.declineDraft())}
        />
      )}

      <FieldGroup>
        <Field data-invalid={Boolean(formErrors.progress)}>
          <FieldLabel htmlFor="kanban-daily-update-progress">Progress</FieldLabel>
          <RichNoteEditor
            key={restoreCount}
            id="kanban-daily-update-progress"
            value={formValues.progress}
            onChange={(fieldValue) => updateFormValue("progress", fieldValue)}
            mentionables={mentionables}
            placeholder="e.g. Finished the column components; drag-and-drop still in progress."
            aria-invalid={Boolean(formErrors.progress)}
            rows={3}
            autoFocus
          />
          <FieldDescription>If you couldn&rsquo;t work on it today, say why.</FieldDescription>
          <FieldError>{formErrors.progress}</FieldError>
        </Field>

        <Field>
          <FieldLabel htmlFor="kanban-daily-update-health">Status</FieldLabel>
          <Select
            items={KANBAN_DAILY_UPDATE_HEALTH_OPTIONS}
            value={formValues.health}
            onValueChange={(health) =>
              health && updateFormValue("health", health as KanbanDailyUpdateHealth)
            }
          >
            <SelectTrigger id="kanban-daily-update-health" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KANBAN_DAILY_UPDATE_HEALTH_OPTIONS.map((healthOption) => (
                <SelectItem key={healthOption.value} value={healthOption.value}>
                  {healthOption.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field data-invalid={Boolean(formErrors.nextSteps)}>
          <FieldLabel htmlFor="kanban-daily-update-next">Next steps</FieldLabel>
          <RichNoteEditor
            key={restoreCount}
            id="kanban-daily-update-next"
            value={formValues.nextSteps}
            onChange={(fieldValue) => updateFormValue("nextSteps", fieldValue)}
            mentionables={mentionables}
            placeholder="e.g. Enforce required notes before moving between columns."
            aria-invalid={Boolean(formErrors.nextSteps)}
            rows={2}
          />
          <FieldError>{formErrors.nextSteps}</FieldError>
        </Field>

        <Field data-invalid={Boolean(formErrors.issues)}>
          <FieldLabel htmlFor="kanban-daily-update-issues">Issues (optional)</FieldLabel>
          <RichNoteEditor
            key={restoreCount}
            id="kanban-daily-update-issues"
            value={formValues.issues}
            onChange={(fieldValue) => updateFormValue("issues", fieldValue)}
            mentionables={mentionables}
            placeholder="Blockers or dependencies. Leave empty if none."
            aria-invalid={Boolean(formErrors.issues)}
            rows={2}
          />
          <FieldError>{formErrors.issues}</FieldError>
        </Field>
      </FieldGroup>

      {canAttachFiles && (
        <Field>
          <FieldLabel>Files (optional)</FieldLabel>
          <UpdateFilesField files={files} onChangeFiles={setFiles} disabled={isSubmitting} />
        </Field>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          Post update
        </Button>
      </div>
    </form>
  );
}
