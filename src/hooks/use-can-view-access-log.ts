"use client";

import { useEffect, useState } from "react";
import { canViewAccessLog } from "@/api/access-log";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";

/** Whether the signed-in person sees the access log link (US-9.3). Starts as no; mock mode shows it to admins. */
export function useCanViewAccessLog(): boolean {
  const { dataMode } = useDataMode();
  const { currentUser } = useCurrentUser();

  const [canView, setCanView] = useState(false);

  useEffect(() => {
    if (dataMode !== "live") {
      return;
    }
    let isCancelled = false;
    canViewAccessLog().then((allowed) => {
      if (!isCancelled) {
        setCanView(allowed);
      }
    });
    return () => {
      isCancelled = true;
    };
  }, [dataMode]);

  return dataMode === "live" ? canView : currentUser.role === "admin";
}
