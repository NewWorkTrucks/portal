/** Which notifications the signed-in person receives (E3-3). Proposals only use the bell; the rest also use email. Everything is on by default. */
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
};
