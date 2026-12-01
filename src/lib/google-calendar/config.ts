import type { GoogleCalendarConfig } from "@/types/google-calendar";

const TOKEN_KEY_BYTES = 32;

/** Server-only. The Google Calendar settings, or null when any is missing, so the portal works without them. */
export function getGoogleCalendarConfig(): GoogleCalendarConfig | null {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  const encodedTokenKey = process.env.GOOGLE_CALENDAR_TOKEN_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;
  if (!clientId || !clientSecret || !encodedTokenKey || !supabaseUrl || !supabaseSecretKey) {
    return null;
  }
  const tokenKey = Buffer.from(encodedTokenKey, "base64");
  if (tokenKey.length !== TOKEN_KEY_BYTES) {
    console.error("Google Calendar is off: GOOGLE_CALENDAR_TOKEN_KEY must be 32 bytes in base64.");
    return null;
  }
  return { clientId, clientSecret, tokenKey, supabaseUrl, supabaseSecretKey };
}
