import type { GoogleCalendarErrorCode } from "@/types/google-calendar";

/** Carries only a code and a short message, never a token or Google's full response. */
export function createGoogleCalendarError(code: GoogleCalendarErrorCode, message: string) {
  return Object.assign(new Error(message), { code });
}

export function getErrorCode(error: unknown): string | null {
  return error instanceof Error && "code" in error && typeof error.code === "string" ? error.code : null;
}
