"use client";

import { useMemo } from "react";
import RequestErrorNotice from "@/components/request-error-notice";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { renderPreviewHtml, renderPreviewSubject } from "@/lib/report-template-preview";
import type { RequestErrorDescription } from "@/types/request-error";
import type { PreviewData, PreviewDataSource } from "@/types/report-templates";

type ReportTemplatePreviewProps = {
  subject: string;
  body: string;
  dataSource: PreviewDataSource;
  onChangeDataSource: (nextSource: PreviewDataSource) => void;
  /** The data to show, or null while live data is loading. */
  previewData: PreviewData | null;
  loadError: RequestErrorDescription | null;
};

const DATA_SOURCE_DESCRIPTIONS: Record<PreviewDataSource, string> = {
  sample: "Sample data, so every section shows. Real emails use each person's own cards.",
  live: "Live data: the cards this email would use right now. Person emails use your own cards; leadership emails use the whole business.",
};

function hasAnyCards(previewData: PreviewData): boolean {
  return Object.values(previewData.stages).some((cards) => cards && cards.length > 0);
}

/**
 * The email as it will look. Every piece of text is escaped by the preview renderer, so the HTML it returns
 * is safe to show here.
 */
export default function ReportTemplatePreview({
  subject,
  body,
  dataSource,
  onChangeDataSource,
  previewData,
  loadError,
}: ReportTemplatePreviewProps) {
  const previewSubject = useMemo(
    () => (previewData ? renderPreviewSubject(subject, previewData) : ""),
    [subject, previewData],
  );
  const previewHtml = useMemo(() => (previewData ? renderPreviewHtml(body, previewData) : ""), [body, previewData]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{DATA_SOURCE_DESCRIPTIONS[dataSource]}</p>
        <ToggleGroup
          aria-label="Preview data"
          value={[dataSource]}
          onValueChange={(selectedSources: PreviewDataSource[]) => {
            if (selectedSources.length > 0) onChangeDataSource(selectedSources[0]);
          }}
        >
          <ToggleGroupItem value="sample">Sample data</ToggleGroupItem>
          <ToggleGroupItem value="live">Live data</ToggleGroupItem>
        </ToggleGroup>
      </div>

      {loadError && <RequestErrorNotice error={loadError} />}
      {!loadError && !previewData && <p className="text-sm text-muted-foreground">Loading live data…</p>}
      {!loadError && previewData && dataSource === "live" && !hasAnyCards(previewData) && (
        <p className="text-sm text-muted-foreground">
          No cards for this period yet. Real emails are skipped when there is nothing to report.
        </p>
      )}

      {!loadError && previewData && (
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
      )}
    </div>
  );
}
