"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useDataMode } from "@/components/data-mode-provider";
import { addDaysToIsoDate, getCentralToday } from "@/lib/daily-tasks";
import { readStoredValue, writeStoredValue } from "@/lib/browser-storage";
import type { StandIn } from "@/types/stand-in";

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
 * Stand-ins, in sample mode only, kept in this browser.
 * TODO: Load and save review_stand_ins once its migration is applied, then drop the sample store.
 */
export function useStandIns() {
  const { dataMode } = useDataMode();
  const isAvailable = dataMode !== "live";
  const storedStandIns = useSyncExternalStore(subscribeToStandIns, readStandIns, () => NO_STAND_INS);

  /** Replaces `userName`'s entry; null ends it. */
  const saveStandIn = useCallback((userName: string, standIn: StandIn | null) => {
    const otherStandIns = readStandIns().filter((entry) => entry.userName !== userName);
    writeStoredValue(STAND_INS_STORAGE_KEY, JSON.stringify(standIn ? [...otherStandIns, standIn] : otherStandIns));
    listeners.forEach((listener) => listener());
  }, []);

  return { isAvailable, standIns: isAvailable ? storedStandIns : NO_STAND_INS, saveStandIn };
}
