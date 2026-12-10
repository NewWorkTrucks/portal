import { DEFAULT_NOTIFICATION_PREFERENCES } from "@/constants/notification-preferences";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { NotificationPreferencesRow } from "@/types/live/rows";
import type { NotificationPreferences } from "@/types/notification-preferences";

const LIVE_MODE_NOT_SET_UP_MESSAGE = "Live mode isn't set up.";

function toNotificationPreferences(row: NotificationPreferencesRow | null): NotificationPreferences {
  if (!row) {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
  return {
    isMentionOn: row.notify_on_mention,
    isReviewRequestOn: row.notify_on_review_request,
    isLeadershipAlertOn: row.notify_on_leadership_alert,
    isProposalOn: row.notify_on_proposal,
    isWeeklyReportOn: row.notify_on_weekly_report,
    isDailyReportOn: row.notify_on_daily_report,
    isAssignedOn: row.notify_on_assigned,
    isReminderOn: row.notify_on_reminders,
    isExtraUpdateOn: row.notify_on_extra_updates,
  };
}

/** The signed-in person's preferences (live mode). RLS returns only their own row; no row means all on. */
export async function getMyNotificationPreferences(): Promise<NotificationPreferences> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    throw new Error(LIVE_MODE_NOT_SET_UP_MESSAGE);
  }
  const { data, error } = await supabase
    .from("notification_preferences")
    .select("notify_on_mention, notify_on_review_request, notify_on_leadership_alert, notify_on_proposal, notify_on_weekly_report, notify_on_daily_report, notify_on_assigned, notify_on_reminders, notify_on_extra_updates")
    .maybeSingle();
  if (error) {
    throw error;
  }
  return toNotificationPreferences(data as NotificationPreferencesRow | null);
}

/** Saves the signed-in person's preferences (live mode). Resolves to an error message, or null when saved. */
export async function saveMyNotificationPreferences(
  notificationPreferences: NotificationPreferences,
): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return LIVE_MODE_NOT_SET_UP_MESSAGE;
  }
  const { error } = await supabase.rpc("kanban_set_notification_preferences", {
    p_notify_on_mention: notificationPreferences.isMentionOn,
    p_notify_on_review_request: notificationPreferences.isReviewRequestOn,
    p_notify_on_leadership_alert: notificationPreferences.isLeadershipAlertOn,
    p_notify_on_proposal: notificationPreferences.isProposalOn,
  });
  if (error) {
    return error.message;
  }
  const { error: weeklyReportError } = await supabase.rpc("kanban_set_weekly_report_preference", {
    p_enabled: notificationPreferences.isWeeklyReportOn,
  });
  if (weeklyReportError) {
    return weeklyReportError.message;
  }
  const { error: dailyReportError } = await supabase.rpc("kanban_set_daily_report_preference", {
    p_enabled: notificationPreferences.isDailyReportOn,
  });
  if (dailyReportError) {
    return dailyReportError.message;
  }
  const { error: morePreferencesError } = await supabase.rpc("kanban_set_more_notification_preferences", {
    p_notify_on_assigned: notificationPreferences.isAssignedOn,
    p_notify_on_reminders: notificationPreferences.isReminderOn,
    p_notify_on_extra_updates: notificationPreferences.isExtraUpdateOn,
  });
  return morePreferencesError ? morePreferencesError.message : null;
}
