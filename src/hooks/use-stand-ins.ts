"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { endStandIn, getStandIns, setStandIn } from "@/api/stand-ins";
import { useCurrentUser } from "@/components/current-user-provider";
import { useDataMode } from "@/components/data-mode-provider";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import { readStoredValue, writeStoredValue } from "@/lib/browser-storage";
import { toStandIns } from "@/lib/stand-in";
import { showRequestErrorToast } from "@/lib/toast";
import type { StandIn, StandInRow } from "@/types/stand-in";

const STAND_INS_STORAGE_KEY = "ffl-sample-stand-ins";
const NO_STAND_INS: StandIn[] = [];

const listeners = new Set<() => void>();
// useSyncExternalStore needs the same object back until the stored text changes.
let cachedText: string | null | undefined;
let cachedStandIns: StandIn[] = NO_STAND_INS;

function subscribeToStandIns(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The sample data until something is saved: Quinn covers Avery for a week. */
function getSampleStandIns(): StandIn[] {
  const today = getCentralToday();
  return [{ userName: "Avery", standInName: "Quinn", startsOn: today, endsOn: addDaysToIsoDate(today, 7) }];
}

function readStandIns(): StandIn[] {
  const storedText = readStoredValue(STAND_INS_STORAGE_KEY);
  if (storedText !== cachedText) {
    cachedText = storedText;
    try {
      cachedStandIns = storedText === null ? getSampleStandIns() : (JSON.parse(storedText) as StandIn[]);
    } catch {
      cachedStandIns = NO_STAND_INS;
    }
  }
  return cachedStandIns;
}

/**
 * Who stands in for whom, and saving it: the database in live mode, this browser in sample mode.
 * Saving resolves to whether it worked; a failure is shown as a toast.
 */
export function useStandIns() {
  const { dataMode } = useDataMode();
  const { teamMembers } = useCurrentUser();
  const isLive = dataMode === "live";
  const storedStandIns = useSyncExternalStore(subscribeToStandIns, readStandIns, () => NO_STAND_INS);
  const [standInRows, setStandInRows] = useState<StandInRow[]>([]);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!isLive) {
      return;
    }
    let isCancelled = false;
    getStandIns()
      .then((loadedRows) => {
        if (!isCancelled) {
          setStandInRows(loadedRows);
        }
      })
      .catch((loadError: unknown) => {
        if (!isCancelled) {
          showRequestErrorToast(loadError, "load who is standing in");
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [isLive, reloadCount]);

  /** Replaces `userName`'s entry; null ends it. */
  const saveStandIn = useCallback(
    async (userName: string, standIn: StandIn | null) => {
      if (!isLive) {
        const otherStandIns = readStandIns().filter((entry) => entry.userName !== userName);
        writeStoredValue(STAND_INS_STORAGE_KEY, JSON.stringify(standIn ? [...otherStandIns, standIn] : otherStandIns));
        listeners.forEach((listener) => listener());
        return true;
      }
      const getUserId = (name: string) => teamMembers.find((member) => member.name === name)?.id ?? "";
      try {
        if (standIn) {
          await setStandIn(getUserId(userName), getUserId(standIn.standInName), standIn.startsOn, standIn.endsOn);
        } else {
          await endStandIn(getUserId(userName));
        }
      } catch (saveError) {
        showRequestErrorToast(saveError, standIn ? "save the stand-in" : "end the stand-in");
        return false;
      }
      setReloadCount((count) => count + 1);
      return true;
    },
    [isLive, teamMembers],
  );

  const liveStandIns = useMemo(() => toStandIns(standInRows, teamMembers), [standInRows, teamMembers]);

  return { standIns: isLive ? liveStandIns : storedStandIns, saveStandIn };
}
