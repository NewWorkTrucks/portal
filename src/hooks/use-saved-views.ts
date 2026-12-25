"use client";

import { useEffect, useState } from "react";
import { useKanbanDataClient } from "@/components/kanban/kanban-data-client-provider";
import { showRequestErrorToast } from "@/lib/toast";
import type { KanbanTaskFilters } from "@/types/kanban-filters";
import type { SavedBoardView, SavedBoardViewsLoadState, SavedBoardViewsState } from "@/types/saved-view";

function sortSavedViewsByName(savedViews: SavedBoardView[]): SavedBoardView[] {
  return [...savedViews].sort((firstView, secondView) =>
    firstView.name.localeCompare(secondView.name, undefined, { sensitivity: "base" }),
  );
}

/**
 * The signed-in person's saved board filters. Live mode keeps them on the account; sample data
 * keeps them for this tab only. Changes throw, so the caller can keep a form open on failure.
 */
export function useSavedViews(): SavedBoardViewsState {
  const { savedViews: savedViewsClient } = useKanbanDataClient();

  const [loadState, setLoadState] = useState<SavedBoardViewsLoadState>({ status: "loading" });

  function updateSavedViews(getNextSavedViews: (savedViews: SavedBoardView[]) => SavedBoardView[]) {
    setLoadState((previousLoadState) =>
      previousLoadState.status === "ready"
        ? { status: "ready", savedViews: sortSavedViewsByName(getNextSavedViews(previousLoadState.savedViews)) }
        : previousLoadState,
    );
  }

  async function addSavedView(name: string, filters: KanbanTaskFilters) {
    const addedView = await savedViewsClient.addSavedView(name, filters);
    updateSavedViews((savedViews) => [...savedViews, addedView]);
  }

  async function renameSavedView(savedViewId: string, name: string) {
    await savedViewsClient.renameSavedView(savedViewId, name);
    updateSavedViews((savedViews) =>
      savedViews.map((savedView) => (savedView.id === savedViewId ? { ...savedView, name } : savedView)),
    );
  }

  async function deleteSavedView(savedViewId: string) {
    await savedViewsClient.deleteSavedView(savedViewId);
    updateSavedViews((savedViews) => savedViews.filter((savedView) => savedView.id !== savedViewId));
  }

  useEffect(() => {
    let isCancelled = false;
    async function loadSavedViews() {
      try {
        const savedViews = await savedViewsClient.listSavedViews();
        if (!isCancelled) {
          setLoadState({ status: "ready", savedViews: sortSavedViewsByName(savedViews) });
        }
      } catch (loadError) {
        if (!isCancelled) {
          setLoadState({ status: "error" });
          showRequestErrorToast(loadError, "load your saved views", "The board itself still works.");
        }
      }
    }
    void loadSavedViews();
    return () => {
      isCancelled = true;
    };
  }, [savedViewsClient]);

  return { loadState, addSavedView, renameSavedView, deleteSavedView };
}
