"use client";

import { Bookmark, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import SavedViewForm from "@/components/forms/saved-view-form";
import HintTooltip from "@/components/hint-tooltip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { describeKanbanTaskFilters } from "@/lib/kanban-filters";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import type { SavedBoardView, SavedBoardViewFormValues } from "@/types/saved-view";

type KanbanSavedViewsDialogProps = {
  savedViews: SavedBoardView[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onRenameSavedView: (savedViewId: string, name: string) => Promise<void>;
  onDeleteSavedView: (savedViewId: string) => Promise<void>;
};

/** Lists a person's saved views so they can rename or delete them. */
export default function KanbanSavedViewsDialog({
  savedViews,
  isOpen,
  onOpenChange,
  onRenameSavedView,
  onDeleteSavedView,
}: KanbanSavedViewsDialogProps) {
  const [renamingViewId, setRenamingViewId] = useState<string | null>(null);
  const [deletingViewId, setDeletingViewId] = useState<string | null>(null);

  function handleOpenChangeDialog(isDialogOpen: boolean) {
    if (!isDialogOpen) {
      setRenamingViewId(null);
    }
    onOpenChange(isDialogOpen);
  }

  async function handleSubmitRename(savedView: SavedBoardView, { name }: SavedBoardViewFormValues) {
    try {
      await onRenameSavedView(savedView.id, name);
      setRenamingViewId(null);
      showSuccessToast(`Renamed to "${name}"`);
    } catch (renameError) {
      showRequestErrorToast(renameError, "rename the view", "The old name is kept.");
    }
  }

  async function handleClickDelete(savedView: SavedBoardView) {
    setDeletingViewId(savedView.id);
    try {
      await onDeleteSavedView(savedView.id);
      showSuccessToast(`Deleted "${savedView.name}"`);
    } catch (deleteError) {
      showRequestErrorToast(deleteError, "delete the view", "It's still in your list.");
    } finally {
      setDeletingViewId(null);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChangeDialog}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Saved views</DialogTitle>
          <DialogDescription>Only you see these. Deleting a view doesn&apos;t change any cards.</DialogDescription>
        </DialogHeader>

        {savedViews.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No saved views yet. Filter the board, then choose Save current filters in the Views menu.
          </p>
        ) : (
          <ul className="flex max-h-96 flex-col divide-y overflow-y-auto">
            {savedViews.map((savedView) => (
              <li key={savedView.id} className="py-2">
                {renamingViewId === savedView.id ? (
                  <SavedViewForm
                    initialValues={{ name: savedView.name }}
                    takenNames={savedViews
                      .filter((otherView) => otherView.id !== savedView.id)
                      .map((otherView) => otherView.name)}
                    submitLabel="Rename"
                    onSubmit={(formValues) => handleSubmitRename(savedView, formValues)}
                    onCancel={() => setRenamingViewId(null)}
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <Bookmark aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{savedView.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {describeKanbanTaskFilters(savedView.filters) || "No filters"}
                      </p>
                    </div>
                    <HintTooltip label="Rename">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Rename ${savedView.name}`}
                        onClick={() => setRenamingViewId(savedView.id)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                    </HintTooltip>
                    <HintTooltip label="Delete">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${savedView.name}`}
                        disabled={deletingViewId === savedView.id}
                        onClick={() => void handleClickDelete(savedView)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </HintTooltip>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
