import { ALL_REPORT_PLACEHOLDERS, REPORT_STAGE_EXPLANATIONS } from "@/constants/report-templates";
import { parseRichNote } from "@/lib/rich-note";
import type { PreviewCard, PreviewData, ReportStage } from "@/types/report-templates";
import type { NoteBudget, RichNoteInline, RichNoteListItem } from "@/types/rich-note";

/**
 * Mirrors the server's renderer for the editor's preview, so the preview shows what the email will say.
 * Keep the two in step: the server is the one that sends.
 */
const TOKEN_PATTERN = /\{\{\s*([^{}]+?)\s*\}\}/g;
const STAGE_PREFIX = "stage:";
const STAGE_NAMES = Object.keys(REPORT_STAGE_EXPLANATIONS) as ReportStage[];
/** How many characters of a card's latest note a report shows before pointing to the card. */
const NOTE_MAX_LENGTH = 600;
const NOTE_CUT_NOTICE = "… (open the card to read the rest)";
const NOTE_STYLE = "margin:4px 0 0;color:#3e4c59;font-size:14px;line-height:1.5";
const NOTE_PARAGRAPH_STYLE = "margin:0 0 6px";
const NOTE_LIST_STYLE = "margin:0 0 6px;padding-left:20px";
const NOTE_LIST_ITEM_STYLE = "margin:0 0 2px";
const NOTE_CUT_NOTICE_STYLE = "margin:0;color:#5f6b7a;font-style:italic";

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => {
    const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return escapes[character] ?? character;
  });
}

/** Takes as much of `text` as the budget allows, ending at a whole word when it has to cut. */
function cutAtWord(text: string, budget: NoteBudget): string {
  if (text.length <= budget.remaining) {
    budget.remaining -= text.length;
    return text;
  }
  const cutText = text.slice(0, budget.remaining);
  const lastSpaceIndex = cutText.lastIndexOf(" ");
  budget.remaining = 0;
  budget.isCut = true;
  return (lastSpaceIndex > 0 ? cutText.slice(0, lastSpaceIndex) : cutText).trimEnd();
}

/** Writes inlines until the budget runs out; tags that open always close. */
function renderNoteInlinesHtml(inlines: RichNoteInline[], budget: NoteBudget): string {
  let html = "";
  for (const inline of inlines) {
    if (budget.remaining <= 0) {
      budget.isCut = true;
      break;
    }
    if (inline.kind === "break") {
      html += "<br>";
      continue;
    }
    if (inline.kind === "text") {
      html += escapeHtml(cutAtWord(inline.text, budget));
      continue;
    }
    const innerHtml = renderNoteInlinesHtml(inline.children, budget);
    if (!innerHtml) continue;
    if (inline.kind === "bold") html += `<strong>${innerHtml}</strong>`;
    else if (inline.kind === "italic") html += `<em>${innerHtml}</em>`;
    else html += `<a href="${escapeHtml(inline.href)}" style="color:#0f7a5a">${innerHtml}</a>`;
  }
  return html;
}

/** List items as nested <ul>/<ol>, one level deeper for each two spaces of indent. */
function renderNoteListHtml(listTag: "ul" | "ol", items: RichNoteListItem[], start: number, budget: NoteBudget): string {
  let html = "";
  let openDepth = -1;
  for (const item of items) {
    if (budget.remaining <= 0) {
      budget.isCut = true;
      break;
    }
    const depth = Math.min(item.depth, openDepth + 1);
    while (openDepth < depth) {
      const startAttribute = listTag === "ol" && openDepth === -1 && start !== 1 ? ` start="${start}"` : "";
      html += `<${listTag}${startAttribute} style="${NOTE_LIST_STYLE}">`;
      openDepth += 1;
    }
    while (openDepth > depth) {
      html += `</${listTag}>`;
      openDepth -= 1;
    }
    html += `<li style="${NOTE_LIST_ITEM_STYLE}">${renderNoteInlinesHtml(item.inlines, budget)}</li>`;
  }
  while (openDepth >= 0) {
    html += `</${listTag}>`;
    openDepth -= 1;
  }
  return html;
}

/** A note as email HTML with its paragraphs and lists kept, like the server's renderNoteAsHtml. */
function renderNoteHtml(note: string): string {
  const budget: NoteBudget = { remaining: NOTE_MAX_LENGTH, isCut: false };
  let html = "";
  for (const block of parseRichNote(note)) {
    if (budget.remaining <= 0) {
      budget.isCut = true;
      break;
    }
    if (block.kind === "paragraph") {
      html += `<p style="${NOTE_PARAGRAPH_STYLE}">${renderNoteInlinesHtml(block.inlines, budget)}</p>`;
    } else {
      html += renderNoteListHtml(block.kind === "bullet-list" ? "ul" : "ol", block.items, block.start, budget);
    }
  }
  if (budget.isCut) html += `<p style="${NOTE_CUT_NOTICE_STYLE}">${escapeHtml(NOTE_CUT_NOTICE)}</p>`;
  return `<div style="${NOTE_STYLE}">${html}</div>`;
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
        ? renderNoteHtml(card.latestNote)
        : "";
      return `<li style="margin:0 0 12px"><span style="color:#0f7a5a">${escapeHtml(card.title)}</span>${details ? ` <span style="color:#5f6b7a">· ${details}</span>` : ""}${note}</li>`;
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
