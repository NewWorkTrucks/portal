# Mentions catch-up dialog and unread switch: design

Status: approved by Alexis on 2026-12-17. Not built yet.

## Why

The catch-up daily task ("Catch up on updates that mention you") only shows a count, and people
can't easily find the mention they need. The list is hard to get through. This adds a table that
lists each mention, with a switch to show only unread ones.

## What the user sees

- Clicking the catch-up task opens a dialog titled "Mentions for you."
- A table lists each mention, newest first. Columns: when, card, who mentioned you, a one-line
  excerpt, and status (unread or seen).
- A search box filters by card, person or text.
- An "Unread only" switch sits next to the search. It is on by default.
- Clicking a row opens the card and marks that one mention as read. Opening the dialog changes
  nothing.
- A "Mark all as read" button sits in the dialog header.
- Empty state: "No mentions to catch up on."
- The list scrolls automatically to the first unread mention when the dialog opens, and the bell
  list scrolls to its first unread item in the same way.
- The bell menu has the same "Unread only" switch at the top. Both places share one saved setting,
  so changing it in one changes it in the other.

## Rules

- Only notifications with reason `mention` are listed. Review requests and leadership alerts are
  not included.
- Window: the last 14 days, the same window the catch-up count uses today.
- Reads use existing data: `kanban_notifications` (reason, read_at, seen_at). Mark-read uses the
  existing `kanban_mark_notifications_read` function.
- Visibility follows what the database already allows; no new permissions.

## Approaches considered

1. One flat table with an unread switch (chosen). Fastest to scan.
2. Mentions grouped by card with collapsible sections. Good for project-based thinking, slower to
   scan for one recent mention.

## Calls I made

- The unread switch is on by default.
- The bell and the dialog share one setting.
- Auto-scroll goes to the first unread mention, not the newest row, so the first thing you see is
  what's still open.

## Left for later

- Email for mentions.
- Changing the catch-up count on the daily task.
- Changes to how mentions are saved.

## Builder check still to do

- Confirm that reason-based filtering covers every mention path (for example, mentions in daily
  updates). Migrations `20261121001200` and `20261123001350` add the reason column.
