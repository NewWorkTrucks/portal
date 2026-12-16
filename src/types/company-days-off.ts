/** A workday an admin marked as a company day off: nobody has daily updates or missed-update flags that day. */
export type CompanyDayOff = {
  /** YYYY-MM-DD, US Central. */
  workday: string;
  note: string;
};

/** The form's values when an admin marks a company day off. */
export type CompanyDayOffFormValues = {
  workday: string;
  note: string;
};
