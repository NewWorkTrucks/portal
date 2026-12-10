"use client";

import { type ChangeEvent, type FormEvent, useRef, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { REPORT_VALUE_GROUPS } from "@/constants/report-templates";
import RequestErrorNotice from "@/components/request-error-notice";
import { findUnknownPlaceholders } from "@/lib/report-template-preview";
import type { RequestErrorDescription } from "@/types/request-error";

type ReportTemplateDraft = {
  subject: string;
  body: string;
};

type ReportTemplateFormProps = {
  savedSubject: string;
  savedBody: string;
  /** False while the template is the default, so "Reset to default" has nothing to do. */
  isCustom: boolean;
  onDraftChange: (draft: ReportTemplateDraft) => void;
  /** Saves the draft; resolves to an error message, or null when saved. */
  onSave: (draft: ReportTemplateDraft) => Promise<RequestErrorDescription | null>;
  /** Puts the template back to the default; resolves to an error message, or null when reset. */
  onReset: () => Promise<RequestErrorDescription | null>;
};

/** A "{{" typed before the cursor, with whatever was typed after it, to match against the placeholders. */
const OPEN_PLACEHOLDER_PATTERN = /\{\{([^{}\s]*)$/;

function getAllPlaceholderNames(): string[] {
  return REPORT_VALUE_GROUPS.flatMap((group) => group.values.map((value) => value.name));
}

/** One template: subject and body, with buttons and typed "{{" that insert placeholders. Saving checks every placeholder. */
export default function ReportTemplateForm({
  savedSubject,
  savedBody,
  isCustom,
  onDraftChange,
  onSave,
  onReset,
}: ReportTemplateFormProps) {
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [subject, setSubject] = useState(savedSubject);
  const [body, setBody] = useState(savedBody);
  const [autocompleteQuery, setAutocompleteQuery] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<RequestErrorDescription | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const unknownPlaceholders = findUnknownPlaceholders(`${subject}\n${body}`);
  const hasChanges = subject !== savedSubject || body !== savedBody;
  const autocompleteOptions =
    autocompleteQuery === null
      ? []
      : getAllPlaceholderNames().filter((name) => name.toLowerCase().includes(autocompleteQuery.toLowerCase())).slice(0, 8);

  function updateDraft(nextSubject: string, nextBody: string) {
    setSubject(nextSubject);
    setBody(nextBody);
    onDraftChange({ subject: nextSubject, body: nextBody });
    setErrorMessage(null);
    setStatusMessage(null);
  }

  function handleChangeSubject(event: ChangeEvent<HTMLInputElement>) {
    updateDraft(event.target.value, body);
  }

  function handleChangeBody(event: ChangeEvent<HTMLTextAreaElement>) {
    const nextBody = event.target.value;
    updateDraft(subject, nextBody);
    const textBeforeCursor = nextBody.slice(0, event.target.selectionStart ?? nextBody.length);
    const openPlaceholder = textBeforeCursor.match(OPEN_PLACEHOLDER_PATTERN);
    setAutocompleteQuery(openPlaceholder ? (openPlaceholder[1] ?? "") : null);
  }

  /** Drops a placeholder where the cursor is, replacing an open "{{" if one is being typed. */
  function insertPlaceholder(placeholderName: string) {
    const textarea = bodyTextareaRef.current;
    const cursorPosition = textarea?.selectionStart ?? body.length;
    const textBeforeCursor = body.slice(0, cursorPosition);
    const openPlaceholder = textBeforeCursor.match(OPEN_PLACEHOLDER_PATTERN);
    const insertStart = openPlaceholder ? cursorPosition - (openPlaceholder[0]?.length ?? 0) : cursorPosition;
    const inserted = `{{${placeholderName}}}`;
    const nextBody = body.slice(0, insertStart) + inserted + body.slice(cursorPosition);
    updateDraft(subject, nextBody);
    setAutocompleteQuery(null);
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(insertStart + inserted.length, insertStart + inserted.length);
    });
  }

  function handleClickInsertPlaceholder(placeholderName: string) {
    insertPlaceholder(placeholderName);
  }

  function handleClickAutocompleteOption(placeholderName: string) {
    insertPlaceholder(placeholderName);
  }

  function handleClickResetDraft() {
    setSubject(savedSubject);
    setBody(savedBody);
    onDraftChange({ subject: savedSubject, body: savedBody });
    setAutocompleteQuery(null);
    setErrorMessage(null);
    setStatusMessage(null);
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (unknownPlaceholders.length > 0) {
      setErrorMessage({
        title: "This template uses a value that doesn't exist",
        description: `{{${unknownPlaceholders[0]}}} isn't a known value. Pick one from the list, or remove it, then save again.`,
        technicalDetails: `unknown placeholder: ${unknownPlaceholders[0]}`,
      });
      return;
    }
    if (subject.trim() === "" || body.trim() === "") {
      setErrorMessage({
        title: "The template is missing text",
        description: "The subject and the body both need text before it can be saved.",
        technicalDetails: "subject or body is empty",
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const saveError = await onSave({ subject, body });
      setErrorMessage(saveError);
      setStatusMessage(saveError ? null : "Saved. Emails sent from now on use this version.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleClickResetToDefault() {
    setIsSubmitting(true);
    try {
      const resetError = await onReset();
      setErrorMessage(resetError);
      setStatusMessage(resetError ? null : "Back to the default template.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-3">
        {errorMessage && <RequestErrorNotice error={errorMessage} className="mr-auto w-full sm:w-auto" />}
        {statusMessage && (
          <p role="status" className="mr-auto text-sm text-muted-foreground">
            {statusMessage}
          </p>
        )}
        <Button type="button" variant="outline" onClick={handleClickResetDraft} disabled={isSubmitting || !hasChanges}>
          Discard changes
        </Button>
        <Button type="button" variant="outline" onClick={handleClickResetToDefault} disabled={isSubmitting || !isCustom}>
          <RotateCcw aria-hidden="true" />
          Reset to default
        </Button>
        <Button type="submit" disabled={isSubmitting || !hasChanges}>
          <Save aria-hidden="true" />
          Save template
        </Button>
      </div>

      <FieldGroup className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="report-template-subject">Subject</FieldLabel>
          <Input id="report-template-subject" value={subject} onChange={handleChangeSubject} />
        </Field>

        <Field>
          <FieldLabel>Insert a value</FieldLabel>
          <div className="flex flex-col gap-2">
            {REPORT_VALUE_GROUPS.map((valueGroup) => (
              <div key={valueGroup.groupName} className="flex flex-wrap items-center gap-1.5">
                <span className="w-full text-xs text-muted-foreground">{valueGroup.groupName}</span>
                {valueGroup.values.map((value) => (
                  <Button
                    key={value.name}
                    type="button"
                    variant="outline"
                    size="sm"
                    title={`{{${value.name}}}`}
                    onClick={() => handleClickInsertPlaceholder(value.name)}
                  >
                    {value.label}
                  </Button>
                ))}
              </div>
            ))}
          </div>
        </Field>

        <Field>
          <FieldLabel htmlFor="report-template-body">Body</FieldLabel>
          <Textarea
            id="report-template-body"
            ref={bodyTextareaRef}
            rows={16}
            value={body}
            onChange={handleChangeBody}
            className="font-mono text-sm leading-relaxed"
          />
          {autocompleteOptions.length > 0 && (
            <div role="listbox" aria-label="Matching values" className="flex flex-col rounded-md border bg-popover p-1">
              {autocompleteOptions.map((optionName) => (
                <button
                  key={optionName}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => handleClickAutocompleteOption(optionName)}
                  className="rounded-sm px-2 py-1 text-left font-mono text-sm hover:bg-accent"
                >
                  {`{{${optionName}}}`}
                </button>
              ))}
            </div>
          )}
          {unknownPlaceholders.length > 0 && (
            <p className="text-sm text-destructive">
              Unknown value: {`{{${unknownPlaceholders[0]}}}`}. Pick one from the list or remove it before saving.
            </p>
          )}
        </Field>
      </FieldGroup>
    </form>
  );
}
