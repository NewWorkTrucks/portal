// A ticket label is a business prefix and a number, such as NWT-12 (decided 2026-12-03).
const TICKET_LABEL_PATTERN = /^[A-Z]{2,5}-[0-9]{1,9}$/;

/** The label from a link's address, or null when it isn't one. Only this shape reaches the page or its preview. */
export function parseTicketLabel(rawTicket: string): string | null {
  let decodedTicket: string;
  try {
    decodedTicket = decodeURIComponent(rawTicket).trim().toUpperCase();
  } catch {
    return null;
  }
  return TICKET_LABEL_PATTERN.test(decodedTicket) ? decodedTicket : null;
}
