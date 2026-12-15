"use client";

import { useEffect } from "react";
import packageJson from "../../../package.json";
import ReleaseNotesCard from "@/components/whats-new/release-notes-card";
import { RELEASE_NOTES } from "@/data/release-notes";
import { useWhatsNewUnread } from "@/hooks/use-whats-new-unread";

/** The release notes, newest first. Opening the page marks them read, which clears the sidebar dot. */
export default function WhatsNewView() {
  const { markAsRead } = useWhatsNewUnread();

  useEffect(() => {
    markAsRead();
  }, [markAsRead]);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-xl font-semibold">What&apos;s new</h1>
        <p className="text-sm text-muted-foreground">
          Changes to the portal, newest first. You&apos;re on version {packageJson.version}.
        </p>
      </header>
      {RELEASE_NOTES.map((releaseNotesEntry, entryIndex) => (
        <ReleaseNotesCard key={releaseNotesEntry.version} releaseNotesEntry={releaseNotesEntry} isNewest={entryIndex === 0} />
      ))}
    </>
  );
}
