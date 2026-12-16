"use client";

import { CalendarDays, Link2Off, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { disconnectIntegration, getIntegrationStatuses, startIntegrationConnection, type IntegrationKind, type IntegrationStatuses } from "@/api/google-calendar";
import { useDataMode } from "@/components/data-mode-provider";
import SettingsSection from "@/components/settings/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getMockIntegrationStatuses, setMockIntegrationConnected } from "@/data/mock-calendar-events";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";

const INTEGRATION_TEXT: Record<IntegrationKind, { label: string; description: string }> = {
  google: {
    label: "Google Calendar",
    description: "Link a calendar event to a meeting to fill in its title, times, video link and guests.",
  },
  readAi: {
    label: "Read AI",
    description: "Show Read AI summaries, transcripts and recordings on your meetings.",
  },
};

/** Connections for the signed-in person, so their calendar and Read AI can fill in meetings. */
export default function ConnectionsSettingsSection() {
  const { dataMode } = useDataMode();
  const [statuses, setStatuses] = useState<IntegrationStatuses | null>(null);
  const [busyKind, setBusyKind] = useState<IntegrationKind | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    async function loadStatuses() {
      try {
        const loadedStatuses = dataMode === "mock" ? getMockIntegrationStatuses() : await getIntegrationStatuses();
        if (!isCancelled) {
          setStatuses(loadedStatuses);
        }
      } catch (loadError) {
        if (!isCancelled) {
          showRequestErrorToast(loadError, "load your connections");
        }
      }
    }
    void loadStatuses();

    // Google and Read AI send the person back here with the outcome in the address.
    const returnParams = new URLSearchParams(window.location.search);
    const returnedService = returnParams.get("google") ? "Google Calendar" : returnParams.get("readAi") ? "Read AI" : null;
    const returnOutcome = returnParams.get("google") ?? returnParams.get("readAi");
    if (returnedService && returnOutcome === "connected") {
      showSuccessToast(`${returnedService} is connected.`);
    } else if (returnedService && returnOutcome === "failed") {
      showRequestErrorToast(new Error(returnParams.get("message") ?? "The connection didn't finish."), `connect ${returnedService}`);
    }
    return () => {
      isCancelled = true;
    };
  }, [dataMode, reloadCount]);

  async function handleClickConnect(kind: IntegrationKind) {
    setBusyKind(kind);
    try {
      if (dataMode === "mock") {
        setMockIntegrationConnected(kind, true);
        setReloadCount((count) => count + 1);
        return;
      }
      const signInUrl = await startIntegrationConnection(kind);
      window.location.assign(signInUrl);
    } catch (connectError) {
      showRequestErrorToast(connectError, `connect ${INTEGRATION_TEXT[kind].label}`);
    } finally {
      setBusyKind(null);
    }
  }

  async function handleClickDisconnect(kind: IntegrationKind) {
    setBusyKind(kind);
    try {
      if (dataMode === "mock") {
        setMockIntegrationConnected(kind, false);
      } else {
        await disconnectIntegration(kind);
      }
      setReloadCount((count) => count + 1);
    } catch (disconnectError) {
      showRequestErrorToast(disconnectError, `disconnect ${INTEGRATION_TEXT[kind].label}`, "It's still connected.");
    } finally {
      setBusyKind(null);
    }
  }

  return (
    <SettingsSection title="Connections" description="Connect your own accounts. Each person connects their own; nobody can connect for you.">
      {statuses === null ? (
        <p className="text-sm text-muted-foreground">Loading your connections…</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-md border">
          {(["google", "readAi"] as IntegrationKind[]).map((kind) => {
            const status = statuses[kind];
            const isConnected = status.status === "connected";
            const needsReconnect = status.status === "needs_reconnect";
            const KindIcon = kind === "google" ? CalendarDays : Sparkles;
            return (
              <li key={kind} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex items-center gap-2 font-medium">
                    <KindIcon aria-hidden className="size-4" />
                    {INTEGRATION_TEXT[kind].label}
                  </span>
                  <span className="text-muted-foreground">{INTEGRATION_TEXT[kind].description}</span>
                  {isConnected && status.email && <span className="text-xs text-muted-foreground">Connected as {status.email}</span>}
                  {needsReconnect && (
                    <span className="text-xs text-destructive">Access has ended. Reconnect to keep using it.</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {isConnected && <Badge variant="secondary">Connected</Badge>}
                  {!isConnected && (
                    <Button size="sm" disabled={busyKind !== null} onClick={() => handleClickConnect(kind)}>
                      {needsReconnect ? "Reconnect" : "Connect"}
                    </Button>
                  )}
                  {(isConnected || needsReconnect) && (
                    <Button variant="outline" size="sm" disabled={busyKind !== null} onClick={() => handleClickDisconnect(kind)}>
                      <Link2Off aria-hidden />
                      Disconnect
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SettingsSection>
  );
}
