"use client";

// Live workout session: a running log the user keeps adding to.
// Saved to the device on every change, so closing the app loses nothing.

import { useCallback, useRef, useState } from "react";
import { Exercise, WorkoutEntry } from "./types";
import { parseIntoSession, SessionUpdate } from "./ruleParser";
import { learnPhrase } from "./userVocab";
import { Unit } from "./units";

const KEY = "naturalreps-session-v1";

export interface ActiveSession {
  id: string;
  started_at: string; // ISO
  exercises: Exercise[];
  /** Exercise that bare numbers ("80 for 8") are added to. */
  current: string | null;
  /** When the last set was added — drives the rest timer. */
  last_set_at: string | null;
  /** What the user said for each exercise (to learn from renames). */
  phrases: Record<string, string>;
  log: string[];
  /** User-chosen workout name (optional). */
  title?: string;
}

const countSets = (ex: Exercise[]) => ex.reduce((n, e) => n + e.sets.length, 0);

function load(): ActiveSession | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

function persist(s: ActiveSession | null) {
  if (s) localStorage.setItem(KEY, JSON.stringify(s));
  else {
    localStorage.removeItem(KEY);
    Object.keys(localStorage)
      .filter((k) => k.startsWith("naturalreps-voicetip-"))
      .forEach((k) => localStorage.removeItem(k));
  }
}

export function useActiveSession(unit: Unit) {
  const [session, setSession] = useState<ActiveSession | null>(load);
  const [history, setHistory] = useState<ActiveSession[]>([]); // undo stack
  const ref = useRef(session);

  const commit = useCallback((next: ActiveSession | null, undoable = true) => {
    const prev = ref.current;
    if (undoable && prev) setHistory((h) => [...h.slice(-19), prev]);
    persist(next);
    ref.current = next;
    setSession(next);
  }, []);

  /** Apply a change; bumps the rest timer if sets were added. */
  const update = useCallback(
    (fn: (s: ActiveSession) => ActiveSession) => {
      const cur = ref.current;
      if (!cur) return;
      const next = fn(cur);
      if (next === cur) return;
      if (countSets(next.exercises) > countSets(cur.exercises)) next.last_set_at = new Date().toISOString();
      commit(next);
    },
    [commit]
  );

  const start = useCallback(() => {
    const s: ActiveSession = {
      id: crypto.randomUUID(),
      started_at: new Date().toISOString(),
      exercises: [],
      current: null,
      last_set_at: null,
      phrases: {},
      log: [],
    };
    setHistory([]);
    commit(s, false);
    return s;
  }, [commit]);

  /** Add an utterance / typed line to the session. */
  const say = useCallback(
    (text: string): SessionUpdate | null => {
      const cur = ref.current;
      if (!cur || !text.trim()) return null;
      const res = parseIntoSession(text, cur.exercises, cur.current, unit);
      if (!res.changes.length) return res;
      const phrases = { ...cur.phrases };
      for (const c of res.changes) if (c.created && c.phrase) phrases[c.exercise] = c.phrase;
      update((s) => ({ ...s, exercises: res.exercises, current: res.current, phrases, log: [...s.log, text.trim()] }));
      return res;
    },
    [unit, update]
  );

  const setExercise = useCallback(
    (idx: number, ex: Exercise) =>
      update((s) => ({ ...s, exercises: s.exercises.map((e, i) => (i === idx ? ex : e)), current: ex.exercise })),
    [update]
  );

  const removeExercise = useCallback(
    (idx: number) =>
      update((s) => {
        const exercises = s.exercises.filter((_, i) => i !== idx);
        const current = exercises.some((e) => e.exercise === s.current) ? s.current : exercises.at(-1)?.exercise ?? null;
        return { ...s, exercises, current };
      }),
    [update]
  );

  const addExercise = useCallback(
    (name: string) =>
      update((s) =>
        s.exercises.some((e) => e.exercise === name)
          ? { ...s, current: name }
          : { ...s, exercises: [...s.exercises, { exercise: name, sets: [] }], current: name }
      ),
    [update]
  );

  /** Rename (or merge into) another exercise, and learn the phrase for next time. */
  const renameExercise = useCallback(
    (idx: number, name: string) =>
      update((s) => {
        const from = s.exercises[idx];
        if (!from || from.exercise === name) return s;
        const phrase = s.phrases[from.exercise];
        if (phrase) learnPhrase(phrase, name);
        const targetIdx = s.exercises.findIndex((e) => e.exercise === name);
        let exercises: Exercise[];
        if (targetIdx >= 0) {
          exercises = s.exercises
            .map((e, i) => (i === targetIdx ? { ...e, sets: [...e.sets, ...from.sets] } : e))
            .filter((_, i) => i !== idx);
        } else exercises = s.exercises.map((e, i) => (i === idx ? { ...e, exercise: name } : e));
        const phrases = { ...s.phrases, ...(phrase ? { [name]: phrase } : {}) };
        return { ...s, exercises, current: name, phrases };
      }),
    [update]
  );

  /** Move the start time (e.g. forgot to press start). Never in the future. */
  const setStartedAt = useCallback(
    (iso: string) => {
      const cur = ref.current;
      const t = new Date(iso).getTime();
      if (cur && Number.isFinite(t)) commit({ ...cur, started_at: new Date(Math.min(t, Date.now())).toISOString() }, false);
    },
    [commit]
  );

  /** Rename the workout (not part of undo history). */
  const setTitle = useCallback(
    (title: string) => {
      const cur = ref.current;
      if (cur) commit({ ...cur, title: title.slice(0, 60) }, false);
    },
    [commit]
  );

  const setCurrent = useCallback((name: string) => update((s) => ({ ...s, current: name })), [update]);

  const undo = useCallback(() => {
    const prev = history.at(-1);
    if (!prev) return;
    persist(prev);
    ref.current = prev;
    setSession(prev);
    setHistory((h) => h.slice(0, -1));
  }, [history]);

  /** Build the workout to save and clear the session. Returns null if nothing was logged. */
  const finish = useCallback((extra: { title?: string; notes?: string; duration_s?: number } = {}): WorkoutEntry | null => {
    const session = ref.current;
    if (!session) return null;
    const exercises = session.exercises.filter((e) => e.sets.length);
    commit(null, false);
    setHistory([]);
    if (!exercises.length) return null;
    return {
      id: session.id,
      created_at: session.started_at,
      raw_text: session.log.join("\n"),
      exercises,
      duration_s: Math.max(
        60,
        Math.round(extra.duration_s ?? (Date.now() - new Date(session.started_at).getTime()) / 1000)
      ),
      ...((extra.title ?? session.title)?.trim() ? { title: (extra.title ?? session.title)!.trim().slice(0, 60) } : {}),
      ...(extra.notes?.trim() ? { notes: extra.notes.trim().slice(0, 1000) } : {}),
    };
  }, [commit]);

  const discard = useCallback(() => {
    commit(null, false);
    setHistory([]);
  }, [commit]);

  return {
    session,
    canUndo: history.length > 0,
    start,
    say,
    setExercise,
    removeExercise,
    addExercise,
    renameExercise,
    setCurrent,
    setTitle,
    setStartedAt,
    undo,
    finish,
    discard,
  };
}

export type SessionApi = ReturnType<typeof useActiveSession>;

/** "4:05", "1:02:33" */
export function formatElapsed(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
