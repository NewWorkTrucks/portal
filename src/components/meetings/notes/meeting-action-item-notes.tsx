import { Circle } from "lucide-react";
import UserAvatar from "@/components/user-avatar";
import { groupActionItems } from "@/lib/meeting-notes";
import type { MeetingNotesProps } from "@/types/meeting-artifact";

/** The Action items tab: what each person took away from the meeting. */
export default function MeetingActionItemNotes({ artifact }: MeetingNotesProps) {
  const actionItemGroups = groupActionItems(artifact.actionItems);

  if (actionItemGroups.length === 0) {
    return <p className="text-muted-foreground">No action items were found in this meeting.</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      {actionItemGroups.map((actionItemGroup) => (
        <section key={actionItemGroup.owner ?? ""} className="flex flex-col gap-2">
          <h3 className="flex items-center gap-2 font-medium">
            {actionItemGroup.owner && <UserAvatar name={actionItemGroup.owner} />}
            {actionItemGroup.owner ?? "No one named"} ({actionItemGroup.items.length})
          </h3>
          <ul className="flex flex-col gap-2">
            {actionItemGroup.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex gap-2 leading-relaxed">
                <Circle aria-hidden className="mt-1 size-3.5 shrink-0 text-muted-foreground" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
