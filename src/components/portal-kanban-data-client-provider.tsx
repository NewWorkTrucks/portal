"use client";

import { type ReactNode, useMemo } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { KanbanDataClientProvider } from "@/components/kanban/kanban-data-client-provider";
import { useRecordActivity } from "@/hooks/use-record-activity";
import { createKanbanDataClient } from "@/lib/kanban-data-client";

type PortalKanbanDataClientProviderProps = {
  children: ReactNode;
};

/** Portal side of the Kanban data seam: builds the mock or live client for the current mode and person. */
export function PortalKanbanDataClientProvider({ children }: PortalKanbanDataClientProviderProps) {
  const { dataMode } = useDataMode();
  const { currentUser } = useCurrentUser();
  const recordActivity = useRecordActivity();

  const kanbanDataClient = useMemo(
    () => createKanbanDataClient(dataMode, currentUser.id, recordActivity),
    [dataMode, currentUser.id, recordActivity],
  );

  return <KanbanDataClientProvider value={kanbanDataClient}>{children}</KanbanDataClientProvider>;
}
