import type { ActivityReceipt, TaskReceiptsState } from "@/types/activity-receipt";
import type { KanbanAuditLogEntry } from "@/types/audit-log";
import type { ActivityEvent } from "@/types/access-log";
import type { CardTemplate, CardTemplateFields } from "@/types/card-template";
import type { KanbanTaskFilters } from "@/types/kanban-filters";
import type { SavedBoardView } from "@/types/saved-view";
import type { TicketLookup } from "@/types/ticket-lookup";

export type KanbanSavedViewsClient = {
  listSavedViews: () => Promise<SavedBoardView[]>;
  addSavedView: (name: string, filters: KanbanTaskFilters) => Promise<SavedBoardView>;
  renameSavedView: (savedViewId: string, name: string) => Promise<void>;
  deleteSavedView: (savedViewId: string) => Promise<void>;
};

export type KanbanCardTemplatesClient = {
  listCardTemplates: () => Promise<CardTemplate[]>;
  addCardTemplate: (name: string, fields: CardTemplateFields) => Promise<CardTemplate>;
  updateCardTemplate: (cardTemplateId: string, name: string, fields: CardTemplateFields) => Promise<void>;
  deleteCardTemplate: (cardTemplateId: string) => Promise<void>;
};

/** Live mode stores receipts; sample data derives them from the card's audit log and keeps nothing. */
export type KanbanTaskReceiptsClient =
  | {
      source: "stored";
      getTaskReceipts: (taskId: string) => Promise<TaskReceiptsState>;
      markActivitySeen: (activityIds: string[]) => Promise<void>;
    }
  | {
      source: "activityLog";
      buildReceipts: (auditLogEntries: readonly KanbanAuditLogEntry[]) => ActivityReceipt[];
    };

/** Everything the Kanban board reads or writes outside its own card state. The portal supplies it. */
export type KanbanDataClient = {
  savedViews: KanbanSavedViewsClient;
  cardTemplates: KanbanCardTemplatesClient;
  taskReceipts: KanbanTaskReceiptsClient;
  findTicket: (ticketLabel: string) => Promise<TicketLookup>;
  recordActivity: (event: ActivityEvent, itemId?: string) => Promise<void>;
};
