"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type UsernameFormProps = {
  /** The current username, or an empty string when none is set. */
  initialUsername: string;
  /** Saves the username; resolves to an error message, or null when it was saved. */
  onSubmit: (username: string) => Promise<string | null>;
};

// Mirrors the database check in profile_usernames: 3 to 30 characters, lowercase.
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

/** The username a person signs in with. Not tied to a page, so it can be reused anywhere. */
export default function UsernameForm({ initialUsername, onSubmit }: UsernameFormProps) {
  const [username, setUsername] = useState(initialUsername);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ isError: boolean; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmedUsername = username.trim().toLowerCase();
  const hasChanges = trimmedUsername !== initialUsername;

  function handleChangeUsername(nextUsername: string) {
    setUsername(nextUsername);
    setUsernameError(null);
    setSaveMessage(null);
  }

  async function handleSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!USERNAME_PATTERN.test(trimmedUsername)) {
      setUsernameError(
        "Use 3 to 30 characters: letters, numbers, dots, dashes or underscores, starting with a letter or number.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const errorMessage = await onSubmit(trimmedUsername);
      setSaveMessage(errorMessage ? { isError: true, text: errorMessage } : { isError: false, text: "Saved." });
      if (!errorMessage) {
        setUsername(trimmedUsername);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmitForm} noValidate className="flex flex-col gap-4">
      <Field data-invalid={Boolean(usernameError)}>
        <FieldLabel htmlFor="profile-username">Username</FieldLabel>
        <Input
          id="profile-username"
          value={username}
          onChange={(event) => handleChangeUsername(event.target.value)}
          aria-invalid={Boolean(usernameError)}
          autoComplete="username"
        />
        <FieldDescription>Sign in with this or your email, along with your password.</FieldDescription>
        <FieldError>{usernameError}</FieldError>
      </Field>

      <div className="flex items-center justify-end gap-3">
        {saveMessage && (
          <p role="status" className={saveMessage.isError ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
            {saveMessage.text}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting || !hasChanges}>
          Save username
        </Button>
      </div>
    </form>
  );
}
