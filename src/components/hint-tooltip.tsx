"use client";

import ShortcutKeys from "@/components/shortcut-keys";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { HintTooltipProps } from "@/types/keyboard-shortcut";

/** A short tooltip: the name, plus its shortcut if it has one. The child still needs its own aria-label. */
export default function HintTooltip({ label, shortcutId, side = "top", isDisabled = false, children }: HintTooltipProps) {
  return (
    <Tooltip disabled={isDisabled}>
      <TooltipTrigger render={children} />
      <TooltipContent side={side} align="center" className="flex items-center gap-2 px-2 py-1">
        {label}
        {shortcutId && <ShortcutKeys shortcutId={shortcutId} />}
      </TooltipContent>
    </Tooltip>
  );
}
