import type { OnboardingTourStep, PageTourDefinition, TourPage } from "@/types/onboarding-tour";

// Remembered per browser (chosen 2026-12-05), not on the account.
export const ONBOARDING_TOUR_DISMISSED_VALUE = "dismissed";

// Steps are in order. A step whose target isn't on the page is skipped.
/** E5-2 board tour. */
const KANBAN_TOUR_STEPS: OnboardingTourStep[] = [
  {
    id: "welcome",
    title: "Welcome to the FFL Operations Portal",
    description:
      "A quick tour of the Kanban board. Use the buttons or the arrow keys to move through it, and Escape to leave.",
  },
  {
    id: "business",
    target: "business",
    title: "Your business",
    description:
      "Cards, people and the audit log are kept separate for each business: NWT, Verilot IM and RWT.",
    side: "bottom",
  },
  {
    id: "profile",
    target: "profile",
    title: "Your role",
    description:
      "Your role decides what you can do. Department heads create and assign cards and review the work they assign. Members work on the cards they're given and submit them for review.",
    side: "bottom",
  },
  {
    id: "stages",
    target: "board-columns",
    title: "The seven stages",
    description:
      "Work moves from Not Started to Working on It, Needs Review and Done. Waiting, Stuck and Deferred are for work that can't move forward yet.",
    side: "top",
  },
  {
    id: "new-task",
    target: "new-task",
    title: "Create a task",
    description:
      "A new task needs only a title and an owner. Add the due date, turnaround and a note now or later.",
    side: "bottom",
  },
  {
    id: "card",
    target: "card",
    title: "Open a card",
    description:
      "Click a card (or press Enter) to see its details, post updates, add files and read its history. Right-click it for quick actions.",
    side: "right",
  },
  {
    id: "move",
    target: "board-columns",
    title: "Move cards between stages",
    description:
      "Drag a card, or press Space and then the arrow keys. Each stage asks for what it needs, like a note for Needs Review or the blocker for Stuck. Type @ in any note to mention someone.",
    side: "top",
  },
  {
    id: "daily-update",
    target: "column-working-on-it",
    title: "Post a daily update",
    description:
      "Cards in Working on It need an update every workday: progress, next steps and any issues. If you couldn't work on it, say why.",
    side: "right",
  },
  {
    id: "review",
    target: "column-needs-review",
    title: "Review requests",
    description:
      "Cards you assigned land here when they're submitted. Approve them with a closing summary, or return them with what needs to change.",
    side: "right",
    roles: ["department_head", "admin"],
  },
  {
    id: "filters",
    target: "filters",
    title: "Find your work",
    description: "Search, or filter by owner, stage, priority and due date.",
    side: "bottom",
  },
  {
    id: "list-view",
    target: "view-switcher",
    title: "Board or list",
    description:
      "Switch to the list to see every card in a table. Click a column heading to sort, again to reverse, and once more for the normal order.",
    side: "bottom",
  },
  {
    id: "subtasks",
    title: "Subtasks",
    description:
      "A card can be split into subtasks, each with its own owner. The parent shows how many are done, and in the list they sit indented under it.",
  },
  {
    id: "audit-log",
    target: "audit-log",
    title: "Audit log",
    description:
      "Every change, note and mention, with who did it and when. Entries can't be edited or deleted.",
    side: "bottom",
    roles: ["department_head", "admin"],
  },
  {
    id: "notifications",
    target: "notifications",
    title: "Notifications",
    description:
      "The bell shows when someone @mentions you, or asks you to review a card, or when a proposal needs you. Leadership is also told when a card gets Stuck. Click one to open it.",
    side: "bottom",
  },
  {
    id: "settings",
    target: "settings",
    title: "Settings",
    description:
      "Switch between light and dark mode and pick an accent color. Replay a page's tour anytime with Take the tour here, or the ? beside its title.",
    side: "bottom",
  },
];

const DASHBOARD_TOUR_STEPS: OnboardingTourStep[] = [
  {
    id: "welcome",
    title: "Your dashboard",
    description:
      "What needs your attention today. Use the buttons or the arrow keys to move through the tour, and Escape to leave.",
  },
  {
    id: "meetings",
    target: "dashboard-meetings",
    title: "Today's meetings",
    description:
      "The meetings you're in today. Add one here, mark the ones you attend, or open past attendance.",
    side: "bottom",
  },
  {
    id: "daily-tasks",
    target: "dashboard-daily-tasks",
    title: "Daily Tasks",
    description:
      "Your to-dos for each workday, built from your cards and meetings. Cards tick themselves off when the work happens on the board. Your streak and history are here too.",
    side: "top",
  },
  {
    id: "attention",
    target: "dashboard-attention",
    title: "Needs attention now",
    description: "Stuck, late or overdue cards. Open one to act on it.",
    side: "top",
  },
  {
    id: "snapshot",
    target: "dashboard-snapshot",
    title: "Board snapshot",
    description: "How many cards sit in each stage.",
    side: "top",
  },
  {
    id: "review-time",
    target: "dashboard-review-time",
    title: "Time in Needs Review",
    description: "Reviews waiting now, and how long recent ones took.",
    side: "top",
  },
  {
    id: "deferrals",
    target: "dashboard-deferrals",
    title: "Stuck and deferred",
    description: "What is blocked or postponed, and why.",
    side: "top",
  },
  {
    id: "compliance",
    target: "dashboard-compliance",
    title: "Daily update compliance",
    description: "Whether cards in Working on It were updated by 6 PM Central over the last ten workdays.",
    side: "top",
  },
  {
    id: "refresh",
    target: "dashboard-refresh",
    title: "Refresh",
    description: "These numbers are read when you open the page. Refresh to read them again.",
    side: "left",
  },
];

const PROPOSALS_TOUR_STEPS: OnboardingTourStep[] = [
  {
    id: "welcome",
    title: "Proposals",
    description:
      "Suggest work here. It goes up your reporting chain and becomes a card once approved.",
  },
  {
    id: "propose",
    target: "proposals-propose",
    title: "Propose work",
    description: "Describe the work and send it to your manager first.",
    side: "bottom",
  },
  {
    id: "search",
    target: "proposals-search",
    title: "Find a proposal",
    description: "Search by ticket number, such as NWT-42, or by title.",
    side: "bottom",
  },
  {
    id: "waiting",
    target: "proposals-waiting",
    title: "Waiting for you",
    description: "Proposals that need your decision. Approve or decline here, or open one to ask for changes.",
    side: "right",
    roles: ["department_head", "admin"],
  },
  {
    id: "yours",
    target: "proposals-yours",
    title: "Your proposals",
    description: "Everything you proposed and where each one is. Select one to see its details and history.",
    side: "right",
  },
  {
    id: "all",
    target: "proposals-all",
    title: "All other proposals",
    description:
      "As an admin you can read proposals outside your chain. In your business you can also act for another approver, after confirming.",
    side: "right",
    roles: ["admin"],
  },
];

const MEETINGS_TOUR_STEPS: OnboardingTourStep[] = [
  {
    id: "welcome",
    title: "Past meetings",
    description: "Meeting dates that have happened and who attended. They are kept permanently.",
  },
  {
    id: "tabs",
    target: "meetings-tabs",
    title: "Meetings or People",
    description: "See each meeting date, or switch to People for attendance totals.",
    side: "bottom",
  },
  {
    id: "filters",
    target: "meetings-filters",
    title: "Narrow it down",
    description: "Pick a date range and people. The page opens on the last 30 days, US Central.",
    side: "bottom",
  },
  {
    id: "records",
    target: "meetings-records",
    title: "The records",
    description: "What you can see depends on your role. Today's meetings, and marking attendance, are on the Dashboard.",
    side: "top",
  },
];

export const PAGE_TOURS: Record<TourPage, PageTourDefinition> = {
  // The board keeps its first key, so people who finished that tour aren't shown it again.
  kanban: { path: "/kanban", storageKey: "ffl-onboarding-tour-v1", steps: KANBAN_TOUR_STEPS },
  dashboard: { path: "/dashboard", storageKey: "ffl-tour-dashboard-v1", steps: DASHBOARD_TOUR_STEPS },
  proposals: { path: "/proposals", storageKey: "ffl-tour-proposals-v1", steps: PROPOSALS_TOUR_STEPS },
  meetings: { path: "/meetings", storageKey: "ffl-tour-meetings-v1", steps: MEETINGS_TOUR_STEPS },
};
