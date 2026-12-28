"use client";

import KanbanBoard from "@/components/kanban/kanban-board";
import { useNavigationGroups } from "@/hooks/use-navigation-groups";

/** Portal side of the board: supplies the pages this person can open, for the command palette. */
export default function PortalKanbanBoard() {
  const navigationGroups = useNavigationGroups();

  return <KanbanBoard navigationGroups={navigationGroups} />;
}
