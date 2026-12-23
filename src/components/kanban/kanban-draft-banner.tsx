import { History, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type KanbanDraftBannerProps = {
  onClickRestore: () => void;
  onClickDiscard: () => void;
};

/** Offers back what was typed into this form before and never saved. */
export default function KanbanDraftBanner({ onClickRestore, onClickDiscard }: KanbanDraftBannerProps) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 rounded-md bg-amber-100 px-3 py-2 text-sm dark:bg-amber-500/15">
      <History aria-hidden className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">You have unsaved text from before.</p>
      <Button type="button" size="sm" variant="outline" onClick={onClickRestore}>
        <RotateCcw aria-hidden />
        Restore
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onClickDiscard}>
        <Trash2 aria-hidden />
        Discard
      </Button>
    </div>
  );
}
