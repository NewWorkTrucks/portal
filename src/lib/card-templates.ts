import type { CardTemplateFields } from "@/types/card-template";
import type { KanbanTaskPriority, KanbanTurnaroundUnit } from "@/types/kanban";

export const MAX_CARD_TEMPLATE_SUBTASKS = 20;
export const MAX_CARD_TEMPLATE_SUBTASK_LENGTH = 200;

const PRIORITY_VALUES: KanbanTaskPriority[] = ["low", "medium", "high"];
const TURNAROUND_UNIT_VALUES: KanbanTurnaroundUnit[] = ["hours", "days"];

/**
 * Reads a saved template's fields back. Anything missing or no longer valid falls back to an empty
 * value, so an old template still opens.
 */
export function readCardTemplateFields(rawFields: unknown): CardTemplateFields {
  const savedFields = typeof rawFields === "object" && rawFields !== null ? (rawFields as Record<string, unknown>) : {};
  const savedTurnaround = savedFields.estimatedTurnaround as { amount?: unknown; unit?: unknown } | null | undefined;
  const isTurnaroundValid =
    typeof savedTurnaround === "object" &&
    savedTurnaround !== null &&
    typeof savedTurnaround.amount === "number" &&
    savedTurnaround.amount > 0 &&
    TURNAROUND_UNIT_VALUES.includes(savedTurnaround.unit as KanbanTurnaroundUnit);
  return {
    title: typeof savedFields.title === "string" ? savedFields.title : "",
    description: typeof savedFields.description === "string" ? savedFields.description : "",
    priority: PRIORITY_VALUES.includes(savedFields.priority as KanbanTaskPriority)
      ? (savedFields.priority as KanbanTaskPriority)
      : "medium",
    estimatedTurnaround: isTurnaroundValid
      ? { amount: (savedTurnaround as { amount: number }).amount, unit: (savedTurnaround as { unit: KanbanTurnaroundUnit }).unit }
      : null,
    subtaskTitles: Array.isArray(savedFields.subtaskTitles)
      ? savedFields.subtaskTitles.filter((subtaskTitle): subtaskTitle is string => typeof subtaskTitle === "string")
      : [],
  };
}
