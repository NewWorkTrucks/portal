import type { KanbanTask } from "@/types/kanban";
import type { StandIn } from "@/types/stand-in";
import type { TeamMember } from "@/types/team";

/** The stand-in covering `userName` today, or null. */
export function getActiveStandIn(standIns: readonly StandIn[], userName: string, today: string): StandIn | null {
  return (
    standIns.find(
      (standIn) => standIn.userName === userName && standIn.startsOn <= today && today <= standIn.endsOn,
    ) ?? null
  );
}

/**
 * Who may decide `task` in place of its reviewer today. Nobody stands in on their own card or one they
 * help on, or in a business they don't belong to.
 */
export function getStandInNameForTask(
  task: KanbanTask,
  standIns: readonly StandIn[],
  teamMembers: TeamMember[],
  today: string,
): string | undefined {
  if (task.status !== "needs-review" || !task.reviewerName) {
    return undefined;
  }
  const standInName = getActiveStandIn(standIns, task.reviewerName, today)?.standInName;
  const isAllowed =
    standInName !== undefined &&
    standInName !== task.ownerName &&
    !task.helperNames?.includes(standInName) &&
    teamMembers.some((member) => member.name === standInName && member.businessIds.includes(task.businessId));
  return isAllowed ? standInName : undefined;
}
