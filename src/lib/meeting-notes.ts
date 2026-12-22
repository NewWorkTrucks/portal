import type { MeetingArtifactActionItem, MeetingArtifactTranscriptLine } from "@/types/meeting-artifact";
import type { ActionItemGroup, TranscriptTurn } from "@/types/meeting-notes";

// A turn longer than this starts a new paragraph, so a long monologue stays readable.
const MAX_TURN_LENGTH = 600;
// Read AI often writes the owner into the text: "Sam: Call the supplier".
const OWNER_PREFIX = /^([^:!?]{2,60}):\s+([\s\S]+)$/;

/** The transcript from start to end, with one speaker's consecutive lines joined. */
export function getTranscriptTurns(lines: MeetingArtifactTranscriptLine[]): TranscriptTurn[] {
  const turns: TranscriptTurn[] = [];
  for (const line of [...lines].sort((first, second) => first.startMs - second.startMs)) {
    const speaker = line.speaker === "UNKNOWN_SPEAKER" ? "Unknown speaker" : line.speaker;
    const previousTurn = turns.at(-1);
    if (previousTurn?.speaker === speaker && previousTurn.text.length < MAX_TURN_LENGTH) {
      previousTurn.text = `${previousTurn.text} ${line.text}`;
    } else {
      turns.push({ speaker, startMs: line.startMs, text: line.text });
    }
  }
  return turns;
}

/** Action items under the person they name, in the order each person first appears. */
export function groupActionItems(actionItems: MeetingArtifactActionItem[]): ActionItemGroup[] {
  const groups = new Map<string | null, string[]>();
  for (const actionItem of actionItems) {
    const prefixMatch = actionItem.text.match(OWNER_PREFIX);
    const owner = actionItem.owner ?? prefixMatch?.[1] ?? null;
    const isOwnerRepeated = prefixMatch !== null && prefixMatch[1] === owner;
    const text = isOwnerRepeated ? prefixMatch[2] : actionItem.text;
    groups.set(owner, [...(groups.get(owner) ?? []), text]);
  }
  return [...groups].map(([owner, items]) => ({ owner, items }));
}
