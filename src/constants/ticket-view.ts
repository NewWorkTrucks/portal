import { AppWindow, PanelRight } from "lucide-react";
import type { BoardScopeOption } from "@/types/board-scope";
import type { TicketView } from "@/types/device-preferences";

/** How a ticket opens from the board. */
export const TICKET_VIEW_OPTIONS: BoardScopeOption<TicketView>[] = [
  { value: "panel", label: "Side panel", description: "Beside the board", Icon: PanelRight },
  { value: "popup", label: "Pop-up", description: "Large, over the board", Icon: AppWindow },
];
