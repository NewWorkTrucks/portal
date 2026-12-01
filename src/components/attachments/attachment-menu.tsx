"use client";

import { Download, Ellipsis, FileMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDownloadAttachment } from "@/hooks/use-download-attachment";
import type { AttachmentMenuProps } from "@/types/attachment";

/** Download and Remove for one file. */
export default function AttachmentMenu({ attachment, canRemove, onRemove }: AttachmentMenuProps) {
  const downloadFile = useDownloadAttachment();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-xs"
            className="absolute top-1 right-1 bg-background text-foreground shadow-sm hover:bg-muted"
            aria-label={`More actions for ${attachment.fileName}`}
          />
        }
      >
        <Ellipsis aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onClick={() => void downloadFile(attachment)}>
          <Download aria-hidden />
          Download
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" disabled={!canRemove} onClick={() => onRemove(attachment)}>
          <FileMinus aria-hidden />
          Remove
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
