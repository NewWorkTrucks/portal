import { PortalKanbanBoardDataProvider } from "@/components/portal-kanban-board-data-provider";

export default function KanbanLayout({ children }: LayoutProps<"/kanban">) {
  return <PortalKanbanBoardDataProvider>{children}</PortalKanbanBoardDataProvider>;
}
