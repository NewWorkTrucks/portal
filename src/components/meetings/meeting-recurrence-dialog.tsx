import KanbanRecurrenceForm from "@/components/forms/kanban-recurrence-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MeetingRecurrenceDialogProps } from "@/types/meeting";

// The meeting has its own start time, so the form's time is hidden and not used.
const UNUSED_TIME = "00:00";

/** Wraps the repeat form cards use, for one meeting. */
export default function MeetingRecurrenceDialog({
  meetingTitle,
  startDate,
  rule,
  isOpen,
  onOpenChange,
  onSubmit,
}: MeetingRecurrenceDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Repeat</DialogTitle>
          <DialogDescription>How often &ldquo;{meetingTitle}&rdquo; repeats, from the date you chose.</DialogDescription>
        </DialogHeader>
        {isOpen && (
          <KanbanRecurrenceForm
            initialRecurrence={rule ? { rule, time: UNUSED_TIME, nextOccurrenceAt: null } : null}
            today={startDate}
            isTimeHidden
            onSubmit={(recurrenceValues) => onSubmit(recurrenceValues?.rule ?? null)}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
