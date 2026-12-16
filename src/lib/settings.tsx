"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { Unit } from "./units";

// Device preferences (stored on this phone).
export interface Prefs {
  unit: Unit;
  /** Alert when rest reaches this many seconds (0 = off). */
  restTarget: number;
  /** Speech recognition language. */
  voiceLang: string;
  /** Keep the screen awake during a live session. */
  keepAwake: boolean;
  /** Log immediately after speaking (otherwise the transcript waits in the box). */
  autoSendVoice: boolean;
}

const DEFAULTS: Prefs = { unit: "kg", restTarget: 120, voiceLang: "en-GB", keepAwake: true, autoSendVoice: false };
const KEY = "naturalreps-prefs-v1";
const LEGACY_UNIT_KEY = "naturalreps-unit";

function load(): Prefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Prefs> | null;
    const legacy = localStorage.getItem(LEGACY_UNIT_KEY);
    return { ...DEFAULTS, ...(legacy === "kg" || legacy === "lb" ? { unit: legacy } : {}), ...saved };
  } catch {
    return DEFAULTS;
  }
}

interface Settings extends Prefs {
  setUnit: (u: Unit) => void;
  setPrefs: (p: Partial<Prefs>) => void;
}

const SettingsContext = createContext<Settings | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [prefs, setState] = useState<Prefs>(load);

  function setPrefs(p: Partial<Prefs>) {
    setState((cur) => {
      const next = { ...cur, ...p };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }

  return (
    <SettingsContext.Provider value={{ ...prefs, setPrefs, setUnit: (unit) => setPrefs({ unit }) }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): Settings {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
