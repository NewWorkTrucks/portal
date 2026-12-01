import { getGoogleCalendarConfig } from "@/lib/google-calendar/config";
import { deleteConnection } from "@/lib/google-calendar/connection-store";
import { createGoogleCalendarError } from "@/lib/google-calendar/errors";
import { revokeAccess } from "@/lib/google-calendar/google-api";
import {
  createErrorResponse,
  createPrivateJsonResponse,
  requireSignedInUserId,
} from "@/lib/google-calendar/route-helpers";
import type { DisconnectCalendarResult } from "@/types/google-calendar";

/** Disconnects the signed-in person's calendar: deletes the saved token, then removes access at Google. */
export async function DELETE() {
  try {
    const userId = await requireSignedInUserId();
    const config = getGoogleCalendarConfig();
    if (!config) {
      throw createGoogleCalendarError("google-calendar-not-set-up", "The Google Calendar settings are missing.");
    }
    const deletedConnection = await deleteConnection(config, userId);
    const result: DisconnectCalendarResult = {
      isRevokedAtGoogle:
        deletedConnection === null ||
        (deletedConnection.refreshToken !== null && (await revokeAccess(deletedConnection.refreshToken))),
    };
    return createPrivateJsonResponse(result);
  } catch (disconnectError) {
    return createErrorResponse(disconnectError);
  }
}
