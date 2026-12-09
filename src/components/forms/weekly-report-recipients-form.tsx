"use client";

import { type FormEvent, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidEmailAddress } from "@/lib/weekly-reports";
import type { WeeklyReportRecipient } from "@/types/weekly-reports";

type RecipientRow = {
  rowKey: string;
  name: string;
  email: string;
};

type WeeklyReportRecipientsFormProps = {
  initialRecipients: WeeklyReportRecipient[];
  /** Saves the whole list; resolves to an error message, or null when saved. */
  onSubmit: (recipients: WeeklyReportRecipient[]) => Promise<string | null>;
};

function createRecipientRows(recipients: WeeklyReportRecipient[]): RecipientRow[] {
  return recipients.map((recipient) => ({
    rowKey: crypto.randomUUID(),
    name: recipient.name,
    email: recipient.email,
  }));
}

/** Compares lists by what would be saved, so spaces and capitals in an email don't count as a change. */
function serializeRecipients(recipients: { name: string; email: string }[]): string {
  return JSON.stringify(recipients.map((recipient) => [recipient.name.trim(), recipient.email.trim().toLowerCase()]));
}

function getValidationMessage(recipientRows: RecipientRow[]): string | null {
  if (recipientRows.some((recipientRow) => recipientRow.name.trim() === "" || recipientRow.email.trim() === "")) {
    return "Each recipient needs a name and an email address. Fill in the blank row or remove it.";
  }
  if (recipientRows.some((recipientRow) => !isValidEmailAddress(recipientRow.email))) {
    return "One of the email addresses doesn't look right. Check it for a missing @ or a missing domain.";
  }
  const emailAddresses = recipientRows.map((recipientRow) => recipientRow.email.trim().toLowerCase());
  if (new Set(emailAddresses).size !== emailAddresses.length) {
    return "The same email address is listed twice. Remove one of them.";
  }
  return null;
}

/** The people who get the combined leadership email. Admins only; one Save replaces the whole list. */
export default function WeeklyReportRecipientsForm({ initialRecipients, onSubmit }: WeeklyReportRecipientsFormProps) {
  const [recipientRows, setRecipientRows] = useState<RecipientRow[]>(() => createRecipientRows(initialRecipients));
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [saveStatusMessage, setSaveStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasChanges = serializeRecipients(recipientRows) !== serializeRecipients(initialRecipients);

  function handleChangeRecipientField(rowKey: string, fieldName: "name" | "email", fieldValue: string) {
    setRecipientRows((previousRows) =>
      previousRows.map((recipientRow) =>
        recipientRow.rowKey === rowKey ? { ...recipientRow, [fieldName]: fieldValue } : recipientRow,
      ),
    );
    setSaveErrorMessage(null);
    setSaveStatusMessage(null);
  }

  function handleClickAddRecipient() {
    setRecipientRows((previousRows) => [...previousRows, { rowKey: crypto.randomUUID(), name: "", email: "" }]);
    setSaveStatusMessage(null);
  }

  function handleClickRemoveRecipient(rowKey: string) {
    setRecipientRows((previousRows) => previousRows.filter((recipientRow) => recipientRow.rowKey !== rowKey));
    setSaveErrorMessage(null);
    setSaveStatusMessage(null);
  }

  function handleClickDiscardChanges() {
    setRecipientRows(createRecipientRows(initialRecipients));
    setSaveErrorMessage(null);
    setSaveStatusMessage(null);
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationMessage = getValidationMessage(recipientRows);
    if (validationMessage) {
      setSaveErrorMessage(validationMessage);
      setSaveStatusMessage(null);
      return;
    }
    setIsSubmitting(true);
    try {
      const recipientsToSave = recipientRows.map((recipientRow) => ({
        name: recipientRow.name.trim(),
        email: recipientRow.email.trim().toLowerCase(),
      }));
      const errorMessage = await onSubmit(recipientsToSave);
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
          Save recipients
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {recipientRows.length === 0 && (
          <p className="text-sm text-muted-foreground">No one yet. Add the people who get the leadership summary.</p>
        )}
        {recipientRows.map((recipientRow) => (
          <div key={recipientRow.rowKey} className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Recipient name"
              placeholder="Name"
              value={recipientRow.name}
              onChange={(event) => handleChangeRecipientField(recipientRow.rowKey, "name", event.target.value)}
              className="min-w-40 flex-1"
            />
            <Input
              aria-label="Recipient email"
              placeholder="name@company.com"
              type="email"
              value={recipientRow.email}
              onChange={(event) => handleChangeRecipientField(recipientRow.rowKey, "email", event.target.value)}
              className="min-w-56 flex-[2]"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove recipient"
              onClick={() => handleClickRemoveRecipient(recipientRow.rowKey)}
              disabled={isSubmitting}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        ))}
        <div>
          <Button type="button" variant="outline" onClick={handleClickAddRecipient} disabled={isSubmitting}>
            <Plus aria-hidden="true" />
            Add recipient
          </Button>
        </div>
      </div>
    </form>
  );
}
