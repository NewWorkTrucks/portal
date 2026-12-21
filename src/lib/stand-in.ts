import type { KanbanTask } from "@/types/kanban";
import type { StandIn, StandInRow } from "@/types/stand-in";
import type { TeamMember } from "@/types/team";

/** The stand-in covering `userName` today, or null. */
export function getActiveStandIn(standIns: readonly StandIn[], userName: string, today: string): StandIn | null {
  return (
    standIns.find(
      (standIn) => standIn.userName === userName && standIn.startsOn <= today && today <= standIn.endsOn,
    ) ?? null
  );
}

/** Saved rows by name, as the rest of the client knows people. Unknown people are left out. */
export function toStandIns(standInRows: readonly StandInRow[], teamMembers: TeamMember[]): StandIn[] {
  const nameById = new Map(teamMembers.map((member) => [member.id, member.name]));
  return standInRows.flatMap((row) => {
    const userName = nameById.get(row.user_id);
    const standInName = nameById.get(row.stand_in_id);
    return userName && standInName ? [{ userName, standInName, startsOn: row.starts_on, endsOn: row.ends_on }] : [];
  });
}

/**
 * The card's stand-in fields: who may decide it for its reviewer today, and until when. Nobody stands
 * in on their own card or one they help on, or in a business they don't belong to. Mirrors
 * kanban_private.stand_in_for.
 */
export function getStandInFields(
  task: KanbanTask,
  standIns: readonly StandIn[],
  teamMembers: TeamMember[],
  today: string,
): Pick<KanbanTask, "reviewStandInName" | "reviewStandInEndsOn"> {
  const standIn =
    task.status === "needs-review" && task.reviewerName
      ? getActiveStandIn(standIns, task.reviewerName, today)
      : null;
  const isAllowed =
    standIn !== null &&
    standIn.standInName !== task.ownerName &&
    !task.helperNames?.includes(standIn.standInName) &&
    teamMembers.some(
      (member) => member.name === standIn.standInName && member.businessIds.includes(task.businessId),
    );
  return {
    reviewStandInName: isAllowed ? standIn.standInName : undefined,
    reviewStandInEndsOn: isAllowed ? standIn.endsOn : undefined,
  };
}
