"use client";

import ReviewApproversForm from "@/components/forms/review-approvers-form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ReviewApproversDialogProps } from "@/types/kanban-review";

/** Wraps the approvers form for one card or a business's default. */
export default function ReviewApproversDialog({
  title,
  description,
  isOpen,
  onOpenChange,
  ...formProps
}: ReviewApproversDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {isOpen && <ReviewApproversForm {...formProps} onCancel={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
