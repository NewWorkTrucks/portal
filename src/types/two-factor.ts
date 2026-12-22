/** Where a session stands: needs the password, the code, first-time setup, or nothing more. */
export type TwoFactorStep = "password" | "code" | "setup" | "done";

export type TotpEnrollment = {
  factorId: string;
  /** The QR code as an image address. */
  qrCodeUrl: string;
  /** The same key as text, for typing into the app by hand. */
  secret: string;
};
