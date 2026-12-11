import { Mail } from "lucide-react";
import type { ReportRecipient } from "@/types/weekly-reports";

type ReportRecipientsListProps = {
  recipients: ReportRecipient[];
};

/** A report's recipients, read-only, for people who can open Reports but aren't admins. */
export default function ReportRecipientsList({ recipients }: ReportRecipientsListProps) {
  if (recipients.length === 0) {
    return <p className="text-sm text-muted-foreground">No one gets this report yet.</p>;
  }

  return (
    <ul className="flex flex-col divide-y rounded-md border">
      {recipients.map((recipient) => (
        <li key={recipient.email} className="flex items-center gap-3 px-3 py-2 text-sm">
          <Mail aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate font-medium">{recipient.name}</span>
          <span className="min-w-0 truncate text-muted-foreground">{recipient.email}</span>
        </li>
      ))}
    </ul>
  );
}
