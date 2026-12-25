"use client";

import { type ReactNode, useMemo } from "react";
import { useCurrentUser } from "@/components/current-user-provider";
import { KanbanIdentityProvider } from "@/components/kanban/kanban-identity-provider";
import { useBoardBusinesses } from "@/hooks/use-board-businesses";
import type { KanbanIdentity } from "@/types/kanban-identity";

type PortalKanbanIdentityProviderProps = {
  children: ReactNode;
};

/** Portal side of the Kanban seam: passes the portal's current user and businesses into the board. */
export function PortalKanbanIdentityProvider({ children }: PortalKanbanIdentityProviderProps) {
  const {
    teamMembers,
    signedInUser,
    currentUser,
    isSimulatingUser,
    availableBusinesses,
    currentBusiness,
    selectBusiness,
    hasPermission,
  } = useCurrentUser();
  const boardBusinesses = useBoardBusinesses();

  const kanbanIdentity: KanbanIdentity = useMemo(
    () => ({
      teamMembers,
      signedInUser,
      currentUser,
      isSimulatingUser,
      availableBusinesses,
      boardBusinesses,
      currentBusiness,
      selectBusiness,
      hasPermission,
    }),
    [
      teamMembers,
      signedInUser,
      currentUser,
      isSimulatingUser,
      availableBusinesses,
      boardBusinesses,
      currentBusiness,
      selectBusiness,
      hasPermission,
    ],
  );

  return <KanbanIdentityProvider value={kanbanIdentity}>{children}</KanbanIdentityProvider>;
}
