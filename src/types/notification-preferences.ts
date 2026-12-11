/** Which notifications the signed-in person receives (E3-3). Proposals and reminders only use the bell; the rest also use email. Everything is on by default except Extra updates. */
export type NotificationPreferences = {
  /** Someone @mentions me, a group I'm in, or someone whose mentions include me. */
  isMentionOn: boolean;
  /** Someone asks me to review their card. */
  isReviewRequestOn: boolean;
  /** Leadership group only: a card moved to Stuck, or one that can't start. */
  isLeadershipAlertOn: boolean;
  /** It's my turn to approve a proposal, or something happened to mine (US-3.9). */
  isProposalOn: boolean;
  /** Friday's accomplishments and Monday's priorities by email (Weekly reports). Email only. */
  isWeeklyReportOn: boolean;
  /** Each weekday's daily report by email (Reports). Email only. */
  isDailyReportOn: boolean;
  /** Someone else creates a card for me or makes me its owner. */
  isAssignedOn: boolean;
  /** Daily update at 4:30 PM; revisit dates, due next workday and just overdue at 8:00 AM. Bell only. */
  isReminderOn: boolean;
  /** Off by default: moves on cards I gave out, meeting reminders, and the weekday email digest. */
  isExtraUpdateOn: boolean;
};
