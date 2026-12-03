/** One person expected at a past meeting date, and when they marked that they attended. */
export type MeetingRecordPerson = {
  personId: string;
  name: string;
  /** ISO timestamp, or null when they didn't mark that they attended. */
  attendedAt: string | null;
};

/** A meeting on one past date, kept permanently with everyone who was expected. */
export type MeetingRecord = {
  id: string;
  title: string;
  /** YYYY-MM-DD, US Central. */
  date: string;
  startsAt: string;
  endsAt: string;
  people: MeetingRecordPerson[];
};

export type MeetingRecordPage = {
  total: number;
  records: MeetingRecord[];
};

/** Per-person totals across the records the viewer can see. */
export type MeetingAttendanceTotal = {
  personId: string;
  name: string;
  expected: number;
  attended: number;
};

export type MeetingRecordFilters = {
  /** YYYY-MM-DD, US Central, inclusive. */
  fromDate: string;
  toDate: string;
  /** Empty means everyone. */
  personIds: string[];
};
