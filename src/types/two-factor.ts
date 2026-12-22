/** Where a session stands: needs the password, the code, first-time setup, or nothing more. */
export type TwoFactorStep = "password" | "code" | "setup" | "done";

export type TotpEnrollment = {
  factorId: string;
  /** The QR code as an image address. */
  qrCodeUrl: string;
  /** The same key as text, for typing into the app by hand. */
  secret: string;
};

/** What the person chose on the setup reminder, kept on their account. */
export type TwoFactorReminderChoice = {
  /** "Don't show again". */
  isHidden?: boolean;
  /** "Remind me later": the first day to ask again, as YYYY-MM-DD. */
  remindOn?: string;
};
