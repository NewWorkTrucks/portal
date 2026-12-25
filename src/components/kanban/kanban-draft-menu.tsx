"use client";

import { FileClock, RotateCcw, Save, Trash2 } from "lucide-react";
import { useState } from "react";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { hasDailyUpdateToday } from "@/lib/daily-tasks";
import {
  getListOfMountedTicketDrafts,
  getListOfTicketDraftFields,
  removeTicketDraftsForTask,
} from "@/lib/ticket-drafts";
import { showErrorToast, showSuccessToast } from "@/lib/toast";
import type { KanbanTask, KanbanTaskActions } from "@/types/kanban";

type KanbanDraftMenuProps = {
  task: KanbanTask;
  taskActions: KanbanTaskActions;
};

/**
 * The ticket's drafts: save the boxes on screen, restore or discard. The edit and update forms
 * close the pop-up when they open, so Restore opens the form, which then offers the draft.
 */
export default function KanbanDraftMenu({ task, taskActions }: KanbanDraftMenuProps) {
  const { signedInUser } = useKanbanIdentity();
  const { getTaskPermissions, auditLogEntries } = useKanbanBoard();

  // Read when the menu opens; storage doesn't tell React when it changes.
  const [draftFields, setDraftFields] = useState<string[]>([]);
  const [hasOpenBox, setHasOpenBox] = useState(false);
  const [hasOpenBoxWithEarlierDraft, setHasOpenBoxWithEarlierDraft] = useState(false);

  function handleOpenChange(isOpen: boolean) {
    if (isOpen) {
      setDraftFields(getListOfTicketDraftFields(signedInUser.id, task.id));
      const openBoxes = getListOfMountedTicketDrafts(task.id);
      setHasOpenBox(openBoxes.length > 0);
      setHasOpenBoxWithEarlierDraft(openBoxes.some((openBox) => openBox.hasEarlierDraft));
    }
  }

  /** The form holding a draft, if this person may still open it. */
  function getFormOpener(): (() => void) | null {
    const taskPermissions = getTaskPermissions(task);
    const hasDraftFor = (fieldPrefix: string) => draftFields.some((field) => field.startsWith(fieldPrefix));
    if (hasDraftFor("edit-") && taskPermissions.canEdit) {
      return () => taskActions.onClickEdit(task);
    }
    // One daily update a day, as with the ticket's own button.
    const canOpenDailyUpdate =
      task.status === "working-on-it" &&
      taskPermissions.canPostDailyUpdate &&
      !hasDailyUpdateToday(task.id, auditLogEntries);
    if (hasDraftFor("daily-") && canOpenDailyUpdate) {
      return () => taskActions.onClickDailyUpdate(task);
    }
    if (hasDraftFor("update-") && taskPermissions.canAddUpdate) {
      return () => taskActions.onClickAddUpdate(task);
    }
    return null;
  }

  function handleClickSaveDraft() {
    const results = getListOfMountedTicketDrafts(task.id).map((mountedDraft) => mountedDraft.saveNow());
    if (results.includes(false)) {
      showErrorToast("This browser couldn't keep the draft because its storage is full or blocked. Post your text now.");
    } else if (results.includes(true)) {
      showSuccessToast("Draft saved on this device.");
    } else {
      showSuccessToast("Nothing new to save.");
    }
  }

  function handleClickRestoreDraft() {
    const restoredResults = getListOfMountedTicketDrafts(task.id).map((mountedDraft) => mountedDraft.restore());
    if (!restoredResults.includes(true)) {
      getFormOpener()?.();
    }
  }

  function handleClickDiscardDraft() {
    getListOfMountedTicketDrafts(task.id).forEach((mountedDraft) => mountedDraft.discard());
    removeTicketDraftsForTask(signedInUser.id, task.id);
    showSuccessToast("Draft discarded.");
  }

  const canRestore = hasOpenBoxWithEarlierDraft || getFormOpener() !== null;

  return (
    <DropdownMenu onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Drafts" title="Drafts" />}>
        <FileClock aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem disabled={!hasOpenBox} onClick={handleClickSaveDraft}>
          <Save aria-hidden />
          Save draft now
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!canRestore} onClick={handleClickRestoreDraft}>
          <RotateCcw aria-hidden />
          Restore draft
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" disabled={draftFields.length === 0} onClick={handleClickDiscardDraft}>
          <Trash2 aria-hidden />
          Discard draft
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
