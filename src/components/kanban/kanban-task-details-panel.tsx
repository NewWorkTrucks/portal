"use client";

import KanbanTaskDetailsBody from "@/components/kanban/kanban-task-details-body";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useIsPhoneViewport } from "@/hooks/use-is-phone-viewport";
import type { KanbanTaskDetailsViewProps } from "@/types/kanban-task-details";

/** Side panel opened by clicking a card: full details, actions for the current role, and the card's own activity. */
export default function KanbanTaskDetailsPanel({ isOpen, onOpenChange, ...bodyProps }: KanbanTaskDetailsViewProps) {
  const isPhoneViewport = useIsPhoneViewport();

  const panelBody = <KanbanTaskDetailsBody {...bodyProps} />;

  // Phones get a bottom drawer that swipes closed, like a native app.
  if (isPhoneViewport) {
    return (
      <Drawer open={isOpen} onOpenChange={onOpenChange}>
        <DrawerContent>{panelBody}</DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto data-[side=right]:sm:max-w-md">{panelBody}</SheetContent>
    </Sheet>
  );
}
