"use client";

import { ChevronDown, Layers, Settings2 } from "lucide-react";
import { useState } from "react";
import KanbanCardTemplatesDialog from "@/components/kanban/kanban-card-templates-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCardTemplates } from "@/hooks/use-card-templates";
import type { CardTemplate } from "@/types/card-template";

type KanbanCardTemplateMenuProps = {
  /** Fills the form this menu sits in. The form decides which fields it takes. */
  onApplyCardTemplate: (cardTemplate: CardTemplate) => void;
};

/** "Start from template": applies a personal template to the form it's in, and manages the templates. */
export default function KanbanCardTemplateMenu({ onApplyCardTemplate }: KanbanCardTemplateMenuProps) {
  const { loadState, addCardTemplate, updateCardTemplate, deleteCardTemplate } = useCardTemplates();
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);

  const cardTemplates = loadState.status === "ready" ? loadState.cardTemplates : [];

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" />}>
          <Layers aria-hidden />
          Start from template
          <ChevronDown aria-hidden className="text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Your templates</DropdownMenuLabel>
            {loadState.status === "loading" && (
              <DropdownMenuItem disabled>
                <Layers aria-hidden />
                Loading your templates…
              </DropdownMenuItem>
            )}
            {loadState.status === "error" && (
              <DropdownMenuItem disabled>
                <Layers aria-hidden />
                Your templates didn&apos;t load. Reload the page.
              </DropdownMenuItem>
            )}
            {loadState.status === "ready" && cardTemplates.length === 0 && (
              <DropdownMenuItem disabled>
                <Layers aria-hidden />
                None yet. Create one below.
              </DropdownMenuItem>
            )}
            {cardTemplates.map((cardTemplate) => (
              <DropdownMenuItem key={cardTemplate.id} onClick={() => onApplyCardTemplate(cardTemplate)}>
                <Layers aria-hidden />
                <span className="truncate">{cardTemplate.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setIsManageDialogOpen(true)}>
            <Settings2 aria-hidden />
            Manage templates
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <KanbanCardTemplatesDialog
        cardTemplates={cardTemplates}
        isOpen={isManageDialogOpen}
        onOpenChange={setIsManageDialogOpen}
        onAddCardTemplate={addCardTemplate}
        onUpdateCardTemplate={updateCardTemplate}
        onDeleteCardTemplate={deleteCardTemplate}
      />
    </>
  );
}
