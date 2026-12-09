"use client";

import { type FormEvent, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COMPANY_EMAIL_DOMAINS, WEEKLY_REPORT_TEST_KIND_OPTIONS } from "@/constants/weekly-reports";
import { isCompanyEmailAddress, isValidEmailAddress } from "@/lib/weekly-reports";
import type { WeeklyReportTestKind, WeeklyReportTestValues } from "@/types/weekly-reports";

type PersonOption = {
  id: string;
  name: string;
};

type WeeklyReportTestFormProps = {
  personOptions: PersonOption[];
  /** Pre-fills the address with the signed-in person's own email, so "send to me" is one click. */
  defaultToEmail: string;
  /** Queues the test; resolves to an error message, or null when queued. */
  onSubmit: (testValues: WeeklyReportTestValues) => Promise<string | null>;
};

/** Sends one weekly email as a test, to a company address only. The test is marked [Test] and logged. */
export default function WeeklyReportTestForm({ personOptions, defaultToEmail, onSubmit }: WeeklyReportTestFormProps) {
  const [selectedKind, setSelectedKind] = useState<WeeklyReportTestKind>("accomplishments");
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(personOptions[0]?.id ?? null);
  const [toEmail, setToEmail] = useState(defaultToEmail);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedKindOption = WEEKLY_REPORT_TEST_KIND_OPTIONS.find((kindOption) => kindOption.value === selectedKind);
  const isPersonNeeded = selectedKindOption?.isForPerson ?? false;
  const companyDomainList = COMPANY_EMAIL_DOMAINS.map((domain) => `@${domain}`).join(", ");

  function getValidationMessage(): string | null {
    if (isPersonNeeded && !selectedPersonId) {
      return "Choose whose email to test.";
    }
    if (!isValidEmailAddress(toEmail)) {
      return "Enter the address to send the test to, like name@newworktrucks.com.";
    }
    if (!isCompanyEmailAddress(toEmail)) {
      return `Test emails can only go to a company address: ${companyDomainList}.`;
    }
    return null;
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationMessage = getValidationMessage();
    if (validationMessage) {
      setErrorMessage(validationMessage);
      setStatusMessage(null);
      return;
    }
    setIsSubmitting(true);
    try {
      const errorFromSave = await onSubmit({
        kind: selectedKind,
        personId: isPersonNeeded ? selectedPersonId : null,
        toEmail: toEmail.trim().toLowerCase(),
      });
      setErrorMessage(errorFromSave);
      setStatusMessage(errorFromSave ? null : `Test queued. It goes to ${toEmail.trim()} within a minute or two.`);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-4">
      <FieldGroup className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="weekly-report-test-kind">Which email</FieldLabel>
          <Select value={selectedKind} onValueChange={(value) => value && setSelectedKind(value as WeeklyReportTestKind)}>
            <SelectTrigger id="weekly-report-test-kind" className="w-full sm:w-80">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WEEKLY_REPORT_TEST_KIND_OPTIONS.map((kindOption) => (
                <SelectItem key={kindOption.value} value={kindOption.value}>
                  {kindOption.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {isPersonNeeded && (
          <Field>
            <FieldLabel htmlFor="weekly-report-test-person">Whose email</FieldLabel>
            <Select value={selectedPersonId} onValueChange={(value) => setSelectedPersonId(value)}>
              <SelectTrigger id="weekly-report-test-person" className="w-full sm:w-80">
                <SelectValue placeholder="Choose a person" />
              </SelectTrigger>
              <SelectContent>
                {personOptions.map((personOption) => (
                  <SelectItem key={personOption.id} value={personOption.id}>
                    {personOption.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="weekly-report-test-to">Send the test to</FieldLabel>
          <FieldDescription>Company addresses only: {companyDomainList}.</FieldDescription>
          <Input
            id="weekly-report-test-to"
            type="email"
            value={toEmail}
            onChange={(event) => setToEmail(event.target.value)}
            className="w-full sm:w-80"
          />
        </Field>
      </FieldGroup>

      <div className="flex flex-wrap items-center gap-3">
        {errorMessage && (
          <p role="alert" className="mr-auto text-sm text-destructive">
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p role="status" className="mr-auto text-sm text-muted-foreground">
            {statusMessage}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting}>
          <Send aria-hidden="true" />
          Send test email
        </Button>
      </div>
    </form>
  );
}
