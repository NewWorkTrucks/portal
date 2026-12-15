"use client";

import { LogIn } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type PasswordSignInFormProps = {
  /** Signs in with an email or username; resolves to an error message, or null when it worked. */
  onSubmit: (emailOrUsername: string, password: string) => Promise<string | null>;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Email or username and password sign-in (live mode). Accounts are created by an admin. */
export default function PasswordSignInForm({
  onSubmit,
}: PasswordSignInFormProps) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedLogin = login.trim().toLowerCase();
    const isLoginValid = trimmedLogin !== "" && (!trimmedLogin.includes("@") || EMAIL_PATTERN.test(trimmedLogin));
    setLoginError(isLoginValid ? null : "Enter your email or username.");
    setPasswordError(password ? null : "Enter your password.");
    if (!isLoginValid || !password) {
      return;
    }

    setIsSubmitting(true);
    setSignInError(null);
    try {
      const errorMessage = await onSubmit(trimmedLogin, password);
      if (errorMessage) {
        setSignInError(errorMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmitForm}
      noValidate
      className="flex flex-col gap-3"
    >
      <Field data-invalid={Boolean(loginError)}>
        <FieldLabel htmlFor="sign-in-login">Email or username</FieldLabel>
        <Input
          id="sign-in-login"
          autoComplete="username"
          value={login}
          onChange={(event) => {
            setLogin(event.target.value);
            setLoginError(null);
          }}
          aria-invalid={Boolean(loginError)}
          autoFocus
        />
        <FieldError>{loginError}</FieldError>
      </Field>
      <Field data-invalid={Boolean(passwordError)}>
        <FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
        <Input
          id="sign-in-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordError(null);
          }}
          aria-invalid={Boolean(passwordError)}
        />
        <FieldError>{passwordError}</FieldError>
      </Field>
      {signInError && (
        <p role="alert" className="text-sm text-destructive">
          {signInError}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        <LogIn aria-hidden />
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-xs text-muted-foreground">
        No account, or forgot your password? Ask your portal admin.
      </p>
    </form>
  );
}
