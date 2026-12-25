"use client";

import { createContext, useContext } from "react";
import type { KanbanBoardContextValue } from "@/types/kanban";

/** Filled by MockKanbanBoardProvider or LiveKanbanBoardProvider, depending on data mode. */
export const KanbanBoardContext = createContext<KanbanBoardContextValue | null>(null);

export function useKanbanBoard(): KanbanBoardContextValue {
  const kanbanBoardContext = useContext(KanbanBoardContext);

  if (!kanbanBoardContext) {
    throw new Error("useKanbanBoard must be used inside the Kanban board data provider.");
  }

  return kanbanBoardContext;
}
