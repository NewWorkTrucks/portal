"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { KanbanIdentity } from "@/types/kanban-identity";

const KanbanIdentityContext = createContext<KanbanIdentity | null>(null);

type KanbanIdentityProviderProps = {
  value: KanbanIdentity;
  children: ReactNode;
};

/** Supplies who the Kanban board acts as. The portal fills it in from its current-user provider. */
export function KanbanIdentityProvider({ value, children }: KanbanIdentityProviderProps) {
  return <KanbanIdentityContext.Provider value={value}>{children}</KanbanIdentityContext.Provider>;
}

/** Who the Kanban board acts as, plus its businesses and permissions. */
export function useKanbanIdentity(): KanbanIdentity {
  const kanbanIdentity = useContext(KanbanIdentityContext);

  if (!kanbanIdentity) {
    throw new Error("useKanbanIdentity must be used inside <KanbanIdentityProvider>.");
  }

  return kanbanIdentity;
}
