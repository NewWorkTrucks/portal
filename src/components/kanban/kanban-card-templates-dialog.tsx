"use client";

import { FilePlus2, Layers, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import CardTemplateForm from "@/components/forms/card-template-form";
import HintTooltip from "@/components/hint-tooltip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { showRequestErrorToast, showSuccessToast } from "@/lib/toast";
import type { CardTemplate, CardTemplateFields, CardTemplateFormValues } from "@/types/card-template";

// "new" stands for a template that doesn't exist yet.
const NEW_TEMPLATE_EDITOR_ID = "new";

const BLANK_CARD_TEMPLATE_FORM_VALUES: CardTemplateFormValues = {
  name: "",
  title: "",
  description: "",
  priority: "medium",
  estimatedTurnaround: null,
  subtaskTitles: [],
};

type KanbanCardTemplatesDialogProps = {
  cardTemplates: CardTemplate[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAddCardTemplate: (name: string, fields: CardTemplateFields) => Promise<void>;
  onUpdateCardTemplate: (cardTemplateId: string, name: string, fields: CardTemplateFields) => Promise<void>;
  onDeleteCardTemplate: (cardTemplateId: string) => Promise<void>;
};

function splitFormValues({ name, ...fields }: CardTemplateFormValues): { name: string; fields: CardTemplateFields } {
  return { name, fields };
}

/** Lists a person's card templates: create, edit and delete them. */
export default function KanbanCardTemplatesDialog({
  cardTemplates,
  isOpen,
  onOpenChange,
  onAddCardTemplate,
  onUpdateCardTemplate,
  onDeleteCardTemplate,
}: KanbanCardTemplatesDialogProps) {
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [deletingTemplateId, setDeletingTemplateId] = useState<string | null>(null);

  function handleOpenChangeDialog(isDialogOpen: boolean) {
    if (!isDialogOpen) {
      setEditingTemplateId(null);
    }
    onOpenChange(isDialogOpen);
  }

  const editingTemplate = cardTemplates.find((cardTemplate) => cardTemplate.id === editingTemplateId) ?? null;
  const takenNamesForEditor = cardTemplates
    .filter((cardTemplate) => cardTemplate.id !== editingTemplateId)
    .map((cardTemplate) => cardTemplate.name);

  async function handleSubmitTemplateEditor(formValues: CardTemplateFormValues) {
    const { name, fields } = splitFormValues(formValues);
    try {
      if (editingTemplate) {
        await onUpdateCardTemplate(editingTemplate.id, name, fields);
        showSuccessToast(`Saved "${name}"`);
      } else {
        await onAddCardTemplate(name, fields);
        showSuccessToast(`Created "${name}"`, { description: "Start a card from it in the New task dialog." });
      }
      setEditingTemplateId(null);
    } catch (saveError) {
      showRequestErrorToast(saveError, "save the template", "Your changes are still in the form.");
    }
  }

  async function handleClickDelete(cardTemplate: CardTemplate) {
    setDeletingTemplateId(cardTemplate.id);
    try {
      await onDeleteCardTemplate(cardTemplate.id);
      showSuccessToast(`Deleted "${cardTemplate.name}"`);
    } catch (deleteError) {
      showRequestErrorToast(deleteError, "delete the template", "It's still in your list.");
    } finally {
      setDeletingTemplateId(null);
    }
  }

  const isEditorOpen = editingTemplateId !== null;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChangeDialog}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditorOpen ? (editingTemplate ? "Edit template" : "New template") : "Card templates"}</DialogTitle>
          <DialogDescription>
            {isEditorOpen
              ? "Fill in what a new card starts with. The owner and due date are picked each time."
              : "Only you see these. Deleting a template doesn't change any cards."}
          </DialogDescription>
        </DialogHeader>

        {isEditorOpen ? (
          <CardTemplateForm
            key={editingTemplateId}
            initialValues={
              editingTemplate
                ? { name: editingTemplate.name, ...editingTemplate.fields }
                : BLANK_CARD_TEMPLATE_FORM_VALUES
            }
            takenNames={takenNamesForEditor}
            submitLabel={editingTemplate ? "Save template" : "Create template"}
            onSubmit={handleSubmitTemplateEditor}
            onCancel={() => setEditingTemplateId(null)}
          />
        ) : (
          <>
            {cardTemplates.length === 0 ? (
              <p className="text-sm text-muted-foreground">No templates yet. Create one to start cards faster.</p>
            ) : (
              <ul className="flex flex-col divide-y">
                {cardTemplates.map((cardTemplate) => (
                  <li key={cardTemplate.id} className="flex items-center gap-2 py-2">
                    <Layers aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{cardTemplate.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {cardTemplate.fields.title}
                        {cardTemplate.fields.subtaskTitles.length > 0 &&
                          ` · ${cardTemplate.fields.subtaskTitles.length} subtask${cardTemplate.fields.subtaskTitles.length === 1 ? "" : "s"}`}
                      </p>
                    </div>
                    <HintTooltip label="Edit">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${cardTemplate.name}`}
                        onClick={() => setEditingTemplateId(cardTemplate.id)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                    </HintTooltip>
                    <HintTooltip label="Delete">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${cardTemplate.name}`}
                        disabled={deletingTemplateId === cardTemplate.id}
                        onClick={() => void handleClickDelete(cardTemplate)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </HintTooltip>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setEditingTemplateId(NEW_TEMPLATE_EDITOR_ID)}>
                <FilePlus2 aria-hidden />
                New template
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
