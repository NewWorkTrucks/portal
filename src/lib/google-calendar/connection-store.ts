import { createGoogleCalendarError } from "@/lib/google-calendar/errors";
import { decryptRefreshToken, encryptRefreshToken } from "@/lib/google-calendar/token-encryption";
import type { GoogleCalendarConfig } from "@/types/google-calendar";

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Server-only. Uses the secret key, which bypasses RLS. Every function takes a `userId`, which must
 * come from the verified session and never from the request.
 */
async function requestConnections(
  config: GoogleCalendarConfig,
  query: string,
  request: { method: string; prefer?: string; body?: unknown },
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${config.supabaseUrl}/rest/v1/google_calendar_connections?${query}`, {
      method: request.method,
      headers: {
        apikey: config.supabaseSecretKey,
        "Content-Type": "application/json",
        ...(request.prefer && { Prefer: request.prefer }),
      },
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw createGoogleCalendarError("google-calendar-storage-failed", "The database didn't respond.");
  }
  if (!response.ok) {
    const { code } = (await response.json().catch(() => ({}))) as { code?: string };
    throw createGoogleCalendarError(
      "google-calendar-storage-failed",
      `The database returned HTTP ${response.status}${code ? ` (${code})` : ""}.`,
    );
  }
  return response;
}

export async function saveRefreshToken(config: GoogleCalendarConfig, userId: string, refreshToken: string) {
  await requestConnections(config, "on_conflict=user_id", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=minimal",
    body: {
      user_id: userId,
      encrypted_refresh_token: encryptRefreshToken(refreshToken, userId, config.tokenKey),
      connected_at: new Date().toISOString(),
    },
  });
}

/** `refreshToken` is null when a connection is saved but can't be decrypted, so the person must reconnect. */
export async function findConnection(
  config: GoogleCalendarConfig,
  userId: string,
): Promise<{ refreshToken: string | null } | null> {
  const response = await requestConnections(
    config,
    `user_id=eq.${encodeURIComponent(userId)}&select=encrypted_refresh_token`,
    { method: "GET" },
  );
  return readConnection(config, userId, response);
}

/** Deletes the person's connection and returns what was deleted, so its access can be removed at Google. */
export async function deleteConnection(
  config: GoogleCalendarConfig,
  userId: string,
): Promise<{ refreshToken: string | null } | null> {
  const response = await requestConnections(
    config,
    `user_id=eq.${encodeURIComponent(userId)}&select=encrypted_refresh_token`,
    { method: "DELETE", prefer: "return=representation" },
  );
  return readConnection(config, userId, response);
}

async function readConnection(config: GoogleCalendarConfig, userId: string, response: Response) {
  const [connection] = (await response.json()) as { encrypted_refresh_token: string }[];
  return connection
    ? { refreshToken: decryptRefreshToken(connection.encrypted_refresh_token, userId, config.tokenKey) }
    : null;
}
