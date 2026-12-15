import { Badge } from "@/components/ui/badge";
import type { ReleaseNotesCardProps } from "@/types/release-notes";

function formatReleaseDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

/** One release: its version, date and the changes in plain words. */
export default function ReleaseNotesCard({ releaseNotesEntry, isNewest }: ReleaseNotesCardProps) {
  return (
    <article className="glass-panel flex flex-col gap-3 rounded-xl border p-4">
      <header className="flex items-center gap-2">
        <h2 className="font-heading text-base font-semibold">{releaseNotesEntry.version}</h2>
        {isNewest && <Badge>New</Badge>}
        <time dateTime={releaseNotesEntry.date} className="ml-auto text-xs text-muted-foreground">
          {formatReleaseDate(releaseNotesEntry.date)}
        </time>
      </header>
      <ul className="flex flex-col gap-3">
        {releaseNotesEntry.notes.map((releaseNote) => (
          <li key={releaseNote.title} className="flex gap-3">
            <releaseNote.Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium">{releaseNote.title}</p>
              <p className="text-sm text-muted-foreground">{releaseNote.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}
