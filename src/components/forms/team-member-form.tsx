"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import type { PortalRole } from "@/types/roles";
import type { TeamMemberFormValues } from "@/types/team";

const NOBODY_MANAGER_VALUE = "none";

type ManagerOption = {
  id: string;
  name: string;
};

type TeamMemberFormProps = {
  initialValues: TeamMemberFormValues;
  /** People in this business who can be picked as a manager (the person being edited is left out). */
  managerOptions: ManagerOption[];
  /** Saves the person; resolves to an error message, or null when saved. */
  onSubmit: (teamMemberFormValues: TeamMemberFormValues) => Promise<string | null>;
  onCancel: () => void;
};

/**
 * Admins edit one person in the current business. Admin isn't offered as a new role: it stays
 * with the software administrator, so only someone who already has it can keep it.
 */
export default function TeamMemberForm({ initialValues, managerOptions, onSubmit, onCancel }: TeamMemberFormProps) {
  const [formValues, setFormValues] = useState<TeamMemberFormValues>(initialValues);
  const [fullNameError, setFullNameError] = useState<string | null>(null);
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roleOptions: PortalRole[] =
    initialValues.role === "admin" ? ["admin", "department_head", "member"] : ["department_head", "member"];

  const hasChanges =
    formValues.fullName.trim() !== initialValues.fullName ||
    formValues.jobTitle.trim() !== initialValues.jobTitle ||
    formValues.reportsToId !== initialValues.reportsToId ||
    formValues.role !== initialValues.role;

  function updateFormValue<FieldName extends keyof TeamMemberFormValues>(
    fieldName: FieldName,
    fieldValue: TeamMemberFormValues[FieldName],
  ) {
    setFormValues((previousFormValues) => ({ ...previousFormValues, [fieldName]: fieldValue }));
    setSaveErrorMessage(null);
    if (fieldName === "fullName") {
      setFullNameError(null);
    }
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedFormValues: TeamMemberFormValues = {
      ...formValues,
      fullName: formValues.fullName.trim(),
      jobTitle: formValues.jobTitle.trim(),
    };
    if (!trimmedFormValues.fullName) {
      setFullNameError("Their name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      setSaveErrorMessage(await onSubmit(trimmedFormValues));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-4">
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(fullNameError)}>
          <FieldLabel htmlFor="team-member-full-name">Full name</FieldLabel>
          <Input
            id="team-member-full-name"
            value={formValues.fullName}
            onChange={(event) => updateFormValue("fullName", event.target.value)}
            aria-invalid={Boolean(fullNameError)}
          />
          <FieldError>{fullNameError}</FieldError>
        </Field>
        <Field>
          <FieldLabel htmlFor="team-member-job-title">Job title</FieldLabel>
          <Input
            id="team-member-job-title"
            value={formValues.jobTitle}
            onChange={(event) => updateFormValue("jobTitle", event.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="team-member-reports-to">Reports to</FieldLabel>
          <Select
            value={formValues.reportsToId || NOBODY_MANAGER_VALUE}
            onValueChange={(selectedManagerId) =>
              updateFormValue("reportsToId", selectedManagerId === NOBODY_MANAGER_VALUE ? "" : (selectedManagerId ?? ""))
            }
          >
            <SelectTrigger id="team-member-reports-to" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NOBODY_MANAGER_VALUE}>Nobody</SelectItem>
              {managerOptions.map((managerOption) => (
                <SelectItem key={managerOption.id} value={managerOption.id}>
                  {managerOption.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="team-member-role">Role in this business</FieldLabel>
          <Select
            value={formValues.role}
            onValueChange={(selectedRole) => {
              if (selectedRole) {
                updateFormValue("role", selectedRole as PortalRole);
              }
            }}
          >
            <SelectTrigger id="team-member-role" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {roleOptions.map((roleOption) => (
                <SelectItem key={roleOption} value={roleOption}>
                  {KANBAN_ROLE_DEFINITIONS[roleOption].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {saveErrorMessage && (
          <p role="alert" className="mr-auto text-sm text-destructive">
            {saveErrorMessage}
          </p>
        )}
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting || !hasChanges}>
          Save person
        </Button>
      </div>
    </form>
  );
}
