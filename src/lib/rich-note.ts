import type { JSONContent } from "@tiptap/react";
import { MAX_NOTE_FIELD_LENGTH } from "@/constants/note-limits";
import type { RichNoteBlock, RichNoteInline, RichNoteSerializeStep } from "@/types/rich-note";

// Notes are stored as plain text in a small Markdown subset, so the database, search, the
// audit log and older clients all keep working with a string:
//   **bold**  _italic_  [link text](https://…)  "- " bulleted and "1. " numbered list items
//   (two spaces of indent per nesting level), "\n" line breaks, blank lines between paragraphs.
// @mentions stay as "@Handle" text. Anything else is literal; the special characters
// \ * _ [ ] are escaped with a backslash when typed.

const ESCAPED_CHARACTERS = /[\\*_[\]]/g;
const BULLET_LINE = /^( *)[-*] (.*)$/;
const NUMBERED_LINE = /^( *)\d+\. (.*)$/;
const SAFE_LINK_PROTOCOLS = ["http:", "https:", "mailto:"];
/** What a backslash can escape. Before anything else it's a literal backslash (C:\\Users). */
const ESCAPABLE_CHARACTER = /[\\*_[\].-]/;
const WORD_CHARACTER = /[\p{L}\p{N}]/u;

// Serializing the editor's document ------------------------------------------------------------

function escapeMarkdownText(text: string): string {
  return text.replace(ESCAPED_CHARACTERS, (character) => `\\${character}`);
}

/** Escapes what would otherwise start a list when it begins a line of a paragraph. */
function escapeLineStart(line: string): string {
  return line.replace(/^(\s*)(\d+)\. /, "$1$2\\. ").replace(/^(\s*)- /, "$1\\- ");
}

/** Italics that start or stop in the middle of a word can't be written with "_", so are left off. */
function splitsWord(nodes: JSONContent[], nodeIndex: number): boolean {
  const text = nodes[nodeIndex].text ?? "";
  const textBefore = nodes[nodeIndex - 1]?.text ?? "";
  const textAfter = nodes[nodeIndex + 1]?.text ?? "";
  return (
    (WORD_CHARACTER.test(textBefore.slice(-1)) && WORD_CHARACTER.test(text.charAt(0))) ||
    (WORD_CHARACTER.test(text.slice(-1)) && WORD_CHARACTER.test(textAfter.charAt(0)))
  );
}

function serializeInlineNodes(nodes: JSONContent[] | undefined): string {
  return (nodes ?? [])
    .map((node, nodeIndex, allNodes) => {
      if (node.type === "hardBreak") {
        return "\n";
      }
      if (node.type === "mention") {
        return `@${String(node.attrs?.id ?? "")}`;
      }
      if (node.type !== "text" || !node.text) {
        return "";
      }

      let text = escapeMarkdownText(node.text);
      const markTypes = new Set((node.marks ?? []).map((mark) => mark.type));
      // Bold or a link puts its own marks between the "_" and the neighbouring word.
      const isWrapped = markTypes.has("bold") || markTypes.has("link");
      if (markTypes.has("italic") && (isWrapped || !splitsWord(allNodes, nodeIndex))) {
        text = `_${text}_`;
      }
      if (markTypes.has("bold")) {
        text = `**${text}**`;
      }
      const linkMark = node.marks?.find((mark) => mark.type === "link");
      const href = toSafeHref(String(linkMark?.attrs?.href ?? ""));
      if (linkMark && href) {
        text = `[${text}](${href.replace(/\)/g, "%29").replace(/ /g, "%20")})`;
      }
      return text;
    })
    .join("");
}

/**
 * Walks the document with its own stack and appends lines one at a time, because a pasted note
 * can be nested or long enough to overflow the call stack with recursion or spread arguments.
 */
function serializeBlocks(rootNodes: JSONContent[] | undefined): string[] {
  const lines: string[] = [];
  const pendingSteps: RichNoteSerializeStep[] = [];

  function queueStepsInOrder(steps: RichNoteSerializeStep[]) {
    for (let stepIndex = steps.length - 1; stepIndex >= 0; stepIndex -= 1) {
      pendingSteps.push(steps[stepIndex]);
    }
  }

  queueStepsInOrder((rootNodes ?? []).map((node) => ({ node, depth: 0 })));

  while (pendingSteps.length > 0) {
    const step = pendingSteps.pop() as RichNoteSerializeStep;
    if (typeof step === "string") {
      lines.push(step);
      continue;
    }

    const { node, depth } = step;
    const indent = "  ".repeat(depth);
    // Only top-level blocks are separated by a blank line.
    const isTopLevel = depth === 0;

    if (node.type === "paragraph") {
      const paragraphText = serializeInlineNodes(node.content);
      if (paragraphText.trim()) {
        for (const paragraphLine of paragraphText.split("\n")) {
          lines.push(indent + escapeLineStart(paragraphLine));
        }
        if (isTopLevel) {
          lines.push("");
        }
      }
    } else if (node.type === "bulletList" || node.type === "orderedList") {
      const listSteps: RichNoteSerializeStep[] = [];
      (node.content ?? []).forEach((listItem, itemIndex) => {
        const marker = node.type === "bulletList" ? "- " : `${Number(node.attrs?.start ?? 1) + itemIndex}. `;
        const [firstChild, ...nestedChildren] = listItem.content ?? [];
        const itemText =
          firstChild?.type === "paragraph" ? serializeInlineNodes(firstChild.content).replace(/\n/g, " ") : "";
        listSteps.push(`${indent}${marker}${itemText}`);
        // Nested lists sit one level deeper; extra paragraphs in an item become their own lines.
        for (const nestedChild of nestedChildren) {
          listSteps.push({ node: nestedChild, depth: depth + 1 });
        }
      });
      if (isTopLevel) {
        listSteps.push("");
      }
      queueStepsInOrder(listSteps);
    }
  }
  return lines;
}

/** The editor's document as note text (see the format above). Empty when there's nothing typed. */
export function serializeRichNote(document: JSONContent): string {
  return serializeBlocks(document.content)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Loading note text into the editor -------------------------------------------------------------

function toTextNodes(inlines: RichNoteInline[], marks: NonNullable<JSONContent["marks"]> = []): JSONContent[] {
  return inlines.flatMap((inline): JSONContent[] => {
    switch (inline.kind) {
      case "text":
        return [{ type: "text", text: inline.text, marks }];
      case "break":
        return [{ type: "hardBreak" }];
      case "link":
        return toTextNodes(inline.children, [...marks, { type: "link", attrs: { href: inline.href } }]);
      default:
        return toTextNodes(inline.children, [...marks, { type: inline.kind }]);
    }
  });
}

/** Note text as the editor's document, the reverse of serializeRichNote. */
export function toRichNoteDocument(note: string): JSONContent {
  const content: JSONContent[] = [];

  for (const block of parseRichNote(note)) {
    if (block.kind === "paragraph") {
      content.push({ type: "paragraph", content: toTextNodes(block.inlines) });
      continue;
    }
    // A list of one kind nested under the other arrives as its own block, so carry on inside the
    // list before it instead of starting over at the top.
    const openLists: JSONContent[] = [];
    let previousBlockNode = content.at(-1);
    while (previousBlockNode?.type === "bulletList" || previousBlockNode?.type === "orderedList") {
      openLists.push(previousBlockNode);
      previousBlockNode = previousBlockNode.content?.at(-1)?.content?.at(-1);
    }

    const listType = block.kind === "bullet-list" ? "bulletList" : "orderedList";
    block.items.forEach((listItem, itemIndex) => {
      const depth = Math.min(listItem.depth, openLists.length);
      openLists.length = Math.min(openLists.length, depth + 1);
      let list: JSONContent | undefined = openLists[depth];
      if (list?.type !== listType) {
        const attrs = listType === "orderedList" ? { start: block.start + itemIndex } : undefined;
        list = { type: listType, attrs, content: [] };
        const siblings = depth === 0 ? content : openLists[depth - 1].content!.at(-1)!.content!;
        siblings.push(list);
        openLists.length = depth;
        openLists.push(list);
      }
      list.content!.push({ type: "listItem", content: [{ type: "paragraph", content: toTextNodes(listItem.inlines) }] });
    });
  }

  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}

/** The form error for a note field that's too long, or null when its length is fine. */
export function getNoteLengthError(note: string): string | null {
  const noteLength = note.trim().length;
  return noteLength > MAX_NOTE_FIELD_LENGTH
    ? `Keep this to ${MAX_NOTE_FIELD_LENGTH.toLocaleString("en-US")} characters or fewer (now ${noteLength.toLocaleString("en-US")}).`
    : null;
}

// Parsing note text for display ---------------------------------------------------------------

export function toSafeHref(href: string): string | null {
  try {
    const url = new URL(href);
    return SAFE_LINK_PROTOCOLS.includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

/** Index of the next unescaped `marker` at or after `fromIndex`, or -1. */
function findUnescaped(text: string, marker: string, fromIndex: number): number {
  for (let index = fromIndex; index <= text.length - marker.length; index += 1) {
    if (text[index] === "\\") {
      index += 1;
      continue;
    }
    if (text.startsWith(marker, index)) {
      return index;
    }
  }
  return -1;
}

/** An "_" with a letter or number on both sides is part of a word (SENDGRID_API_KEY), never italics. */
function isInsideWord(text: string, index: number): boolean {
  return WORD_CHARACTER.test(text[index - 1] ?? "") && WORD_CHARACTER.test(text[index + 1] ?? "");
}

/** Index of the "_" that ends italics opened at `openingIndex`, or -1. */
function findItalicEnd(text: string, openingIndex: number): number {
  if (isInsideWord(text, openingIndex)) {
    return -1;
  }
  let closingIndex = findUnescaped(text, "_", openingIndex + 1);
  while (closingIndex !== -1 && isInsideWord(text, closingIndex)) {
    closingIndex = findUnescaped(text, "_", closingIndex + 1);
  }
  return closingIndex;
}

export function parseInline(text: string): RichNoteInline[] {
  const inlines: RichNoteInline[] = [];
  let plainText = "";

  function flushPlainText() {
    if (plainText) {
      inlines.push({ kind: "text", text: plainText });
      plainText = "";
    }
  }

  let index = 0;
  while (index < text.length) {
    const character = text[index];

    if (character === "\\" && ESCAPABLE_CHARACTER.test(text[index + 1] ?? "")) {
      plainText += text[index + 1];
      index += 2;
      continue;
    }
    if (character === "\n") {
      flushPlainText();
      inlines.push({ kind: "break" });
      index += 1;
      continue;
    }
    if (text.startsWith("**", index)) {
      const closingIndex = findUnescaped(text, "**", index + 2);
      if (closingIndex > index + 2) {
        flushPlainText();
        inlines.push({ kind: "bold", children: parseInline(text.slice(index + 2, closingIndex)) });
        index = closingIndex + 2;
        continue;
      }
    }
    if (character === "_") {
      const closingIndex = findItalicEnd(text, index);
      if (closingIndex > index + 1) {
        flushPlainText();
        inlines.push({ kind: "italic", children: parseInline(text.slice(index + 1, closingIndex)) });
        index = closingIndex + 1;
        continue;
      }
    }
    if (character === "[") {
      const closingBracketIndex = findUnescaped(text, "](", index + 1);
      const closingParenthesisIndex = closingBracketIndex === -1 ? -1 : text.indexOf(")", closingBracketIndex + 2);
      const href = closingParenthesisIndex === -1 ? null : toSafeHref(text.slice(closingBracketIndex + 2, closingParenthesisIndex));
      if (href) {
        flushPlainText();
        inlines.push({ kind: "link", href, children: parseInline(text.slice(index + 1, closingBracketIndex)) });
        index = closingParenthesisIndex + 1;
        continue;
      }
    }

    plainText += character;
    index += 1;
  }

  flushPlainText();
  return inlines;
}

/** Note text as blocks for display. Plain notes written before the editor parse as paragraphs. */
export function parseRichNote(note: string): RichNoteBlock[] {
  const blocks: RichNoteBlock[] = [];
  let paragraphLines: string[] = [];

  function flushParagraph() {
    if (paragraphLines.length > 0) {
      blocks.push({ kind: "paragraph", inlines: parseInline(paragraphLines.join("\n")) });
      paragraphLines = [];
    }
  }

  for (const line of note.split("\n")) {
    const bulletMatch = BULLET_LINE.exec(line);
    const numberedMatch = bulletMatch ? null : NUMBERED_LINE.exec(line);
    const listMatch = bulletMatch ?? numberedMatch;

    if (listMatch) {
      flushParagraph();
      const listKind = bulletMatch ? "bullet-list" : "numbered-list";
      const depth = Math.floor(listMatch[1].length / 2);
      const listItem = { depth, inlines: parseInline(listMatch[2]) };
      const previousBlock = blocks.at(-1);
      if (previousBlock?.kind === listKind) {
        previousBlock.items.push(listItem);
      } else {
        const start = numberedMatch ? Number(line.trim().split(".")[0]) : 1;
        blocks.push({ kind: listKind, items: [listItem], start });
      }
    } else if (line.trim() === "") {
      flushParagraph();
    } else {
      paragraphLines.push(line);
    }
  }

  flushParagraph();
  return blocks;
}

function inlinesToPlainText(inlines: RichNoteInline[]): string {
  return inlines
    .map((inline) => {
      switch (inline.kind) {
        case "text":
          return inline.text;
        case "break":
          return " ";
        default:
          return inlinesToPlainText(inline.children);
      }
    })
    .join("");
}

/** Note text without formatting, on one line, for compact places such as cards and notifications. */
export function toPlainNoteText(note: string): string {
  return parseRichNote(note)
    .map((block) =>
      block.kind === "paragraph"
        ? inlinesToPlainText(block.inlines)
        : block.items.map((listItem) => `• ${inlinesToPlainText(listItem.inlines)}`).join(" "),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
