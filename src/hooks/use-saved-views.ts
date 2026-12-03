"use client";

import { useEffect, useState } from "react";
import {
  addSavedView as addSavedViewRequest,
  deleteSavedView as deleteSavedViewRequest,
  getMySavedViews,
  renameSavedView as renameSavedViewRequest,
} from "@/api/saved-views";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { getMockSavedViews, setMockSavedViews } from "@/data/mock-saved-views";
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
  const { currentUser } = useCurrentUser();
  const { dataMode } = useDataMode();

  const [loadState, setLoadState] = useState<SavedBoardViewsLoadState>({ status: "loading" });

  const isLiveMode = dataMode === "live";

  function updateSavedViews(getNextSavedViews: (savedViews: SavedBoardView[]) => SavedBoardView[]) {
    setLoadState((previousLoadState) =>
      previousLoadState.status === "ready"
        ? { status: "ready", savedViews: sortSavedViewsByName(getNextSavedViews(previousLoadState.savedViews)) }
        : previousLoadState,
    );
  }

  async function addSavedView(name: string, filters: KanbanTaskFilters) {
    const addedView = isLiveMode ? await addSavedViewRequest(name, filters) : { id: crypto.randomUUID(), name, filters };
    updateSavedViews((savedViews) => [...savedViews, addedView]);
  }

  async function renameSavedView(savedViewId: string, name: string) {
    if (isLiveMode) {
      await renameSavedViewRequest(savedViewId, name);
    }
    updateSavedViews((savedViews) =>
      savedViews.map((savedView) => (savedView.id === savedViewId ? { ...savedView, name } : savedView)),
    );
  }

  async function deleteSavedView(savedViewId: string) {
    if (isLiveMode) {
      await deleteSavedViewRequest(savedViewId);
    }
    updateSavedViews((savedViews) => savedViews.filter((savedView) => savedView.id !== savedViewId));
  }

  useEffect(() => {
    let isCancelled = false;
    async function loadSavedViews() {
      if (!isLiveMode) {
        setLoadState({ status: "ready", savedViews: sortSavedViewsByName(getMockSavedViews(currentUser.id)) });
        return;
      }
      try {
        const savedViews = await getMySavedViews();
        if (!isCancelled) {
          setLoadState({ status: "ready", savedViews });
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
  }, [isLiveMode, currentUser.id]);

  useEffect(() => {
    if (!isLiveMode && loadState.status === "ready") {
      setMockSavedViews(currentUser.id, loadState.savedViews);
    }
  }, [isLiveMode, loadState, currentUser.id]);

  return { loadState, addSavedView, renameSavedView, deleteSavedView };
}
