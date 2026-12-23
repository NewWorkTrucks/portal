import { AppWindow, AtSign, BellRing, Bold, CalendarClock, CalendarOff, CircleCheck, Info, KeyRound, Mail, Repeat, ScrollText, Send, FileClock, FileText, Link2, ShieldCheck, UserCheck, UsersRound, Volume2 } from "lucide-react";
import type { ReleaseNotesEntry } from "@/types/release-notes";

/**
 * What changed in each release, newest first, in plain words for everyone who uses the portal.
 * Add an entry with every `feat:` or `fix:` that people will notice, and set its version to the release.
 */
export const RELEASE_NOTES: ReleaseNotesEntry[] = [
  {
    version: "0.18.0",
    date: "2026-12-24",
    notes: [
      {
        Icon: AppWindow,
        title: "Open tickets in a pop-up",
        description:
          "Prefer a bigger view? Under Settings, Board, \"How tickets open\", choose Pop-up. The heading stays in place and each side scrolls on its own. Phones still use the bottom drawer.",
      },
      {
        Icon: FileClock,
        title: "Unsaved text is kept",
        description:
          "If you leave a card edit or an update half written, this device keeps it and offers to restore it next time. Signing out clears it.",
      },
      {
        Icon: Link2,
        title: "Links to open tickets",
        description:
          "The address now names the open ticket, so Back closes it, refreshing reopens it and you can paste the address to someone.",
      },
      {
        Icon: FileText,
        title: "A tidier Proposals page",
        description:
          "Sections fold away and empty ones are hidden. Filter by status, and approve or decline straight from the list.",
      },
      {
        Icon: Bold,
        title: "Formatted descriptions",
        description:
          "Add bold, italic, lists and links to the description of a card, proposal or card template, using the buttons above the box.",
      },
      {
        Icon: ScrollText,
        title: "Easier meeting notes",
        description:
          "Open a meeting's Details: the summary has key points, the transcript reads from start to end, and action items are grouped by person. A recent meeting's recording can play there.",
      },
    ],
  },
  {
    version: "0.17.0",
    date: "2026-12-23",
    notes: [
      {
        Icon: ShieldCheck,
        title: "Two-factor sign-in",
        description:
          "Protect your account with a code from your phone. Set it up from the reminder, or under Settings, Profile. It signs out your other computers once.",
      },
    ],
  },
  {
    version: "0.16.1",
    date: "2026-12-22",
    notes: [
      {
        Icon: BellRing,
        title: "Desktop notifications now arrive",
        description: "Fixed: desktop notifications were turned on but never showed up.",
      },
    ],
  },
  {
    version: "0.16.0",
    date: "2026-12-22",
    notes: [
      {
        Icon: UserCheck,
        title: "Stand-in approver",
        description:
          "Away? Under Settings, Profile, pick someone to approve or return the cards waiting on you for those dates. Those reviews move to their Daily Tasks while you're away.",
      },
      {
        Icon: CircleCheck,
        title: "Waiting on you",
        description:
          "Approve or return cards straight from the Dashboard, without opening each one.",
      },
      {
        Icon: BellRing,
        title: "Desktop notifications",
        description:
          "Get notified on your computer even with the portal closed. Turn it on from the banner or in Settings, Notifications. Phones and tablets aren't included.",
      },
    ],
  },
  {
    version: "0.15.0",
    date: "2026-12-22",
    notes: [
      {
        Icon: Volume2,
        title: "Notification sounds",
        description:
          "Hear it when something new arrives while the portal is open. Pick a sound for each kind, or turn sounds off, in Settings, Notifications.",
      },
    ],
  },
  {
    version: "0.14.0",
    date: "2026-12-21",
    notes: [
      {
        Icon: UserCheck,
        title: "Approval steps on cards",
        description:
          "Admins can add approvers after the usual reviewer, and every card shows who has approved and who is next.",
      },
      {
        Icon: Info,
        title: "Meeting details",
        description:
          "Click Details on any meeting, past ones included, to see when it was or is, who's in it, and any Read AI notes.",
      },
    ],
  },
  {
    version: "0.13.0",
    date: "2026-12-17",
    notes: [
      {
        Icon: AtSign,
        title: "Catch up on mentions",
        description:
          "Catch up on updates that mention you opens a table of your mentions from the last 14 days. Search it, turn on Unread only, or mark them all read. Opening a mention marks it read.",
      },
      {
        Icon: ScrollText,
        title: "Access log shows people only",
        description:
          "The access log records what people do and their sign-ins. Background updates, such as the daily-update reminders, are no longer listed. Sign-in page visits are still recorded.",
      },
    ],
  },
  {
    version: "0.12.0",
    date: "2026-12-16",
    notes: [
      {
        Icon: Repeat,
        title: "Repeat on weekdays",
        description:
          "Repeating cards and meetings now repeat every weekday, Monday to Friday. Daily repeats are gone; existing daily repeats moved to weekdays.",
      },
      {
        Icon: Send,
        title: "Post a daily update from the card",
        description:
          "On a card in Working on It, Post daily update replaces Add update. Once you've posted today, it reads Add additional update. Daily updates show a Daily update badge.",
      },
      {
        Icon: ShieldCheck,
        title: "Only owners and helpers post daily updates",
        description:
          "Daily updates are for a card's owners and helpers with the daily-update permission. Everyone else, whatever their role, can't post them, and the daily-update to-dos are hidden from them.",
      },
      {
        Icon: CalendarOff,
        title: "Company days off",
        description:
          "Admins can mark a weekday as a company day off in Settings, Board. Nobody gets daily-update to-dos or missed-update flags that day, and repeating cards skip it. Meetings are not affected.",
      },
    ],
  },
  {
    version: "0.11.0",
    date: "2026-12-16",
    notes: [
      {
        Icon: KeyRound,
        title: "Sign in with a username",
        description:
          "Sign in with your email or your username, plus your password. Set or change your username in Settings, Profile.",
      },
      {
        Icon: UserCheck,
        title: "Helpers on a card",
        description:
          "Add helpers to a card, then choose what every helper can do: edit the card, move it, post daily updates and attach files. Helpers never reassign or review the card. Admins can give the Manage card helpers permission on the Permissions page.",
      },
    ],
  },
  {
    version: "0.10.0",
    date: "2026-12-15",
    notes: [
      {
        Icon: UsersRound,
        title: "Choose who approves a proposal",
        description:
          "Admins can pick approvers from any team, then give the approved card to anyone in the business. Open a proposal and select Change approvers.",
      },
      {
        Icon: Mail,
        title: "Report emails keep your formatting",
        description: "Card updates in report emails now show their sections and lists, without the quote marks.",
      },
    ],
  },
  {
    version: "0.9.0",
    date: "2026-12-14",
    notes: [
      {
        Icon: KeyRound,
        title: "Permissions page",
        description: "Admins grant access to each business from Settings, Permissions.",
      },
      {
        Icon: CalendarClock,
        title: "Weekly report emails",
        description: "Leadership gets a Friday summary of what was done and a Monday list of priorities.",
      },
      {
        Icon: Send,
        title: "Reports page",
        description: "Admins manage recipients, email templates, test sends and the send log in one place.",
      },
    ],
  },
];
