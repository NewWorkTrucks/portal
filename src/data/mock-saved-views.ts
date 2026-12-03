import { EMPTY_KANBAN_TASK_FILTERS } from "@/constants/kanban-filters";
import type { SavedBoardView } from "@/types/saved-view";

const MOCK_STARTER_SAVED_VIEWS: SavedBoardView[] = [
  {
    id: "saved-view-overdue-high",
    name: "Overdue, high priority",
    filters: { ...EMPTY_KANBAN_TASK_FILTERS, priorities: ["high"], dueDate: "overdue" },
  },
  {
    id: "saved-view-sam-this-week",
    name: "Sam's week",
    filters: { ...EMPTY_KANBAN_TASK_FILTERS, ownerNames: ["Sam"], dueDate: "due-next-7-days" },
  },
];

// Sample data keeps each person's views for as long as the tab is open, like the database would.
const mockSavedViewsByUserId = new Map<string, SavedBoardView[]>();

export function getMockSavedViews(userId: string): SavedBoardView[] {
  return mockSavedViewsByUserId.get(userId) ?? MOCK_STARTER_SAVED_VIEWS;
}

export function setMockSavedViews(userId: string, savedViews: SavedBoardView[]) {
  mockSavedViewsByUserId.set(userId, savedViews);
}
