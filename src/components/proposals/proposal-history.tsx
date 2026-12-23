import RelativeDate from "@/components/relative-date";
import { KANBAN_TASK_PRIORITY_OPTIONS } from "@/constants/kanban-task-priorities";
import { PROPOSAL_EVENT_LABELS, PROPOSAL_FIELD_LABELS } from "@/constants/proposals";
import { formatEstimatedTurnaround, formatKanbanDate } from "@/lib/kanban";
import { toPlainNoteText } from "@/lib/rich-note";
import type { KanbanEstimatedTurnaround } from "@/types/kanban";
import type { ProposalFields, ProposalHistoryProps } from "@/types/proposal";

const LONG_VALUE_LENGTH = 80;

function formatFieldValue(fieldName: keyof ProposalFields, fieldValue: unknown): string {
  if (fieldValue === null || fieldValue === undefined || fieldValue === "") {
    return "none";
  }
  if (fieldName === "dueDate") {
    return formatKanbanDate(String(fieldValue));
  }
  if (fieldName === "estimatedTurnaround") {
    return formatEstimatedTurnaround(fieldValue as KanbanEstimatedTurnaround);
  }
  if (fieldName === "priority") {
    return KANBAN_TASK_PRIORITY_OPTIONS.find((priorityOption) => priorityOption.value === fieldValue)?.label ?? String(fieldValue);
  }
  const textValue = fieldName === "description" ? toPlainNoteText(String(fieldValue)) : String(fieldValue);
  return textValue.length > LONG_VALUE_LENGTH ? `${textValue.slice(0, LONG_VALUE_LENGTH)}…` : textValue;
}

/** A proposal's audit log, oldest first: every step, who took it and which version it was for. */
export default function ProposalHistory({ events, teamMembers }: ProposalHistoryProps) {
  if (!events) {
    return <p className="text-sm text-muted-foreground">Loading history…</p>;
  }

  function getPersonName(personId: string | null): string {
    return teamMembers.find((teamMember) => teamMember.id === personId)?.name ?? "Someone";
  }

  return (
    <ol className="flex flex-col">
      {events.map((proposalEvent) => {
        const fieldChanges = Object.entries(proposalEvent.details.changes ?? {}) as [
          keyof ProposalFields,
          { from: unknown; to: unknown },
        ][];

        return (
          <li key={proposalEvent.id} className="flex flex-col gap-1 border-t py-2.5 text-sm first:border-t-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span>
                <span className="font-medium">{getPersonName(proposalEvent.actorId)}</span>{" "}
                {PROPOSAL_EVENT_LABELS[proposalEvent.action]}
                {proposalEvent.action === "added-to-board" && proposalEvent.details.ownerId && (
                  <> for {getPersonName(proposalEvent.details.ownerId)}</>
                )}
                {proposalEvent.details.adminOverride && proposalEvent.details.approverId && (
                  <> for {getPersonName(proposalEvent.details.approverId)}</>
                )}
                {proposalEvent.details.skippedApproverIds && (
                  <>, skipping {proposalEvent.details.skippedApproverIds.map(getPersonName).join(" and ")}</>
                )}
                <span className="text-muted-foreground"> · version {proposalEvent.version}</span>
              </span>
              <RelativeDate date={proposalEvent.occurredAt} className="text-xs text-muted-foreground" />
            </div>
            {fieldChanges.length > 0 && (
              <ul className="flex flex-col gap-0.5 text-muted-foreground">
                {fieldChanges.map(([fieldName, fieldChange]) => (
                  <li key={fieldName}>
                    {PROPOSAL_FIELD_LABELS[fieldName]}:{" "}
                    <span className="line-through">{formatFieldValue(fieldName, fieldChange.from)}</span>{" "}
                    → <span className="text-foreground">{formatFieldValue(fieldName, fieldChange.to)}</span>
                  </li>
                ))}
              </ul>
            )}
            {proposalEvent.details.toApproverIds && (
              <p className="text-muted-foreground">
                {proposalEvent.details.backToChain ? "Back to the chain of command: " : "Approvers: "}
                {proposalEvent.details.fromApproverIds && (
                  <>
                    <span className="line-through">{proposalEvent.details.fromApproverIds.map(getPersonName).join(", ")}</span>{" "}
                    →{" "}
                  </>
                )}
                <span className="text-foreground">{proposalEvent.details.toApproverIds.map(getPersonName).join(", ")}</span>
                . Approvals start again with {getPersonName(proposalEvent.details.toApproverIds[0])}.
              </p>
            )}
            {proposalEvent.note && <p className="whitespace-pre-wrap">{proposalEvent.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}
