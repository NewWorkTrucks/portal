"use client";

import { LogOut, ShieldCheck, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TwoFactorCodeFormProps = {
  submitLabel: string;
  cancelLabel: "Sign out" | "Cancel";
  /** Checks the code; resolves to an error message, or null when it worked. */
  onSubmit: (code: string) => Promise<string | null>;
  onCancel: () => void;
};

const CODE_PATTERN = /^\d{6}$/;

/** The 6-digit code from an authenticator app. Not tied to a page, so it can be reused anywhere. */
export default function TwoFactorCodeForm({ submitLabel, cancelLabel, onSubmit, onCancel }: TwoFactorCodeFormProps) {
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!CODE_PATTERN.test(code)) {
      setCodeError("Enter the 6-digit code.");
      return;
    }
    setIsSubmitting(true);
    setCodeError(null);
    try {
      setCodeError(await onSubmit(code));
    } finally {
      setIsSubmitting(false);
    }
  }

  const CancelIcon = cancelLabel === "Sign out" ? LogOut : X;

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-3">
      <Field data-invalid={Boolean(codeError)}>
        <FieldLabel htmlFor="two-factor-code">6-digit code</FieldLabel>
        <Input
          id="two-factor-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, ""));
            setCodeError(null);
          }}
          aria-invalid={Boolean(codeError)}
          autoFocus
        />
        <FieldError>{codeError}</FieldError>
      </Field>
      <Button type="submit" disabled={isSubmitting}>
        <ShieldCheck aria-hidden />
        {isSubmitting ? "Checking…" : submitLabel}
      </Button>
      <Button type="button" variant="ghost" onClick={onCancel}>
        <CancelIcon aria-hidden />
        {cancelLabel}
      </Button>
    </form>
  );
}
