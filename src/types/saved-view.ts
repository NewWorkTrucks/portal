import type { KanbanTaskFilters } from "@/types/kanban-filters";

/** A person's saved board filters, applied again from the Views menu. Personal to each person. */
export type SavedBoardView = {
  id: string;
  name: string;
  filters: KanbanTaskFilters;
};

export type SavedBoardViewFormValues = {
  name: string;
};

export type SavedBoardViewsLoadState =
  | { status: "loading" }
  | { status: "ready"; savedViews: SavedBoardView[] }
  | { status: "error" };

export type SavedBoardViewsState = {
  loadState: SavedBoardViewsLoadState;
  addSavedView: (name: string, filters: KanbanTaskFilters) => Promise<void>;
  renameSavedView: (savedViewId: string, name: string) => Promise<void>;
  deleteSavedView: (savedViewId: string) => Promise<void>;
};
