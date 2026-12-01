import { Check, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AttendanceButtonProps } from "@/types/meeting";

/** "I attended" for a meeting that has started, or "Undo" once it's marked. */
export default function AttendanceButton({ meetingTitle, isAttended, isSaving, onChange }: AttendanceButtonProps) {
  return (
    <Button
      variant={isAttended ? "ghost" : "outline"}
      size="sm"
      className="shrink-0"
      disabled={isSaving}
      aria-label={isAttended ? `Undo attended for ${meetingTitle}` : `I attended ${meetingTitle}`}
      onClick={() => onChange(!isAttended)}
    >
      {isAttended ? <Undo2 aria-hidden /> : <Check aria-hidden />}
      {isAttended ? "Undo" : "I attended"}
    </Button>
  );
}
