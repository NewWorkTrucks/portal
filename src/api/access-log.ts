import { getAccessLogItemIds } from "@/lib/access-log-sentences";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type {
  AccessLogEntry,
  AccessLogReader,
  AccessLogSessionPage,
  AccessLogTicketLabels,
  ActivityEvent,
} from "@/types/access-log";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";
// Recording must never hold up signing out.
const RECORD_TIMEOUT_MS = 2000;
// Keeps the request address short enough when an export names many items.
const TICKET_LOOKUP_BATCH_SIZE = 100;

function getSupabase() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  return supabase;
}

async function readAccessLog<Result>(functionName: string, parameters: Record<string, unknown>): Promise<Result> {
  const { data, error } = await getSupabase().rpc(functionName, parameters);
  if (error) {
    throw error;
  }
  return data as Result;
}

/** Read with the viewer's own permissions, so cards and proposals they can't see are left out. */
async function readTicketLabels(tableName: "kanban_tasks" | "kanban_proposals", itemIds: string[]): Promise<AccessLogTicketLabels> {
  const ticketLabels: AccessLogTicketLabels = {};
  for (let startIndex = 0; startIndex < itemIds.length; startIndex += TICKET_LOOKUP_BATCH_SIZE) {
    const { data, error } = await getSupabase()
      .from(tableName)
      .select("id, ticket_label")
      .in("id", itemIds.slice(startIndex, startIndex + TICKET_LOOKUP_BATCH_SIZE));
    if (error) {
      throw error;
    }
    for (const itemRow of data as { id: string; ticket_label: string }[]) {
      ticketLabels[itemRow.id] = itemRow.ticket_label;
    }
  }
  return ticketLabels;
}

/**
 * The access log (US-9.3). Only selected viewers get rows; the database refuses anyone else. The
 * database groups and pages it, so totals stay right however many entries there are.
 */
export const LIVE_ACCESS_LOG_READER: AccessLogReader = {
  getSessions(filters, pageNumber) {
    return readAccessLog<AccessLogSessionPage>("access_log_sessions", {
      p_from_date: filters.fromDate,
      p_to_date: filters.toDate,
      p_user_ids: filters.people.map((person) => person.userId),
      p_types: filters.type ? [filters.type] : [],
      p_page: pageNumber,
    });
  },
  getEntries(filters, { session, before, limit }) {
    return readAccessLog<AccessLogEntry[]>("access_log_entries", {
      p_from_date: filters.fromDate,
      p_to_date: filters.toDate,
      p_user_ids: filters.people.map((person) => person.userId),
      p_types: filters.type ? [filters.type] : [],
      p_session: session ?? null,
      p_before_at: before?.occurredAt ?? null,
      p_before_id: before?.id ?? null,
      p_limit: limit,
    });
  },
  getPeople(fromDate, toDate) {
    return readAccessLog("access_log_people", { p_from_date: fromDate, p_to_date: toDate });
  },
  async getTicketLabels(entries) {
    const { taskIds, proposalIds } = getAccessLogItemIds(entries);
    const [taskLabels, proposalLabels] = await Promise.all([
      readTicketLabels("kanban_tasks", taskIds),
      readTicketLabels("kanban_proposals", proposalIds),
    ]);
    return { ...taskLabels, ...proposalLabels };
  },
};

/** Whether the signed-in person is on the viewer list. Any failure counts as no, so the link stays hidden. */
export async function canViewAccessLog(): Promise<boolean> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return false;
  }

  const { data, error } = await supabase.rpc("access_log_can_view");
  return !error && data === true;
}

/**
 * Records an in-app page change for the signed-in person (US-9.3). The database takes the person
 * from the session and the IP from the request. Never throws: a failed record is logged to the
 * console and the page carries on, so the access log can't get in anyone's way.
 */
export async function recordPageVisit(path: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return;
  }

  const { error } = await supabase.rpc("access_log_record_visit", { p_path: path });
  if (error) {
    console.error(`Access log visit not recorded: ${error.code} ${error.message}`);
  }
}

/**
 * Records something the signed-in person did that saves nothing, such as opening a card. Like page
 * visits, it never throws and gives up after a moment.
 */
export async function recordActivityEvent(event: ActivityEvent, itemId?: string): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return;
  }

  const client = supabase;
  async function sendActivity() {
    const { error } = await client.rpc("access_log_record_event", { p_event: event, p_item_id: itemId ?? null });
    if (error) {
      console.error(`Access log activity not recorded: ${error.code} ${error.message}`);
    }
  }

  await Promise.race([
    sendActivity().catch((recordError: unknown) => console.error("Access log activity not recorded:", recordError)),
    new Promise((resolve) => setTimeout(resolve, RECORD_TIMEOUT_MS)),
  ]);
}
