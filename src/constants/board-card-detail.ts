import { Rows2, Rows4 } from "lucide-react";
import type { BoardScopeOption } from "@/types/board-scope";
import type { BoardCardDetail } from "@/types/device-preferences";

/** How much each card on the board shows. */
export const BOARD_CARD_DETAIL_OPTIONS: BoardScopeOption<BoardCardDetail>[] = [
  { value: "calm", label: "Calm", description: "The essentials, with the rest in a preview", Icon: Rows2 },
  { value: "full", label: "Full", description: "Every detail on the card", Icon: Rows4 },
];
