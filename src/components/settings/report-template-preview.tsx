"use client";

import { useMemo } from "react";
import { SAMPLE_PREVIEW_DATA } from "@/constants/report-templates";
import { renderPreviewHtml, renderPreviewSubject } from "@/lib/report-template-preview";

type ReportTemplatePreviewProps = {
  subject: string;
  body: string;
};

/**
 * The email as it will look, with sample data. Every piece of text is escaped by the preview renderer,
 * so the HTML it returns is safe to show here.
 */
export default function ReportTemplatePreview({ subject, body }: ReportTemplatePreviewProps) {
  const previewSubject = useMemo(() => renderPreviewSubject(subject, SAMPLE_PREVIEW_DATA), [subject]);
  const previewHtml = useMemo(() => renderPreviewHtml(body, SAMPLE_PREVIEW_DATA), [body]);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">Preview with sample data. Real emails use each person&apos;s own cards.</p>
      <div className="rounded-lg bg-muted p-3">
        <div className="mx-auto overflow-hidden rounded-md border bg-card text-card-foreground">
          <div className="border-b px-4 py-2 text-xs text-muted-foreground">
            <p>From: FFL Portal &lt;reports@nwtos.com&gt;</p>
            <p>Reply-To: miggy@newworktrucks.com</p>
            <p className="mt-1 text-sm font-medium text-foreground">{previewSubject || "(no subject)"}</p>
          </div>
          <div className="h-1 bg-primary" />
          <div className="px-4 py-3 text-sm leading-relaxed" dangerouslySetInnerHTML={{ __html: previewHtml }} />
        </div>
      </div>
    </div>
  );
}
