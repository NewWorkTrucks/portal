import { readKanbanTaskFilters } from "@/lib/kanban-filters";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { KanbanTaskFilters } from "@/types/kanban-filters";
import type { SavedBoardViewRow } from "@/types/live/rows";
import type { SavedBoardView } from "@/types/saved-view";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";
const SAVED_VIEW_COLUMNS = "id, name, filters";

function getSupabaseOrThrow() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  return supabase;
}

function toSavedBoardView(row: SavedBoardViewRow): SavedBoardView {
  return { id: row.id, name: row.name, filters: readKanbanTaskFilters(row.filters) };
}

/** The signed-in person's saved views (live mode), by name. RLS returns only their own. */
export async function getMySavedViews(): Promise<SavedBoardView[]> {
  const { data, error } = await getSupabaseOrThrow()
    .from("kanban_saved_views")
    .select(SAVED_VIEW_COLUMNS)
    .order("name");
  if (error) {
    throw error;
  }
  return (data as SavedBoardViewRow[]).map(toSavedBoardView);
}

/** Saves the current filters under a name for the signed-in person (live mode). */
export async function addSavedView(name: string, filters: KanbanTaskFilters): Promise<SavedBoardView> {
  const { data, error } = await getSupabaseOrThrow()
    .from("kanban_saved_views")
    .insert({ name, filters })
    .select(SAVED_VIEW_COLUMNS)
    .single();
  if (error) {
    throw error;
  }
  return toSavedBoardView(data as SavedBoardViewRow);
}

export async function renameSavedView(savedViewId: string, name: string): Promise<void> {
  const { error } = await getSupabaseOrThrow()
    .from("kanban_saved_views")
    .update({ name })
    .eq("id", savedViewId)
    .select("id")
    .single();
  if (error) {
    throw error;
  }
}

export async function deleteSavedView(savedViewId: string): Promise<void> {
  const { error } = await getSupabaseOrThrow().from("kanban_saved_views").delete().eq("id", savedViewId);
  if (error) {
    throw error;
  }
}
