// Derived training stats used by the Home and Progress screens.
// All weights are in kg; convert for display at the UI layer.

import { WorkoutEntry } from "./types";
import { epley1RM } from "./units";
import { muscleFor } from "./exercises";

const DAY_MS = 86_400_000;

/** Local-time YYYY-MM-DD key. */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Monday 00:00 (local) of the week containing `d`. */
export function startOfWeek(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const offset = (s.getDay() + 6) % 7; // Mon=0 … Sun=6
  s.setDate(s.getDate() - offset);
  return s;
}

/** ISO-8601 week number. */
export function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
}

export function sessionVolumeKg(w: WorkoutEntry): number {
  let v = 0;
  for (const ex of w.exercises)
    for (const s of ex.sets)
      if (!s.warmup && s.weight_kg != null && s.reps != null) v += s.weight_kg * s.reps;
  return v;
}

export function sessionSetCount(w: WorkoutEntry): number {
  return w.exercises.reduce((a, e) => a + e.sets.length, 0);
}

const PUSH = new Set(["Chest", "Shoulders", "Triceps"]);
const PULL = new Set(["Back", "Biceps"]);
const LEGS = new Set(["Quads", "Hamstrings", "Glutes", "Calves"]);

/** Auto-generated session name, e.g. "Pull · Back & Biceps". */
export function sessionTitle(w: WorkoutEntry): string {
  const setsByMuscle = new Map<string, number>();
  for (const ex of w.exercises) {
    const m = muscleFor(ex.exercise);
    setsByMuscle.set(m, (setsByMuscle.get(m) ?? 0) + ex.sets.length);
  }
  const muscles = [...setsByMuscle.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([m]) => m)
    .filter((m) => m !== "Other");
  if (muscles.length === 0) return w.exercises[0]?.exercise ?? "Session";

  const all = (group: Set<string>) => muscles.every((m) => group.has(m));
  const top = muscles.slice(0, 2).join(" & ");
  if (all(PULL)) return `Pull · ${top}`;
  if (all(PUSH)) return `Push · ${top}`;
  if (all(LEGS)) return muscles.length > 1 ? `Legs · ${top}` : "Legs";
  if (muscles.length >= 3) return "Full body";
  return top;
}

/** Best estimated 1RM (kg) per exercise within one session (working sets only). */
function sessionBests(w: WorkoutEntry): Map<string, number> {
  const best = new Map<string, number>();
  for (const ex of w.exercises)
    for (const s of ex.sets) {
      if (s.warmup || s.weight_kg == null || s.reps == null) continue;
      const e = epley1RM(s.weight_kg, s.reps);
      if (e > (best.get(ex.exercise) ?? 0)) best.set(ex.exercise, e);
    }
  return best;
}

/** IDs of sessions that beat a previous best e1RM on any exercise. */
export function prSessionIds(history: WorkoutEntry[]): Set<string> {
  const sorted = [...history].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const allTime = new Map<string, number>();
  const ids = new Set<string>();
  for (const w of sorted) {
    for (const [ex, e] of sessionBests(w)) {
      const prev = allTime.get(ex);
      if (prev != null && e > prev) ids.add(w.id);
      if (prev == null || e > prev) allTime.set(ex, e);
    }
  }
  return ids;
}

export interface WeekSummary {
  days: { date: Date; trained: boolean; volumeKg: number; isToday: boolean }[];
  volumeKg: number;
  sessions: number;
  /** % change vs last week at the same point in the week, or null if no data then. */
  changePct: number | null;
  /** Consecutive weeks (ending this week, or last week if none yet) with ≥1 session. */
  weekStreak: number;
}

export function weekSummary(history: WorkoutEntry[], now = new Date()): WeekSummary {
  const start = startOfWeek(now);
  const todayKey = dayKey(now);
  const byDay = new Map<string, number>();
  const sessionsByDay = new Map<string, number>();
  for (const w of history) {
    const k = dayKey(new Date(w.created_at));
    byDay.set(k, (byDay.get(k) ?? 0) + sessionVolumeKg(w));
    sessionsByDay.set(k, (sessionsByDay.get(k) ?? 0) + 1);
  }

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const k = dayKey(date);
    return {
      date,
      trained: sessionsByDay.has(k),
      volumeKg: byDay.get(k) ?? 0,
      isToday: k === todayKey,
    };
  });

  const lastStart = new Date(start);
  lastStart.setDate(start.getDate() - 7);
  let volumeKg = 0;
  let sessions = 0;
  let lastWeekKg = 0;
  for (const w of history) {
    const t = new Date(w.created_at);
    if (t >= start) {
      volumeKg += sessionVolumeKg(w);
      sessions++;
    } else if (t >= lastStart && t.getTime() <= now.getTime() - 7 * DAY_MS) {
      lastWeekKg += sessionVolumeKg(w);
    }
  }

  // week streak
  const weeks = new Set(history.map((w) => startOfWeek(new Date(w.created_at)).getTime()));
  let cursor = new Date(start);
  if (!weeks.has(cursor.getTime())) cursor.setDate(cursor.getDate() - 7);
  let weekStreak = 0;
  while (weeks.has(cursor.getTime())) {
    weekStreak++;
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 7);
  }

  return {
    days,
    volumeKg,
    sessions,
    changePct: lastWeekKg > 0 ? Math.round(((volumeKg - lastWeekKg) / lastWeekKg) * 100) : null,
    weekStreak,
  };
}

export interface PersonalBest {
  exercise: string;
  weightKg: number;
  reps: number;
  e1rmKg: number;
}

/** Heaviest set (by estimated 1RM) for each exercise, strongest first. */
export function personalBests(history: WorkoutEntry[]): PersonalBest[] {
  const best = new Map<string, PersonalBest>();
  for (const w of history)
    for (const ex of w.exercises)
      for (const s of ex.sets) {
        if (s.warmup || s.weight_kg == null || s.reps == null) continue;
        const e = epley1RM(s.weight_kg, s.reps);
        const cur = best.get(ex.exercise);
        if (!cur || e > cur.e1rmKg)
          best.set(ex.exercise, { exercise: ex.exercise, weightKg: s.weight_kg, reps: s.reps, e1rmKg: e });
      }
  return [...best.values()].sort((a, b) => b.e1rmKg - a.e1rmKg);
}

export interface SeriesPoint {
  date: string; // YYYY-MM-DD
  e1rmKg: number;
  volumeKg: number;
}

/** Per-day best e1RM and volume for one exercise, oldest first. */
export function exerciseSeries(
  history: WorkoutEntry[],
  exercise: string,
  sinceMs?: number
): SeriesPoint[] {
  const byDay = new Map<string, { e1rmKg: number; volumeKg: number }>();
  for (const w of history) {
    const t = new Date(w.created_at);
    if (sinceMs != null && t.getTime() < sinceMs) continue;
    const k = dayKey(t);
    for (const ex of w.exercises) {
      if (ex.exercise !== exercise) continue;
      for (const s of ex.sets) {
        if (s.warmup || s.weight_kg == null || s.reps == null) continue;
        const cur = byDay.get(k) ?? { e1rmKg: 0, volumeKg: 0 };
        cur.volumeKg += s.weight_kg * s.reps;
        cur.e1rmKg = Math.max(cur.e1rmKg, epley1RM(s.weight_kg, s.reps));
        byDay.set(k, cur);
      }
    }
  }
  return [...byDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({ date, ...v }));
}
