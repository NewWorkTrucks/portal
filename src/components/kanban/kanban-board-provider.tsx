"use client";

import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import {
  archiveKanbanTask,
  changeKanbanTaskOwner,
  createKanbanTask,
  notifyMentionedUsers,
  postKanbanDailyUpdate,
  postKanbanTaskUpdate,
  postKanbanUpdateComment,
  removeKanbanAttachment,
  renameKanbanTask,
  transitionKanbanTask,
  updateKanbanTask,
  uploadKanbanAttachments,
} from "@/api/kanban";
import { useKanbanIdentity } from "@/components/kanban/kanban-identity-provider";
import { MAX_ATTACHMENT_SIZE_BYTES } from "@/constants/attachments";
import { KANBAN_ROLE_DEFINITIONS } from "@/constants/kanban-role-capabilities";
import { KANBAN_CREATABLE_STATUSES } from "@/constants/kanban-stages";
import { MOCK_MENTION_AUTO_INCLUDE_RULES, MOCK_MENTION_GROUPS } from "@/data/mock-mention-groups";
import { getMockReviewFlowNames } from "@/data/mock-review-flow";
import { useStandIns } from "@/hooks/use-stand-ins";
import { getCentralToday } from "@/lib/daily-tasks";
import { getStandInFields } from "@/lib/stand-in";
import { getNextApproverName, getReviewMove, getReviewStepNames } from "@/lib/kanban-review";
import {
  findStatusOfDraggable,
  findTaskById,
  formatEstimatedTurnaround,
  getColumnTitle,
  groupTasksByStatus,
  moveTaskToStatus,
  removeTaskById,
  updateTaskById,
} from "@/lib/kanban";
import { createAuditLogEntry, describeTaskEdits } from "@/lib/kanban-audit-log";
import {
  assertKanbanPermission,
  getKanbanTaskPermissions,
  getAssignableTeamMembers,
  getTaskMoveDeniedReason,
  hasExtraApprovers,
} from "@/lib/kanban-permissions";
import {
  describeDailyUpdate,
  formatFileSize,
  getStageAutoMentionHandles,
  getStageTaskChanges,
} from "@/lib/kanban-stages";
import { useBoardBusinesses } from "@/hooks/use-board-businesses";
import { describeRecurrence } from "@/lib/kanban-recurrence";
import { buildMentionables, resolveMentionedNames } from "@/lib/mentions";
import type { KanbanAttachment } from "@/types/attachment";
import type { KanbanAuditLogAction, KanbanAuditLogEntry } from "@/types/audit-log";
import type {
  ArchivedKanbanTask,
  KanbanBoardContextValue,
  KanbanStatus,
  KanbanTask,
  KanbanTaskEditableFields,
  KanbanTaskFormValues,
  KanbanTasksByStatus,
} from "@/types/kanban";
import type { CardHelpersFormValues } from "@/types/kanban-helpers";
import { getNextMockTicketLabel } from "@/data/mock-kanban-tasks";
import type { KanbanRecurrenceFormValues } from "@/types/kanban-recurrence";
import type { KanbanDailyUpdate, KanbanStageTransition } from "@/types/kanban-stages";

/** Logged for a card created without a note; matches the database's kanban_create_task. */
const CREATED_WITHOUT_NOTE = "Card created.";

/** Filled by the mock provider below or by LiveKanbanBoardProvider, depending on data mode. */
export const KanbanBoardContext = createContext<KanbanBoardContextValue | null>(null);

type KanbanBoardProviderProps = {
  initialTasks: KanbanTask[];
  children: ReactNode;
};

/**
 * Owns the board's data for every /kanban route, so the board and the audit log share it.
 * Every committed change goes through an action here, which calls the API and appends
 * an audit log entry. Nothing removes or edits log entries.
 */
/** Mock mode: sample cards kept in this browser; the src/api stubs stand in for the backend. */
export function KanbanBoardProvider({ initialTasks, children }: KanbanBoardProviderProps) {
  const {
    teamMembers: allTeamMembers,
    currentUser,
    signedInUser,
    isSimulatingUser,
    currentBusiness,
    hasPermission,
  } = useKanbanIdentity();
  const boardBusinesses = useBoardBusinesses();
  const { standIns } = useStandIns();

  const [tasksByStatus, setTasksByStatus] = useState<KanbanTasksByStatus>(() =>
    groupTasksByStatus(initialTasks),
  );
  const [archivedTasks, setArchivedTasks] = useState<ArchivedKanbanTask[]>([]);
  // TODO: Load from and persist to the backend activity log (append-only) instead of memory.
  const [auditLogEntries, setAuditLogEntries] = useState<readonly KanbanAuditLogEntry[]>([]);

  // E4-2: everything below is scoped to the board's businesses: the current one, or all of yours
  // under "All businesses" (G13). Other businesses' cards stay in state (like rows in a shared
  // table) but are never shown or changed from here.
  // TODO: The backend must enforce this with business_id and RLS; this is a client-side mock.
  const boardBusinessIds = useMemo(
    () => new Set(boardBusinesses.map((boardBusiness) => boardBusiness.id)),
    [boardBusinesses],
  );
  // Every card with its approval chain filled in, as the live loader does.
  const tasksWithReviewSteps = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(tasksByStatus).map(([status, tasks]) => [
          status,
          tasks.map((task) => ({
            ...task,
            reviewStepNames: getReviewStepNames(task, allTeamMembers, getMockReviewFlowNames(task.businessId)),
            ...(standIns.length ? getStandInFields(task, standIns, allTeamMembers, getCentralToday()) : {}),
          })),
        ]),
      ) as KanbanTasksByStatus,
    [tasksByStatus, allTeamMembers, standIns],
  );
  const teamMembers = useMemo(
    () =>
      allTeamMembers.filter((teamMember) =>
        teamMember.businessIds.some((businessId) => boardBusinessIds.has(businessId)),
      ),
    [allTeamMembers, boardBusinessIds],
  );
  const assignableTeamMembers = useMemo(
    () => getAssignableTeamMembers(currentUser, teamMembers, allTeamMembers),
    [currentUser, teamMembers, allTeamMembers],
  );
  const businessTasksByStatus = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(tasksWithReviewSteps).map(([status, tasks]) => [
          status,
          tasks.filter((task) => boardBusinessIds.has(task.businessId)),
        ]),
      ) as KanbanTasksByStatus,
    [tasksWithReviewSteps, boardBusinessIds],
  );
  const businessArchivedTasks = useMemo(
    () => archivedTasks.filter((task) => boardBusinessIds.has(task.businessId)),
    [archivedTasks, boardBusinessIds],
  );
  const businessAuditLogEntries = useMemo(
    () => auditLogEntries.filter((entry) => boardBusinessIds.has(entry.businessId)),
    [auditLogEntries, boardBusinessIds],
  );

  const mentionables = useMemo(
    () => buildMentionables(teamMembers, MOCK_MENTION_GROUPS),
    [teamMembers],
  );

  /**
   * Appends an audit log entry with the note's resolved mentions, then notifies them.
   * `autoMentionHandles` are mentioned by policy, e.g. Leadership for Stuck cards (E2-7).
   */
  async function recordAuditLogEntry(
    task: Pick<KanbanTask, "id" | "title" | "businessId">,
    action: KanbanAuditLogAction,
    summary: string,
    note: string,
    autoMentionHandles: string[] = [],
    parentActivityId?: string,
    reviewFields: Pick<KanbanAuditLogEntry, "reviewMove" | "approvedForName"> = {},
  ) {
    const mentionedNames = resolveMentionedNames(
      [note, ...autoMentionHandles.map((handle) => `@${handle}`)].join(" "),
      mentionables,
      MOCK_MENTION_AUTO_INCLUDE_RULES,
    );

    const auditLogEntry = createAuditLogEntry(
      task,
      action,
      {
        actorName: currentUser.name,
        simulatedByName: isSimulatingUser ? signedInUser.name : undefined,
      },
      summary,
      note,
      mentionedNames,
      parentActivityId,
    );
    setAuditLogEntries((previousEntries) => [{ ...auditLogEntry, ...reviewFields }, ...previousEntries]);

    if (mentionedNames.length > 0) {
      await notifyMentionedUsers(task.id, mentionedNames, note);
    }
    return auditLogEntry.id;
  }

  async function createTask(formValues: KanbanTaskFormValues, parentTaskId?: string) {
    assertKanbanPermission(
      KANBAN_ROLE_DEFINITIONS[currentUser.role].capabilities.canCreateTasks,
      "Only department heads can create cards. Ask yours to add it.",
    );
    // Other stages have required fields, so new cards start in a stage without any (Epic 2).
    assertKanbanPermission(
      KANBAN_CREATABLE_STATUSES.includes(formValues.status),
      `New cards start in ${KANBAN_CREATABLE_STATUSES.map(getColumnTitle).join(" or ")}.`,
    );

    const { note, recurrence, ...taskFields } = formValues;
    const newTask: KanbanTask = {
      ...taskFields,
      // Mock mode only keeps the rule; the database works out when the card comes back.
      recurrence: recurrence ? { rule: recurrence.rule, time: recurrence.time, nextOccurrenceAt: null } : undefined,
      id: `task-${crypto.randomUUID()}`,
      // Mock mode only: the database numbers real cards.
      ticketLabel: getNextMockTicketLabel(
        currentBusiness.id,
        Object.values(tasksByStatus)
          .flat()
          .map((task) => task.ticketLabel),
      ),
      businessId: currentBusiness.id,
      assignedByName: currentUser.name,
      parentTaskId,
      latestNote: note,
      attachments: [],
      deferralCount: 0,
    };

    await createKanbanTask(formValues);
    setTasksByStatus((previousTasksByStatus) => ({
      ...previousTasksByStatus,
      [newTask.status]: [newTask, ...previousTasksByStatus[newTask.status]],
    }));
    const turnaroundSummary = newTask.estimatedTurnaround
      ? `, est. ${formatEstimatedTurnaround(newTask.estimatedTurnaround)}`
      : "";
    await recordAuditLogEntry(
      newTask,
      "created",
      `Created in ${getColumnTitle(newTask.status)} for ${newTask.ownerName}${turnaroundSummary}`,
      note || CREATED_WITHOUT_NOTE,
    );
    if (recurrence) {
      await recordAuditLogEntry(newTask, "edited", "Repeat set", `Repeats ${describeRecurrence(recurrence.rule, recurrence.time)}.`);
    }
    return newTask.id;
  }

  function assertTaskInCurrentBusiness(task: Pick<KanbanTask, "businessId">) {
    assertKanbanPermission(
      boardBusinessIds.has(task.businessId),
      `This card belongs to another business and can't be changed from ${currentBusiness.shortName}.`,
    );
  }

  function getTaskPermissions(task: KanbanTask) {
    return getKanbanTaskPermissions(currentUser, withReviewSteps(task), allTeamMembers, hasPermission("card_helpers"));
  }

  function getMoveDeniedReason(task: KanbanTask, newStatus: KanbanStatus) {
    return getTaskMoveDeniedReason(currentUser, withReviewSteps(task), newStatus, allTeamMembers);
  }

  function withReviewSteps(task: KanbanTask): KanbanTask {
    return {
      ...task,
      reviewStepNames: getReviewStepNames(task, allTeamMembers, getMockReviewFlowNames(task.businessId)),
      ...getStandInFields(task, standIns, allTeamMembers, getCentralToday()),
    };
  }

  async function approveReviewStep(task: KanbanTask, expectedReviewerName: string, note: string, files: File[] = []) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(task.reviewerName === expectedReviewerName, "This card moved on. Reload the page.");
    assertKanbanPermission(
      getTaskPermissions(task).canReview,
      "Only this step's approver or an admin can approve or return this card.",
    );
    const nextApproverName = getNextApproverName(withReviewSteps(task), allTeamMembers);
    assertKanbanPermission(nextApproverName !== null, "This is the last approval. Use Approve.");

    // TODO: Mock mode only; live mode calls kanban_approve_review_step.
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, {
        reviewerName: nextApproverName ?? undefined,
        reviewApprovedNames: [...(task.reviewApprovedNames ?? []), expectedReviewerName],
        latestNote: note,
      }),
    );
    const activityId = await recordAuditLogEntry(task, "moved", "Approved a step", note, [], undefined, {
      reviewMove: "approved-step",
      approvedForName: expectedReviewerName,
    });
    await addUpdateFiles(task, files, activityId, note);
  }

  async function setTaskReviewApprovers(task: KanbanTask, approverNames: string[] | null, note: string) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(currentUser.role === "admin", "Only an admin can change who approves cards.");

    const changedTask = withReviewSteps({ ...task, reviewApproverNames: approverNames ?? undefined });
    const approvedNames = task.reviewApprovedNames ?? [];
    const pendingName = changedTask.reviewStepNames?.find((name) => !approvedNames.includes(name));
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, {
        reviewApproverNames: approverNames ?? undefined,
        reviewerName: task.status === "needs-review" ? (pendingName ?? task.reviewerName) : task.reviewerName,
        latestNote: note,
      }),
    );
    await recordAuditLogEntry(task, "update", "Approvers changed", note);
    return true;
  }

  async function updateTask(task: KanbanTask, formValues: KanbanTaskFormValues) {
    assertTaskInCurrentBusiness(task);
    const taskPermissions = getTaskPermissions(task);
    assertKanbanPermission(taskPermissions.canEdit, "You don't have permission to edit this card.");
    assertKanbanPermission(
      formValues.ownerName === task.ownerName || taskPermissions.canChangeOwner,
      "You don't have permission to reassign this card.",
    );

    // Status is never changed by an edit: it changes by moving the card, where stage gates apply.
    const editedFields: KanbanTaskEditableFields = {
      title: formValues.title,
      description: formValues.description,
      ownerName: formValues.ownerName,
      priority: formValues.priority,
      dueDate: formValues.dueDate,
      estimatedTurnaround: formValues.estimatedTurnaround,
    };
    const editSummary = describeTaskEdits(task, editedFields);

    await updateKanbanTask(task.id, formValues);
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, {
        ...editedFields,
        // The note is optional; without one the card keeps its latest note, as in the database.
        latestNote: formValues.note || task.latestNote,
      }),
    );
    await recordAuditLogEntry({ ...task, ...editedFields }, "edited", editSummary, formValues.note || "Details edited.");
    return true;
  }

  async function renameTask(task: KanbanTask, title: string, note: string) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(
      getTaskPermissions(task).canRename,
      "You don't have permission to rename this card.",
    );
    await renameKanbanTask(task.id, title, note);
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, { title, latestNote: note }),
    );
    await recordAuditLogEntry({ id: task.id, title, businessId: task.businessId }, "renamed", `Renamed from “${task.title}”`, note);
  }

  // Mock mode only keeps the rule; the database works out when the card comes back.
  async function setTaskRecurrence(task: KanbanTask, values: KanbanRecurrenceFormValues) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(getTaskPermissions(task).canEdit, "Only department heads and admins can change how a card repeats.");
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, {
        recurrence: values ? { rule: values.rule, time: values.time, nextOccurrenceAt: null } : undefined,
      }),
    );
    await recordAuditLogEntry(
      task,
      "edited",
      values ? "Repeat set" : "Repeat removed",
      values ? `Repeats ${describeRecurrence(values.rule, values.time)}.` : "This card no longer repeats.",
    );
  }

  async function changeTaskOwner(task: KanbanTask, ownerName: string, note: string) {
    assertTaskInCurrentBusiness(task);
    if (task.ownerName === ownerName) {
      return;
    }

    assertKanbanPermission(
      getTaskPermissions(task).canChangeOwner,
      "You don't have permission to reassign this card.",
    );
    await changeKanbanTaskOwner(task.id, ownerName, note);
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, { ownerName, assignedByName: currentUser.name, latestNote: note }),
    );
    await recordAuditLogEntry(task, "owner-changed", `Owner: ${task.ownerName} → ${ownerName}`, note);
  }

  /** Mock mode: the helper list and checkboxes change in this browser tab only. */
  async function updateCardHelpers(task: KanbanTask, formValues: CardHelpersFormValues): Promise<string | null> {
    assertKanbanPermission(
      getTaskPermissions(task).canManageHelpers,
      "You don't have permission to change the helpers on this card.",
    );
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, {
        helperNames: formValues.helperNames,
        helperOperations: formValues.operations,
      }),
    );
    return null;
  }

  async function archiveTask(task: KanbanTask, note: string) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(
      getTaskPermissions(task).canArchive,
      "You don't have permission to archive cards.",
    );
    await archiveKanbanTask(task.id, note);
    setTasksByStatus((previousTasksByStatus) => removeTaskById(previousTasksByStatus, task.id));
    setArchivedTasks((previousArchivedTasks) => [
      { ...task, latestNote: note, archivedAt: new Date().toISOString() },
      ...previousArchivedTasks,
    ]);
    await recordAuditLogEntry(task, "archived", `Archived from ${getColumnTitle(task.status)}`, note);
  }

  /** Adds files posted with an update to the card, linked to that update's activity entry. */
  async function addUpdateFiles(task: KanbanTask, files: File[], activityId: string, note: string) {
    if (files.length === 0) {
      return;
    }
    assertKanbanPermission(
      getTaskPermissions(task).canManageAttachments,
      "You don't have permission to add attachments to this card.",
    );
    const uploadedAttachments = (await uploadKanbanAttachments(task.id, files, currentUser.name, note)).map(
      (attachment) => ({ ...attachment, activityId }),
    );
    setTasksByStatus((previousTasksByStatus) => {
      const latestTask = findTaskById(previousTasksByStatus, task.id);
      return updateTaskById(previousTasksByStatus, task.id, {
        attachments: [...uploadedAttachments, ...(latestTask?.attachments ?? [])],
      });
    });
  }

  async function transitionTask(
    taskId: string,
    previousStatus: KanbanStatus,
    transition: KanbanStageTransition,
    files: File[] = [],
  ) {
    const currentStatus = findStatusOfDraggable(tasksByStatus, taskId);
    const task = currentStatus
      ? tasksByStatus[currentStatus].find((boardTask) => boardTask.id === taskId)
      : undefined;
    const newStatus = transition.status;

    if (!task || newStatus === previousStatus) {
      return;
    }

    assertTaskInCurrentBusiness(task);

    const moveDeniedReason = getMoveDeniedReason(withReviewSteps({ ...task, status: previousStatus }), newStatus);
    assertKanbanPermission(moveDeniedReason === null, moveDeniedReason ?? "");

    const stageTaskChanges = getStageTaskChanges(task, transition);

    await transitionKanbanTask(taskId, transition);
    setTasksByStatus((previousTasksByStatus) => {
      // Drags already previewed the card in its new column; buttons (approve, return) move it here.
      const tasksInNewColumn =
        currentStatus === newStatus
          ? previousTasksByStatus
          : moveTaskToStatus(previousTasksByStatus, taskId, newStatus, 0);

      return updateTaskById(tasksInNewColumn, taskId, stageTaskChanges);
    });
    const activityId = await recordAuditLogEntry(
      task,
      "moved",
      `${getColumnTitle(previousStatus)} → ${getColumnTitle(newStatus)}`,
      stageTaskChanges.latestNote ?? "",
      getStageAutoMentionHandles(transition),
      undefined,
      {
        reviewMove: getReviewMove(previousStatus, newStatus),
        // Same as the database: with extra approvers, the last approval is recorded as the step holder's.
        approvedForName:
          newStatus === "done" && task.reviewerName &&
          (withReviewSteps(task).reviewStandInName === currentUser.name ||
            (withReviewSteps(task).reviewStepNames?.includes(task.reviewerName) &&
              hasExtraApprovers(withReviewSteps(task), allTeamMembers)))
            ? task.reviewerName
            : undefined,
      },
    );
    await addUpdateFiles(task, files, activityId, stageTaskChanges.latestNote ?? "");
  }

  async function postDailyUpdate(task: KanbanTask, dailyUpdate: KanbanDailyUpdate, files: File[] = []) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(
      getTaskPermissions(task).canPostDailyUpdate,
      "Only the owner, a department head or an admin can post updates on cards in Working on It.",
    );

    const dailyUpdateNote = describeDailyUpdate(dailyUpdate);

    await postKanbanDailyUpdate(task.id, dailyUpdate);
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, {
        latestNote: dailyUpdateNote,
        lastDailyUpdateAt: new Date().toISOString(),
        dailyUpdateMissedOn: undefined,
      }),
    );
    const activityId = await recordAuditLogEntry(task, "daily-update", "Daily update", dailyUpdateNote);
    await addUpdateFiles(task, files, activityId, dailyUpdateNote);
    return true;
  }

  async function addTaskUpdate(task: KanbanTask, note: string, files: File[] = []) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(
      getTaskPermissions(task).canAddUpdate,
      "You don't have permission to post updates on this card.",
    );

    await postKanbanTaskUpdate(task.id, note);
    setTasksByStatus((previousTasksByStatus) =>
      updateTaskById(previousTasksByStatus, task.id, { latestNote: note }),
    );
    const activityId = await recordAuditLogEntry(task, "update", `Posted in ${getColumnTitle(task.status)}`, note);
    await addUpdateFiles(task, files, activityId, note);
    return true;
  }

  async function addUpdateComment(task: KanbanTask, parentActivityId: string, note: string) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(
      getTaskPermissions(task).canAddUpdate,
      "You don't have permission to comment on this card.",
    );

    await postKanbanUpdateComment(parentActivityId, note);
    await recordAuditLogEntry(task, "comment", "Commented on an update", note, [], parentActivityId);
    return true;
  }

  async function attachFiles(task: KanbanTask, files: File[], note: string) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(
      getTaskPermissions(task).canManageAttachments,
      "You don't have permission to add attachments to this card.",
    );
    assertKanbanPermission(
      files.every((file) => file.size <= MAX_ATTACHMENT_SIZE_BYTES),
      `Each file must be ${formatFileSize(MAX_ATTACHMENT_SIZE_BYTES)} or smaller.`,
    );

    const uploadedAttachments = await uploadKanbanAttachments(task.id, files, currentUser.name, note);
    setTasksByStatus((previousTasksByStatus) => {
      const status = findStatusOfDraggable(previousTasksByStatus, task.id);
      const latestTask = status
        ? previousTasksByStatus[status].find((boardTask) => boardTask.id === task.id)
        : undefined;

      return updateTaskById(previousTasksByStatus, task.id, {
        attachments: [...uploadedAttachments, ...(latestTask?.attachments ?? [])],
        latestNote: note,
      });
    });
    await recordAuditLogEntry(
      task,
      "attached",
      `Attached ${uploadedAttachments.map((attachment) => attachment.fileName).join(", ")}`,
      note,
    );
  }

  async function removeAttachment(task: KanbanTask, attachment: KanbanAttachment, note: string) {
    assertTaskInCurrentBusiness(task);
    assertKanbanPermission(
      getTaskPermissions(task).canManageAttachments,
      "You don't have permission to remove attachments from this card.",
    );

    await removeKanbanAttachment(task.id, attachment.id, note);
    setTasksByStatus((previousTasksByStatus) => {
      const status = findStatusOfDraggable(previousTasksByStatus, task.id);
      const latestTask = status
        ? previousTasksByStatus[status].find((boardTask) => boardTask.id === task.id)
        : undefined;

      return updateTaskById(previousTasksByStatus, task.id, {
        attachments: (latestTask?.attachments ?? []).filter(
          (taskAttachment) => taskAttachment.id !== attachment.id,
        ),
        latestNote: note,
      });
    });
    URL.revokeObjectURL(attachment.url);
    await recordAuditLogEntry(task, "attachment-removed", `Removed ${attachment.fileName}`, note);
  }

  return (
    <KanbanBoardContext.Provider
      value={{
        // Sample cards are there from the start.
        loadState: { status: "ready" },
        isBoardCurrent: true,
        reloadBoard: () => undefined,
        teamMembers,
        assignableTeamMembers,
        mentionables,
        tasksByStatus: businessTasksByStatus,
        allTasksByStatus: tasksWithReviewSteps,
        archivedTasks: businessArchivedTasks,
        auditLogEntries: businessAuditLogEntries,
        setTasksByStatus,
        approveReviewStep,
        setTaskReviewApprovers,
        createTask,
        updateTask,
        renameTask,
        setTaskRecurrence,
        changeTaskOwner,
        updateCardHelpers,
        archiveTask,
        transitionTask,
        // Mock order lives only in this browser, so there is nothing to save.
        reorderTask: async () => undefined,
        postDailyUpdate,
        addTaskUpdate,
        addUpdateComment,
        attachFiles,
        removeAttachment,
        getTaskPermissions,
        getMoveDeniedReason,
      }}
    >
      {children}
    </KanbanBoardContext.Provider>
  );
}

export function useKanbanBoard(): KanbanBoardContextValue {
  const kanbanBoardContext = useContext(KanbanBoardContext);

  if (!kanbanBoardContext) {
    throw new Error("useKanbanBoard must be used inside <KanbanBoardProvider>.");
  }

  return kanbanBoardContext;
}
