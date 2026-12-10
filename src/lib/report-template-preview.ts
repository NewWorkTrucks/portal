import { ALL_REPORT_PLACEHOLDERS, REPORT_STAGE_EXPLANATIONS } from "@/constants/report-templates";
import type { PreviewCard, PreviewData, ReportStage } from "@/types/report-templates";

/**
 * Mirrors the server's renderer for the editor's preview, so the preview shows what the email will say.
 * Keep the two in step: the server is the one that sends.
 */
const TOKEN_PATTERN = /\{\{\s*([^{}]+?)\s*\}\}/g;
const STAGE_PREFIX = "stage:";
const STAGE_NAMES = Object.keys(REPORT_STAGE_EXPLANATIONS) as ReportStage[];

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => {
    const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return escapes[character] ?? character;
  });
}

/** Placeholders the template uses that aren't known. Saving is refused while this isn't empty. */
export function findUnknownPlaceholders(templateText: string): string[] {
  return [...templateText.matchAll(TOKEN_PATTERN)]
    .map((match) => match[1] ?? "")
    .filter((name) => {
      if (name.startsWith(STAGE_PREFIX)) return !STAGE_NAMES.includes(name.slice(STAGE_PREFIX.length) as ReportStage);
      return !ALL_REPORT_PLACEHOLDERS.includes(name);
    });
}

function renderStageHtml(stage: ReportStage, cards: PreviewCard[]): string | null {
  if (cards.length === 0) return null;
  const { label, explanation } = REPORT_STAGE_EXPLANATIONS[stage];
  const items = cards
    .map((card) => {
      const details = escapeHtml(
        [card.ownerName, card.businessShortName, card.daysInStage, card.dueDate && `due ${card.dueDate}`]
          .filter(Boolean)
          .join(" · "),
      );
      const note = card.latestNote
        ? `<br><span style="color:#5f6b7a">&ldquo;${escapeHtml(card.latestNote.slice(0, 120))}&rdquo;</span>`
        : "";
      return `<li style="margin:0 0 6px"><span style="color:#0f7a5a">${escapeHtml(card.title)}</span>${details ? ` <span style="color:#5f6b7a">· ${details}</span>` : ""}${note}</li>`;
    })
    .join("");
  return `<div style="margin:12px 0"><div style="font-weight:600">${escapeHtml(label)} (${cards.length})</div><div style="color:#5f6b7a;font-size:13px;margin-bottom:4px">${escapeHtml(explanation)}</div><ul style="margin:0;padding-left:18px">${items}</ul></div>`;
}

function resolveTokenHtml(name: string, data: PreviewData): string | null {
  if (name.startsWith(STAGE_PREFIX)) {
    const stage = name.slice(STAGE_PREFIX.length) as ReportStage;
    return STAGE_NAMES.includes(stage) ? renderStageHtml(stage, data.stages[stage] ?? []) : null;
  }
  const value = data.values[name];
  if (!value) return null;
  if (name.endsWith("_link")) return `<span style="color:#0f7a5a;text-decoration:underline">${escapeHtml(value)}</span>`;
  return escapeHtml(value);
}

function renderLineHtml(templateLine: string, data: PreviewData): string | null {
  const matches = [...templateLine.matchAll(TOKEN_PATTERN)];
  const isOnlyPlaceholders = matches.length > 0 && templateLine.replace(TOKEN_PATTERN, "").trim() === "";
  if (isOnlyPlaceholders) {
    const resolved = matches.map((match) => resolveTokenHtml(match[1] ?? "", data));
    if (resolved.every((value) => value === null)) return null;
    return resolved.map((value) => value ?? "").join("");
  }
  let rendered = "";
  let lastIndex = 0;
  for (const match of matches) {
    rendered += escapeHtml(templateLine.slice(lastIndex, match.index));
    rendered += resolveTokenHtml(match[1] ?? "", data) ?? "";
    lastIndex = (match.index ?? 0) + match[0].length;
  }
  return rendered + escapeHtml(templateLine.slice(lastIndex));
}

/** The email body as HTML, the way the server builds it. */
export function renderPreviewHtml(bodyText: string, data: PreviewData): string {
  const blocks: string[] = [];
  for (const templateLine of bodyText.split("\n")) {
    const rendered = renderLineHtml(templateLine, data);
    if (rendered === null || rendered.trim() === "") continue;
    blocks.push(rendered.startsWith("<div") ? rendered : `<p style="margin:0 0 10px">${rendered}</p>`);
  }
  return blocks.join("");
}

/** The subject line as plain text. */
export function renderPreviewSubject(subjectText: string, data: PreviewData): string {
  return subjectText
    .replace(TOKEN_PATTERN, (_match, name: string) => (name.startsWith(STAGE_PREFIX) ? "" : (data.values[name] ?? "")))
    .trim();
}
