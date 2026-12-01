"use client";

import { Check } from "lucide-react";
import { useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { AttendanceButtonProps } from "@/types/meeting";

/**
 * "I attended" for a meeting that has started, or "Attended" once it's marked. It asks first,
 * because attendance can't be undone.
 */
export default function AttendanceButton({ meetingTitle, isAttended, isSaving, onConfirm }: AttendanceButtonProps) {
  // Stays on the page when the button becomes "Attended", so keyboard focus isn't lost.
  const containerRef = useRef<HTMLSpanElement>(null);

  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);

  function handleClickConfirm() {
    setIsConfirmationOpen(false);
    onConfirm();
  }

  return (
    <span ref={containerRef} tabIndex={-1} className="shrink-0 outline-none">
      {isAttended ? (
        <span className="flex h-7 items-center gap-1 px-1 text-xs text-muted-foreground">
          <Check aria-hidden className="size-3.5 text-primary" />
          Attended
        </span>
      ) : (
        <Button
          variant="outline"
          size="sm"
          disabled={isSaving}
          aria-label={`I attended ${meetingTitle}`}
          onClick={() => setIsConfirmationOpen(true)}
        >
          <Check aria-hidden />I attended
        </Button>
      )}

      <AlertDialog open={isConfirmationOpen} onOpenChange={setIsConfirmationOpen}>
        <AlertDialogContent finalFocus={containerRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>Did you attend {meetingTitle}?</AlertDialogTitle>
            <AlertDialogDescription>
              Everyone in the meeting will see that you attended. This can&rsquo;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not now</AlertDialogCancel>
            <AlertDialogAction onClick={handleClickConfirm}>
              <Check aria-hidden />
              Yes, I attended
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </span>
  );
}
