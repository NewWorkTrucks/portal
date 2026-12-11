"use client";

import { useEffect, useState } from "react";
import { Eye, PencilLine } from "lucide-react";
import { getReportTemplates, resetReportTemplate, saveReportTemplate } from "@/api/report-templates";
import ReportTemplateForm from "@/components/forms/report-template-form";
import RequestErrorNotice from "@/components/request-error-notice";
import ReportTemplatePreview from "@/components/reports/report-template-preview";
import SettingsSection from "@/components/settings/settings-section";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDataMode } from "@/components/data-mode-provider";
import { REPORT_TEMPLATE_OPTIONS } from "@/constants/report-templates";
import { describeRequestError } from "@/lib/request-error";
import type { RequestErrorDescription } from "@/types/request-error";
import type { ReportTemplateKey, ReportTemplateRow } from "@/types/report-templates";

type TemplateView = "edit" | "preview";

type ReportDraft = {
  subject: string;
  body: string;
};

const DEFAULT_TEMPLATE_KEY: ReportTemplateKey = "daily-person";

/**
 * Editor for the six report templates, shared by the whole company. Edit and Preview are separate full-width
 * views; the preview shows the unsaved draft with sample data, as the server will send it.
 */
export default function ReportTemplatesSection() {
  const { dataMode } = useDataMode();
  const [templates, setTemplates] = useState<ReportTemplateRow[]>([]);
  const [selectedKey, setSelectedKey] = useState<ReportTemplateKey>(DEFAULT_TEMPLATE_KEY);
  const [templateView, setTemplateView] = useState<TemplateView>("edit");
  const [draft, setDraft] = useState<ReportDraft | null>(null);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(dataMode === "live");
  const [loadError, setLoadError] = useState<RequestErrorDescription | null>(null);

  const selectedTemplate = templates.find((template) => template.key === selectedKey);

  function reloadTemplates(isCancelled: () => boolean = () => false) {
    return getReportTemplates()
      .then((loadedTemplates) => {
        if (!isCancelled()) {
          setTemplates(loadedTemplates);
          setLoadError(null);
        }
      })
      .catch((templateLoadError: unknown) => {
        if (!isCancelled()) {
          setLoadError(describeRequestError(templateLoadError, "load the report templates"));
        }
      })
      .finally(() => {
        if (!isCancelled()) {
          setIsLoadingTemplates(false);
        }
      });
  }

  useEffect(() => {
    if (dataMode !== "live") {
      return;
    }
    let isCancelled = false;
    void reloadTemplates(() => isCancelled);
    return () => {
      isCancelled = true;
    };
  }, [dataMode]);

  function handleClickSelectTemplate(nextKey: ReportTemplateKey) {
    setSelectedKey(nextKey);
    setDraft(null);
  }

  // Clicking the open view would clear the group, but one view is always shown.
  function handleChangeTemplateView(selectedViews: TemplateView[]) {
    if (selectedViews.length > 0) {
      setTemplateView(selectedViews[0]);
    }
  }

  function handleDraftChange(nextDraft: ReportDraft) {
    setDraft(nextDraft);
  }

  async function handleSaveTemplate(nextDraft: ReportDraft): Promise<RequestErrorDescription | null> {
    const saveError = await saveReportTemplate(selectedKey, nextDraft.subject, nextDraft.body);
    if (!saveError) {
      setDraft(null);
      await reloadTemplates();
    }
    return saveError;
  }

  async function handleResetTemplate(): Promise<RequestErrorDescription | null> {
    const resetError = await resetReportTemplate(selectedKey);
    if (!resetError) {
      setDraft(null);
      await reloadTemplates();
    }
    return resetError;
  }

  if (dataMode !== "live") {
    return (
      <SettingsSection title="Email templates" description="Edit what each report says. Available in live mode.">
        <p className="text-sm text-muted-foreground">Report templates load in live mode.</p>
      </SettingsSection>
    );
  }

  return (
    <SettingsSection
      title="Email templates"
      description="One set for the whole company. Each template is the text of one email: placeholders are filled in for each person when the email is sent. Saving applies to the next email; emails already queued use the version saved when they were built."
    >
      {isLoadingTemplates && <p className="text-sm text-muted-foreground">Loading templates…</p>}
      {loadError && <RequestErrorNotice error={loadError} />}
      {!isLoadingTemplates && selectedTemplate && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div role="group" aria-label="Choose a template" className="flex flex-wrap gap-2">
              {REPORT_TEMPLATE_OPTIONS.map((templateOption) => {
                const isSelected = templateOption.key === selectedKey;
                return (
                  <button
                    key={templateOption.key}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleClickSelectTemplate(templateOption.key)}
                    className={`rounded-md border px-3 py-1.5 text-sm ${isSelected ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent"}`}
                  >
                    {templateOption.label}
                  </button>
                );
              })}
            </div>
            <ToggleGroup aria-label="Template view" value={[templateView]} onValueChange={handleChangeTemplateView}>
              <ToggleGroupItem value="edit">
                <PencilLine aria-hidden />
                Edit
              </ToggleGroupItem>
              <ToggleGroupItem value="preview">
                <Eye aria-hidden />
                Preview
              </ToggleGroupItem>
            </ToggleGroup>
          </div>

          <p className="text-xs text-muted-foreground">
            {selectedTemplate.isCustom
              ? `Edited by ${selectedTemplate.updatedByName ?? "someone on the team"}${selectedTemplate.updatedAt ? ` · ${new Date(selectedTemplate.updatedAt).toLocaleString()}` : ""}`
              : "Using the default template."}
          </p>

          {/* The editor stays mounted while previewing, so unsaved edits survive the switch. */}
          <div className={templateView === "edit" ? undefined : "hidden"}>
            <ReportTemplateForm
              key={`${selectedKey}-${selectedTemplate.updatedAt ?? "default"}`}
              savedSubject={selectedTemplate.subject}
              savedBody={selectedTemplate.body}
              isCustom={selectedTemplate.isCustom}
              onDraftChange={handleDraftChange}
              onSave={handleSaveTemplate}
              onReset={handleResetTemplate}
            />
          </div>
          {templateView === "preview" && (
            <ReportTemplatePreview
              subject={draft?.subject ?? selectedTemplate.subject}
              body={draft?.body ?? selectedTemplate.body}
            />
          )}
        </div>
      )}
    </SettingsSection>
  );
}
