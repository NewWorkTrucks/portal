"use client";

import { useState } from "react";
import KanbanTaskForm from "@/components/forms/kanban-task-form";
import KanbanCardTemplateMenu from "@/components/kanban/kanban-card-template-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CardTemplate } from "@/types/card-template";
import type { KanbanTask, KanbanTaskFormValues } from "@/types/kanban";
import type { Mentionable } from "@/types/mention";
import type { TeamMember } from "@/types/team";

const EMPTY_TASK_FORM_VALUES: KanbanTaskFormValues = {
  title: "",
  description: "",
  status: "not-started",
  ownerName: "",
  priority: "medium",
  dueDate: null,
  estimatedTurnaround: null,
  note: "",
};

type KanbanTaskCreateDialogProps = {
  /** Set when adding a subtask to this card. */
  parentTask: KanbanTask | null;
  teamMembers: TeamMember[];
  mentionables: Mentionable[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** `subtaskTitles` come from a template; each becomes a subtask of the new card. */
  onSubmit: (values: KanbanTaskFormValues, subtaskTitles: string[]) => void | Promise<void>;
};

/** Holds the template state. It lives inside the dialog content, so it starts fresh each time the dialog opens. */
function KanbanTaskCreateForm({
  parentTask,
  teamMembers,
  mentionables,
  onOpenChange,
  onSubmit,
}: Omit<KanbanTaskCreateDialogProps, "isOpen">) {
  // A template fills the form by remounting it with new starting values.
  const [formInitialValues, setFormInitialValues] = useState<KanbanTaskFormValues>(EMPTY_TASK_FORM_VALUES);
  const [formKey, setFormKey] = useState(0);
  const [templateSubtaskTitles, setTemplateSubtaskTitles] = useState<string[]>([]);

  function handleApplyCardTemplate(cardTemplate: CardTemplate) {
    const { title, description, priority, estimatedTurnaround, subtaskTitles } = cardTemplate.fields;
    setFormInitialValues({
      ...EMPTY_TASK_FORM_VALUES,
      title,
      description,
      priority,
      estimatedTurnaround,
    });
    setTemplateSubtaskTitles(subtaskTitles);
    setFormKey((previousKey) => previousKey + 1);
  }

  return (
    <>
      {!parentTask && <KanbanCardTemplateMenu onApplyCardTemplate={handleApplyCardTemplate} />}

      <KanbanTaskForm
        key={formKey}
        mode="create"
        initialValues={formInitialValues}
        teamMembers={teamMembers}
        submitLabel={parentTask ? "Create subtask" : "Create task"}
        onSubmit={(values) => onSubmit(values, parentTask ? [] : templateSubtaskTitles)}
        mentionables={mentionables}
        onCancel={() => onOpenChange(false)}
      />
    </>
  );
}

export default function KanbanTaskCreateDialog({
  parentTask,
  teamMembers,
  mentionables,
  isOpen,
  onOpenChange,
  onSubmit,
}: KanbanTaskCreateDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{parentTask ? "New subtask" : "New task"}</DialogTitle>
          <DialogDescription>
            {parentTask
              ? `A subtask of "${parentTask.title}". It needs a title and an owner.`
              : "A task needs a title and an owner. The rest can be added later."}
          </DialogDescription>
        </DialogHeader>

        <KanbanTaskCreateForm
          parentTask={parentTask}
          teamMembers={teamMembers}
          mentionables={mentionables}
          onOpenChange={onOpenChange}
          onSubmit={onSubmit}
        />
      </DialogContent>
    </Dialog>
  );
}
