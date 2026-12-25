export type TicketLookup =
  | { status: "found"; taskId: string; businessId: string }
  | { status: "signed-out" }
  | { status: "no-access" }
  /** isAccessUnknown: the database can't yet tell a missing ticket from one this person can't see. */
  | { status: "not-found"; isAccessUnknown?: boolean };
