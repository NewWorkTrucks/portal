import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";

/** A call to the portal server that failed. The message is the server's plain-language explanation. */
export class PortalApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "PortalApiError";
    this.status = status;
  }
}

/**
 * Calls the Express server with the signed-in person's Supabase token. Throws a PortalApiError
 * with the server's message when it refuses.
 */
export async function callPortalApi<ResponseBody>(
  path: string,
  options: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<ResponseBody> {
  const apiBaseUrl = process.env.NEXT_PUBLIC_PORTAL_API_URL;
  if (!apiBaseUrl) {
    throw new PortalApiError(500, "The portal server isn't set up. Add NEXT_PUBLIC_PORTAL_API_URL to the client settings.");
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new PortalApiError(500, "Live mode isn't set up.");
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new PortalApiError(401, "Your sign-in has expired. Sign out and sign in again.");
  }

  const hasBody = options.body !== undefined;
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(hasBody && { "Content-Type": "application/json" }),
    },
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });
  const responseBody = (await response.json().catch(() => ({}))) as { error?: unknown };
  if (!response.ok) {
    const message = typeof responseBody.error === "string" ? responseBody.error : `The portal server answered ${response.status}.`;
    throw new PortalApiError(response.status, message);
  }
  return responseBody as ResponseBody;
}
