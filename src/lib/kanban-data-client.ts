import {
  addCardTemplate as addLiveCardTemplate,
  deleteCardTemplate as deleteLiveCardTemplate,
  getMyCardTemplates,
  updateCardTemplate as updateLiveCardTemplate,
} from "@/api/card-templates";
import { getTaskReceipts, markActivitySeen } from "@/api/activity-receipts";
import {
  addSavedView as addLiveSavedView,
  deleteSavedView as deleteLiveSavedView,
  getMySavedViews,
  renameSavedView as renameLiveSavedView,
} from "@/api/saved-views";
import { findTicket } from "@/api/tickets";
import { getMockCardTemplates, setMockCardTemplates } from "@/data/mock-card-templates";
import { getMockSavedViews, setMockSavedViews } from "@/data/mock-saved-views";
import type { ActivityReceipt } from "@/types/activity-receipt";
import type { KanbanAuditLogEntry } from "@/types/audit-log";
import type { DataMode } from "@/types/data-mode";
import type {
  KanbanCardTemplatesClient,
  KanbanDataClient,
  KanbanSavedViewsClient,
  KanbanTaskReceiptsClient,
} from "@/types/kanban-data-client";

/** Sample data: the first person notified has seen each update. */
function buildMockReceipts(auditLogEntries: readonly KanbanAuditLogEntry[]): ActivityReceipt[] {
  return auditLogEntries.flatMap((auditLogEntry) =>
    auditLogEntry.mentionedNames
      .filter((mentionedName) => mentionedName !== auditLogEntry.actorName)
      .map((mentionedName, mentionedIndex) => ({
        activityId: auditLogEntry.id,
        recipientId: mentionedName,
        recipientName: mentionedName,
        seenAt: mentionedIndex === 0 ? auditLogEntry.occurredAt : null,
      })),
  );
}

/** Sample data keeps saved views for this tab only, per signed-in person. */
function createMockSavedViewsClient(userId: string): KanbanSavedViewsClient {
  return {
    async listSavedViews() {
      return getMockSavedViews(userId);
    },
    async addSavedView(name, filters) {
      const addedView = { id: crypto.randomUUID(), name, filters };
      setMockSavedViews(userId, [...getMockSavedViews(userId), addedView]);
      return addedView;
    },
    async renameSavedView(savedViewId, name) {
      setMockSavedViews(
        userId,
        getMockSavedViews(userId).map((savedView) => (savedView.id === savedViewId ? { ...savedView, name } : savedView)),
      );
    },
    async deleteSavedView(savedViewId) {
      setMockSavedViews(userId, getMockSavedViews(userId).filter((savedView) => savedView.id !== savedViewId));
    },
  };
}

/** Live mode keeps saved views on the signed-in person's account. */
const LIVE_SAVED_VIEWS_CLIENT: KanbanSavedViewsClient = {
  listSavedViews: getMySavedViews,
  addSavedView: addLiveSavedView,
  renameSavedView: renameLiveSavedView,
  deleteSavedView: deleteLiveSavedView,
};

/** Sample data keeps card templates for this tab only, per signed-in person. */
function createMockCardTemplatesClient(userId: string): KanbanCardTemplatesClient {
  return {
    async listCardTemplates() {
      return getMockCardTemplates(userId);
    },
    async addCardTemplate(name, fields) {
      const addedTemplate = { id: crypto.randomUUID(), name, fields };
      setMockCardTemplates(userId, [...getMockCardTemplates(userId), addedTemplate]);
      return addedTemplate;
    },
    async updateCardTemplate(cardTemplateId, name, fields) {
      setMockCardTemplates(
        userId,
        getMockCardTemplates(userId).map((cardTemplate) =>
          cardTemplate.id === cardTemplateId ? { ...cardTemplate, name, fields } : cardTemplate,
        ),
      );
    },
    async deleteCardTemplate(cardTemplateId) {
      setMockCardTemplates(userId, getMockCardTemplates(userId).filter((cardTemplate) => cardTemplate.id !== cardTemplateId));
    },
  };
}

/** Live mode keeps card templates on the signed-in person's account. */
const LIVE_CARD_TEMPLATES_CLIENT: KanbanCardTemplatesClient = {
  listCardTemplates: getMyCardTemplates,
  addCardTemplate: addLiveCardTemplate,
  updateCardTemplate: updateLiveCardTemplate,
  deleteCardTemplate: deleteLiveCardTemplate,
};

const LIVE_TASK_RECEIPTS_CLIENT: KanbanTaskReceiptsClient = {
  source: "stored",
  getTaskReceipts,
  markActivitySeen,
};

const MOCK_TASK_RECEIPTS_CLIENT: KanbanTaskReceiptsClient = {
  source: "activityLog",
  buildReceipts: buildMockReceipts,
};

/**
 * Builds what the Kanban board reads from the portal, for the current data mode and signed-in person.
 * Mock mode keeps saved views and templates in this tab; live mode stores them on the account.
 */
export function createKanbanDataClient(
  dataMode: DataMode,
  currentUserId: string,
  recordActivity: KanbanDataClient["recordActivity"],
): KanbanDataClient {
  if (dataMode === "live") {
    return {
      savedViews: LIVE_SAVED_VIEWS_CLIENT,
      cardTemplates: LIVE_CARD_TEMPLATES_CLIENT,
      taskReceipts: LIVE_TASK_RECEIPTS_CLIENT,
      findTicket: (ticketLabel) => findTicket(ticketLabel, dataMode),
      recordActivity,
    };
  }

  return {
    savedViews: createMockSavedViewsClient(currentUserId),
    cardTemplates: createMockCardTemplatesClient(currentUserId),
    taskReceipts: MOCK_TASK_RECEIPTS_CLIENT,
    findTicket: (ticketLabel) => findTicket(ticketLabel, dataMode),
    recordActivity,
  };
}
