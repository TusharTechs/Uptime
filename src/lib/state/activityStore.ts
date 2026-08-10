"use client";

import { create } from "zustand";

export interface ActivityEntry {
  id: number;
  time: string;
  source: string;
  message: string;
}

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  timeZone: "Asia/Kolkata",
});

let counter = 0;

interface ActivityState {
  entries: ActivityEntry[];
  log: (source: string, message: string) => void;
}

/**
 * Real session events only (Blueprint §2 / brief §1): a visitor connecting,
 * navigating, or submitting to the Engine. Never a fabricated production
 * metric — there's nothing here that isn't literally true of this browser
 * session, right now.
 */
export const useActivityStore = create<ActivityState>((set) => ({
  entries: [],
  log: (source, message) =>
    set((s) => {
      counter += 1;
      const entry: ActivityEntry = { id: counter, time: timeFormatter.format(new Date()), source, message };
      return { entries: [...s.entries, entry].slice(-6) };
    }),
}));
