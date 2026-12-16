import { callPortalApi } from "@/lib/portal-api";

/** The two connections a person can make in Settings, Connections. */
export type IntegrationKind = "google" | "readAi";

export type IntegrationStatus = {
  status: "connected" | "needs_reconnect" | "not_connected";
  email: string | null;
};

export type IntegrationStatuses = Record<IntegrationKind, IntegrationStatus>;

/** Which connections the signed-in person has. No tokens are returned. */
export async function getIntegrationStatuses(): Promise<IntegrationStatuses> {
  const response = await callPortalApi<{ google: IntegrationStatus; readAi: IntegrationStatus }>("/integrations/status");
  return { google: response.google, readAi: response.readAi };
}

/** The Google or Read AI sign-in page to send the person to. */
export async function startIntegrationConnection(kind: IntegrationKind): Promise<string> {
  const startPath = kind === "google" ? "/integrations/google/start" : "/integrations/read-ai/start";
  const response = await callPortalApi<{ url: string }>(startPath, { method: "POST" });
  return response.url;
}

export async function disconnectIntegration(kind: IntegrationKind): Promise<void> {
  const disconnectPath = kind === "google" ? "/integrations/google/disconnect" : "/integrations/read-ai/disconnect";
  await callPortalApi(disconnectPath, { method: "POST" });
}
