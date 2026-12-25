"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { KanbanDataClient } from "@/types/kanban-data-client";

const KanbanDataClientContext = createContext<KanbanDataClient | null>(null);

type KanbanDataClientProviderProps = {
  value: KanbanDataClient;
  children: ReactNode;
};

/** Supplies the portal's saved views, templates, receipts and ticket lookup to the Kanban board. */
export function KanbanDataClientProvider({ value, children }: KanbanDataClientProviderProps) {
  return <KanbanDataClientContext.Provider value={value}>{children}</KanbanDataClientContext.Provider>;
}

/** The portal data the Kanban board reads and writes outside its own card state. */
export function useKanbanDataClient(): KanbanDataClient {
  const kanbanDataClient = useContext(KanbanDataClientContext);

  if (!kanbanDataClient) {
    throw new Error("useKanbanDataClient must be used inside <KanbanDataClientProvider>.");
  }

  return kanbanDataClient;
}
