"use client";

import { useState } from "react";
import KanbanTaskDetailsBody from "@/components/kanban/kanban-task-details-body";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useIsPhoneViewport } from "@/hooks/use-is-phone-viewport";
import { useTicketFocus } from "@/hooks/use-ticket-focus";
import type { KanbanTaskDetailsViewProps } from "@/types/kanban-task-details";

/** Side panel opened by clicking a card: full details, actions for the current role, and the card's own activity. */
export default function KanbanTaskDetailsPanel({ isOpen, onOpenChange, ...bodyProps }: KanbanTaskDetailsViewProps) {
  // Held here because the body unmounts on close. Per card, so another card starts with the short list again.
  const [taskIdWithAllAttachmentsShown, setTaskIdWithAllAttachmentsShown] = useState<string | null>(null);
  const isPhoneViewport = useIsPhoneViewport();
  const { popupRef, getFocusTargetAfterClose } = useTicketFocus(bodyProps.task?.id ?? null, isOpen);

  const panelBody = (
    <KanbanTaskDetailsBody
      {...bodyProps}
      taskIdWithAllAttachmentsShown={taskIdWithAllAttachmentsShown}
      onChangeTaskIdWithAllAttachmentsShown={setTaskIdWithAllAttachmentsShown}
    />
  );

  // Phones get a bottom drawer that swipes closed, like a native app.
  if (isPhoneViewport) {
    return (
      <Drawer open={isOpen} onOpenChange={onOpenChange}>
        <DrawerContent ref={popupRef} finalFocus={getFocusTargetAfterClose}>
          {panelBody}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        ref={popupRef}
        finalFocus={getFocusTargetAfterClose}
        className="w-full gap-0 overflow-y-auto data-[side=right]:sm:max-w-md"
      >
        {panelBody}
      </SheetContent>
    </Sheet>
  );
}
