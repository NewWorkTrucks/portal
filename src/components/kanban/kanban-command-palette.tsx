"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { Hash, History, Keyboard, KanbanSquare, Plus, Search, Settings, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useState } from "react";
import ShortcutKeys from "@/components/shortcut-keys";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getKeyboardShortcut } from "@/constants/keyboard-shortcuts";
import { useNavigationGroups } from "@/hooks/use-navigation-groups";
import { getColumnTitle } from "@/lib/kanban";
import { isInClosingPopup, isMacPlatform } from "@/lib/keyboard-shortcuts";
import { parseTicketLabel } from "@/lib/ticket-label";
import type {
  KanbanCommand,
  KanbanCommandGroup,
  KanbanCommandListProps,
  KanbanCommandPaletteProps,
} from "@/types/kanban-command";

const MAX_CARD_RESULTS = 8;

/** Whether every typed word is in the command's name or search text, in any order. */
function matchesSearch(command: KanbanCommand, searchWords: string[]): boolean {
  const searchableText = `${command.label} ${command.searchText ?? ""}`.toLowerCase();
  return searchWords.every((searchWord) => searchableText.includes(searchWord));
}

/** Mounted only while the palette is open, so each time starts with an empty search. */
function KanbanCommandList({ groups, cardCommands, loadedTicketLabels, onOpenTicketLabel, onClose }: KanbanCommandListProps) {
  const [searchText, setSearchText] = useState("");

  const searchWords = searchText.toLowerCase().split(/\s+/).filter(Boolean);
  // A typed number for a card that isn't on this board, such as one in another business.
  const typedTicketLabel = parseTicketLabel(searchText);
  const otherTicketCommands: KanbanCommand[] =
    typedTicketLabel && !loadedTicketLabels.includes(typedTicketLabel)
      ? [
          {
            id: `ticket-${typedTicketLabel}`,
            label: `Open ${typedTicketLabel}`,
            Icon: Hash,
            detail: "Ticket",
            onRun: () => onOpenTicketLabel(typedTicketLabel),
          },
        ]
      : [];
  // Cards show only once someone types; listing every card would bury the actions.
  const matchingGroups: KanbanCommandGroup[] = [
    { label: "Ticket", items: otherTicketCommands },
    {
      label: "Cards",
      items:
        searchWords.length > 0
          ? cardCommands.filter((command) => matchesSearch(command, searchWords)).slice(0, MAX_CARD_RESULTS)
          : [],
    },
    ...groups.map((group) => ({
      ...group,
      items: group.items.filter((command) => matchesSearch(command, searchWords)),
    })),
  ].filter((group) => group.items.length > 0);

  // The shortcut that opened the palette also closes it. Once it's closing, the shortcut opens it again.
  function handleKeyDownInput(event: KeyboardEvent<HTMLInputElement>) {
    if (isInClosingPopup(event.currentTarget)) {
      return;
    }
    const isModifierHeld = isMacPlatform() ? event.metaKey : event.ctrlKey;
    if (isModifierHeld && event.key.toLowerCase() === getKeyboardShortcut("command-palette").key) {
      event.preventDefault();
      onClose();
    }
  }

  function handleClickCommand(command: KanbanCommand) {
    onClose();
    command.onRun();
  }

  return (
    <Autocomplete.Root
      open
      inline
      mode="none"
      items={matchingGroups}
      value={searchText}
      onValueChange={setSearchText}
      itemToStringValue={(command: KanbanCommand) => command.label}
      autoHighlight="always"
      keepHighlight
    >
      <div className="flex items-center gap-2 border-b px-3">
        <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <Autocomplete.Input
          aria-label="Find a card, page or action"
          placeholder="Find a card, page or action"
          onKeyDown={handleKeyDownInput}
          className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <ShortcutKeys shortcutId="command-palette" />
      </div>

      <Autocomplete.Empty className="px-3 py-6 text-center text-sm text-muted-foreground empty:hidden">
        Nothing matches. Try part of a card&rsquo;s title, its number, or its owner.
      </Autocomplete.Empty>
      <Autocomplete.List className="max-h-80 overflow-y-auto p-1 empty:hidden">
        {(group: KanbanCommandGroup) => (
          <Autocomplete.Group key={group.label} items={group.items} className="py-1">
            <Autocomplete.GroupLabel className="px-2 py-1 text-xs text-muted-foreground">
              {group.label}
            </Autocomplete.GroupLabel>
            <Autocomplete.Collection>
              {(command: KanbanCommand) => (
                <Autocomplete.Item
                  key={command.id}
                  value={command}
                  onClick={() => handleClickCommand(command)}
                  className="flex min-h-9 cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                >
                  <command.Icon aria-hidden className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{command.label}</span>
                  {command.detail && <span className="shrink-0 text-xs text-muted-foreground">{command.detail}</span>}
                  {command.shortcutId && <ShortcutKeys shortcutId={command.shortcutId} />}
                </Autocomplete.Item>
              )}
            </Autocomplete.Collection>
          </Autocomplete.Group>
        )}
      </Autocomplete.List>
    </Autocomplete.Root>
  );
}

/**
 * Finds a card, opens a page or starts an action. It never changes a card; that happens on the card
 * itself, where people can see what will change.
 */
export default function KanbanCommandPalette({
  isOpen,
  onOpenChange,
  tasks,
  canCreateTasks,
  activeFilterCount,
  onOpenTask,
  onClickNewTask,
  onClearFilters,
  onShowShortcuts,
}: KanbanCommandPaletteProps) {
  const router = useRouter();
  const navigationGroups = useNavigationGroups();

  const cardCommands = tasks.map(
    (task): KanbanCommand => ({
      id: `card-${task.id}`,
      label: task.title,
      Icon: KanbanSquare,
      detail: `${task.ticketLabel} · ${getColumnTitle(task.status)}`,
      searchText: `${task.ticketLabel} ${task.ownerName}`,
      onRun: () => onOpenTask(task),
    }),
  );
  const actionCommands: KanbanCommand[] = [
    ...(canCreateTasks
      ? [{ id: "new-task", label: "New task", Icon: Plus, shortcutId: "new-task" as const, onRun: onClickNewTask }]
      : []),
    ...(activeFilterCount > 0
      ? [{ id: "clear-filters", label: "Clear filters", Icon: X, onRun: onClearFilters }]
      : []),
    {
      id: "shortcut-list",
      label: "Show keyboard shortcuts",
      Icon: Keyboard,
      shortcutId: "shortcut-list",
      onRun: onShowShortcuts,
    },
  ];
  const pageCommands: KanbanCommand[] = [
    ...navigationGroups.flatMap((navigationGroup) => navigationGroup.items),
    { label: "Audit log", href: "/kanban/audit-log", Icon: History },
    { label: "Settings", href: "/settings", Icon: Settings },
  ].map((page) => ({
    id: `page-${page.href}`,
    label: page.label,
    Icon: page.Icon,
    onRun: () => router.push(page.href),
  }));

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-24 translate-y-0 gap-0 overflow-hidden rounded-xl p-0 sm:max-w-lg"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <KanbanCommandList
          groups={[
            { label: "Actions", items: actionCommands },
            { label: "Go to", items: pageCommands },
          ]}
          cardCommands={cardCommands}
          loadedTicketLabels={tasks.map((task) => task.ticketLabel)}
          // The shared-ticket page already finds the card, switches business and explains when it can't.
          onOpenTicketLabel={(ticketLabel) => router.push(`/t/${encodeURIComponent(ticketLabel)}`)}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
