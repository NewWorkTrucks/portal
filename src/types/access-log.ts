/**
 * Where an entry came from: a page load, a saved change (cards, proposals, and everything else), the
 * browser reporting something opened, or a sign-in or sign-out.
 */
export type AccessLogSource = "page" | "card-write" | "proposal-write" | "change" | "opened" | "sign-in";

/** The type filter. "changes" covers card, proposal and other saved changes. */
export type AccessLogType = "pages" | "changes" | "opened" | "sign-ins";

/** "blocked-phone" when the visit was turned away by the phone block (US-9.1). */
export type AccessLogOutcome = "allowed" | "blocked-phone";

export type AccessLogEntry = {
  id: number;
  occurredAt: string;
  /** Null when nobody was signed in. */
  userId: string | null;
  /** Empty when nobody was signed in. */
  personName: string;
  ipAddress: string | null;
  source: AccessLogSource;
  outcome: AccessLogOutcome;
  method: string;
  path: string;
  userAgent: string;
  details: Record<string, unknown>;
};

/** One person on one IP address, with no more than 30 minutes between entries. */
export type AccessLogSession = {
  userId: string | null;
  personName: string;
  ipAddress: string | null;
  startedAt: string;
  endedAt: string;
  /** The ids of its first and last entries, which with the times mark exactly which entries are in it. */
  firstId: number;
  lastId: number;
  entryCount: number;
  pageCount: number;
  changeCount: number;
  openedCount: number;
  signInCount: number;
  blockedCount: number;
};

export type AccessLogSessionPage = {
  /** Every matching session and entry, not just the ones on this page. */
  sessionCount: number;
  entryCount: number;
  sessions: AccessLogSession[];
};

export type AccessLogPerson = { userId: string; name: string };

export type AccessLogFilterValues = {
  /** YYYY-MM-DD, US Central, included. */
  fromDate: string;
  /** YYYY-MM-DD, US Central, included. */
  toDate: string;
  /** Empty for everyone. */
  people: AccessLogPerson[];
  /** "" for every type. */
  type: AccessLogType | "";
};

export type AccessLogEntriesRequest = {
  /** One session's entries; every match when left out. */
  session?: AccessLogSession;
  /** Only entries older than this one. */
  before?: AccessLogEntry;
  limit: number;
};

/** Ticket numbers such as "NWT-12", by card or proposal id. */
export type AccessLogTicketLabels = Record<string, string>;

/** Where the access log page reads from: the database, or sample data in mock mode. */
export type AccessLogReader = {
  getSessions: (filters: AccessLogFilterValues, pageNumber: number) => Promise<AccessLogSessionPage>;
  getEntries: (filters: AccessLogFilterValues, request: AccessLogEntriesRequest) => Promise<AccessLogEntry[]>;
  getPeople: (fromDate: string, toDate: string) => Promise<AccessLogPerson[]>;
  /** Only for the cards and proposals the viewer may see. */
  getTicketLabels: (entries: AccessLogEntry[]) => Promise<AccessLogTicketLabels>;
};

/** Something a person did that saves nothing, reported by the browser. */
export type ActivityEvent =
  | "sign-in"
  | "sign-out"
  | "open-card"
  | "open-proposal"
  | "open-file"
  | "download-file"
  | "export-access-log";

export type AccessLogFilterFormProps = {
  initialValues: AccessLogFilterValues;
  /** The people with activity between two dates, for the people filter. */
  loadPeople: AccessLogReader["getPeople"];
  onSubmit: (filterValues: AccessLogFilterValues) => void;
};

export type AccessLogPeopleFieldProps = {
  id: string;
  fromDate: string;
  toDate: string;
  selectedPeople: AccessLogPerson[];
  loadPeople: AccessLogReader["getPeople"];
  onChange: (people: AccessLogPerson[]) => void;
};

export type AccessLogSessionRowProps = {
  session: AccessLogSession;
  filters: AccessLogFilterValues;
  reader: AccessLogReader;
};
