"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { KANBAN_BOARD_VIEW_OPTIONS } from "@/constants/kanban-board-views";
import type { KanbanBoardView, KanbanViewSwitcherProps } from "@/types/kanban";

export default function KanbanViewSwitcher({ selectedView, onSelectView }: KanbanViewSwitcherProps) {
  // Clicking the current view would clear the group, but one view is always on.
  function handleChangeView(selectedViews: KanbanBoardView[]) {
    if (selectedViews.length > 0) {
      onSelectView(selectedViews[0]);
    }
  }

  return (
    <ToggleGroup data-tour="view-switcher" aria-label="Task view" value={[selectedView]} onValueChange={handleChangeView}>
      {KANBAN_BOARD_VIEW_OPTIONS.map((viewOption) => (
        <ToggleGroupItem key={viewOption.value} value={viewOption.value}>
          <viewOption.Icon aria-hidden />
          {viewOption.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
