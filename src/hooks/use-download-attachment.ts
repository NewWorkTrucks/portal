"use client";

import { useCallback } from "react";
import { downloadAttachment } from "@/api/attachments";
import { showRequestErrorToast } from "@/lib/toast";
import type { KanbanAttachment } from "@/types/attachment";

/** Downloads a file, and says why if it can't. */
export function useDownloadAttachment() {
  return useCallback(async (attachment: KanbanAttachment) => {
    try {
      await downloadAttachment(attachment);
    } catch (downloadError) {
      showRequestErrorToast(downloadError, `download ${attachment.fileName}`);
    }
  }, []);
}
