"use client";

import { useCallback } from "react";
import { downloadAttachment } from "@/api/attachments";
import { useRecordActivity } from "@/hooks/use-record-activity";
import { showRequestErrorToast } from "@/lib/toast";
import type { KanbanAttachment } from "@/types/attachment";

/** Downloads a file, records it in the access log, and says why if it can't. */
export function useDownloadAttachment() {
  const recordActivity = useRecordActivity();

  return useCallback(
    async (attachment: KanbanAttachment) => {
      try {
        await downloadAttachment(attachment);
        void recordActivity("download-file", attachment.id);
      } catch (downloadError) {
        showRequestErrorToast(downloadError, `download ${attachment.fileName}`);
      }
    },
    [recordActivity],
  );
}
