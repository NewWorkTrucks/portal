"use client";

import CardHelpersForm from "@/components/forms/card-helpers-form";
import { useKanbanBoard } from "@/components/kanban/kanban-board-provider";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DEFAULT_KANBAN_HELPER_OPERATIONS } from "@/constants/kanban-helper-operations";
import type { KanbanTask } from "@/types/kanban";
import type { CardHelpersFormValues } from "@/types/kanban-helpers";

type KanbanCardHelpersDialogProps = {
  task: KanbanTask;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** Opens the Card helpers form for one card. Only people who can manage helpers see it. */
export default function KanbanCardHelpersDialog({ task, isOpen, onOpenChange }: KanbanCardHelpersDialogProps) {
  const { teamMembers, updateCardHelpers } = useKanbanBoard();

  // Anyone in the card's business can be a helper, except the primary owner who is already on the card.
  const candidateNames = teamMembers
    .filter((teamMember) => teamMember.businessIds.includes(task.businessId) && teamMember.name !== task.ownerName)
    .map((teamMember) => teamMember.name)
    .sort((firstName, secondName) => firstName.localeCompare(secondName));

  async function handleSubmitCardHelpers(formValues: CardHelpersFormValues): Promise<string | null> {
    const errorMessage = await updateCardHelpers(task, formValues);
    if (!errorMessage) {
      onOpenChange(false);
    }
    return errorMessage;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Helpers</DialogTitle>
          <DialogDescription>Choose who helps on this card and what every helper may do.</DialogDescription>
        </DialogHeader>
        <CardHelpersForm
          initialValues={{
            helperNames: task.helperNames ?? [],
            operations: task.helperOperations ?? DEFAULT_KANBAN_HELPER_OPERATIONS,
          }}
          candidateNames={candidateNames}
          onSubmit={handleSubmitCardHelpers}
          onCancel={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
