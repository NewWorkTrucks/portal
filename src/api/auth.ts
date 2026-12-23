import { recordActivityEvent } from "@/api/access-log";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import type { DataMode } from "@/types/data-mode";
import { turnOffPush } from "@/lib/push-notifications";
import { removeAllTicketDrafts } from "@/lib/ticket-drafts";

const SIGN_IN_NOT_SET_UP_MESSAGE = "Sign-in isn't set up.";

const INVALID_LOGIN_MESSAGE = "Email or username or password is incorrect.";

/**
 * Resolves an email-or-username entry to the account's email. An entry with "@" is an email;
 * otherwise the server looks up the username. Resolves to null when no account has it.
 */
async function resolveLoginEmail(login: string): Promise<string | null> {
  if (login.includes("@")) {
    return login;
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return null;
  }
  const { data, error } = await supabase.rpc("resolve_login_email", { p_login: login });
  if (error) {
    return null;
  }
  return data ?? null;
}

/** Resolves to an error message, or null once signed in (live mode). */
export async function signInWithPassword(
  emailOrUsername: string,
  password: string,
): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return SIGN_IN_NOT_SET_UP_MESSAGE;
  }
  const email = await resolveLoginEmail(emailOrUsername.trim());
  if (!email) {
    // Same message for an unknown username and a wrong password, so accounts can't be probed.
    return INVALID_LOGIN_MESSAGE;
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) {
    return null;
  }
  // Same message for an unknown email and a wrong password, so accounts can't be probed.
  return error.code === "invalid_credentials" ? INVALID_LOGIN_MESSAGE : error.message;
}

/** Resolves to an error message, or null once the signed-in account's password is changed. */
export async function changePassword(
  newPassword: string,
): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return SIGN_IN_NOT_SET_UP_MESSAGE;
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (!error) {
    return null;
  }
  return error.code === "same_password"
    ? "Choose a password different from your current one."
    : error.message;
}

/** "local" ends only this browser's session; the default ends the person's sessions everywhere. */
export async function signOut(dataMode: DataMode, scope: "global" | "local" = "global"): Promise<void> {
  // A shared computer must not keep this person's unsaved ticket text.
  removeAllTicketDrafts();

  if (dataMode === "mock") {
    // TODO: Mock mode has no session; live mode signs out of Supabase below.
    window.alert("TODO: sign out (mock mode has no session)");
    return;
  }

  // A signed-out computer must not keep showing this person's notifications.
  try {
    await turnOffPush("live");
  } catch (error) {
    console.error("Couldn't turn off notifications while signing out", error);
  }
  // Recorded first: afterwards there's no session to record it with.
  await recordActivityEvent("sign-out");
  // LiveCurrentUserProvider sees the SIGNED_OUT event and sends the user to /login.
  await getSupabaseBrowserClient()?.auth.signOut({ scope });
}
