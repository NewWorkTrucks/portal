"use client";

import { Bookmark, BookmarkCheck, BookmarkPlus, ChevronDown, Settings2 } from "lucide-react";
import { useMemo, useState } from "react";
import SavedViewForm from "@/components/forms/saved-view-form";
import KanbanSavedViewsDialog from "@/components/kanban/kanban-saved-views-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSavedViews } from "@/hooks/use-saved-views";
import {
  areKanbanTaskFiltersEqual,
  countActiveKanbanTaskFilters,
  describeKanbanTaskFilters,
} from "@/lib/kanban-filters";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { KanbanTaskFilters } from "@/types/kanban-filters";
import type { SavedBoardViewFormValues } from "@/types/saved-view";

// Matches the database's limit, so the menu explains it before a save is refused.
const MAX_SAVED_VIEWS = 50;

type KanbanSavedViewsMenuProps = {
  filters: KanbanTaskFilters;
  onApplyFilters: (filters: KanbanTaskFilters) => void;
};

/** The Views menu on the board's filter bar: apply, save, rename and delete personal saved filters. */
export default function KanbanSavedViewsMenu({ filters, onApplyFilters }: KanbanSavedViewsMenuProps) {
  const { loadState, addSavedView, renameSavedView, deleteSavedView } = useSavedViews();

  const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);

  const savedViews = useMemo(() => (loadState.status === "ready" ? loadState.savedViews : []), [loadState]);
  const appliedView = useMemo(
    () =>
      countActiveKanbanTaskFilters(filters) === 0
        ? null
        : (savedViews.find((savedView) => areKanbanTaskFiltersEqual(savedView.filters, filters)) ?? null),
    [savedViews, filters],
  );

  const hasActiveFilters = countActiveKanbanTaskFilters(filters) > 0;
  const isAtSavedViewLimit = savedViews.length >= MAX_SAVED_VIEWS;
  const canSaveCurrentFilters = loadState.status === "ready" && hasActiveFilters && !appliedView && !isAtSavedViewLimit;

  function getSaveItemHint(): string | null {
    if (!hasActiveFilters) {
      return "Filter the board first";
    }
    if (appliedView) {
      return `Already saved as "${appliedView.name}"`;
    }
    if (isAtSavedViewLimit) {
      return `You have ${MAX_SAVED_VIEWS}. Delete one to save another`;
    }
    return null;
  }

  async function handleSubmitSaveView({ name }: SavedBoardViewFormValues) {
    try {
      await addSavedView(name, filters);
      setIsSaveDialogOpen(false);
      showSuccessToast(`Saved "${name}"`, { description: "Find it in the Views menu." });
    } catch (saveError) {
      showRequestErrorToast(saveError, "save the view", "Your filters are still applied.");
    }
  }

  const saveItemHint = getSaveItemHint();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline" className={cn(appliedView && "border-primary/50 bg-primary/5")} />}
        >
          {appliedView ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}
          <span className="max-w-40 truncate">{appliedView ? appliedView.name : "Views"}</span>
          <ChevronDown aria-hidden className="text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Your saved views</DropdownMenuLabel>
            {loadState.status === "loading" && (
              <DropdownMenuItem disabled>
                <Bookmark aria-hidden />
                Loading your views…
              </DropdownMenuItem>
            )}
            {loadState.status === "error" && (
              <DropdownMenuItem disabled>
                <Bookmark aria-hidden />
                Your views didn&apos;t load. Reload the page.
              </DropdownMenuItem>
            )}
            {loadState.status === "ready" && savedViews.length === 0 && (
              <DropdownMenuItem disabled>
                <Bookmark aria-hidden />
                None yet. Filter the board, then save.
              </DropdownMenuItem>
            )}
            {savedViews.map((savedView) => (
              <DropdownMenuItem
                key={savedView.id}
                onClick={() => onApplyFilters(savedView.filters)}
                title={describeKanbanTaskFilters(savedView.filters)}
              >
                {savedView.id === appliedView?.id ? <BookmarkCheck aria-hidden /> : <Bookmark aria-hidden />}
                <span className="truncate">{savedView.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!canSaveCurrentFilters} onClick={() => setIsSaveDialogOpen(true)}>
            <BookmarkPlus aria-hidden />
            <span className="flex min-w-0 flex-col">
              Save current filters
              {saveItemHint && <span className="truncate text-xs text-muted-foreground">{saveItemHint}</span>}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={savedViews.length === 0} onClick={() => setIsManageDialogOpen(true)}>
            <Settings2 aria-hidden />
            Rename or delete views
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isSaveDialogOpen} onOpenChange={setIsSaveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save current filters</DialogTitle>
            <DialogDescription>Only you see your saved views, on any device you sign in on.</DialogDescription>
          </DialogHeader>
          {isSaveDialogOpen && (
            <SavedViewForm
              initialValues={{ name: "" }}
              takenNames={savedViews.map((savedView) => savedView.name)}
              submitLabel="Save view"
              description={describeKanbanTaskFilters(filters)}
              onSubmit={handleSubmitSaveView}
              onCancel={() => setIsSaveDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      <KanbanSavedViewsDialog
        savedViews={savedViews}
        isOpen={isManageDialogOpen}
        onOpenChange={setIsManageDialogOpen}
        onRenameSavedView={renameSavedView}
        onDeleteSavedView={deleteSavedView}
      />
    </>
  );
}
