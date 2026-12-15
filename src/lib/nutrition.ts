"use client";

// Daily nutrition log. Signed in: Firestore (works offline via the on-device
// cache, syncs later). Signed out: this device only.
//   users/{uid}/nutrition/{YYYY-MM-DD}  { date, entries: NutritionEntry[] }
//   users/{uid}/meta/nutrition          { goals, usuals, extras }

import { useCallback, useEffect, useMemo, useState } from "react";
import { arrayRemove, arrayUnion, collection, doc, onSnapshot, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { useAuth } from "./auth";
import { dayKey } from "./stats";
import { NutritionEntry, NutritionGoals } from "./types";

export interface Usual {
  label: string;
  protein_g: number;
  carbs_g: number;
  fibre_g: number;
  kcal: number;
  water_ml: number;
}

export interface NutritionMeta {
  goals: NutritionGoals;
  usuals: Usual[];
  /** Show carbs / fibre / calories as well as protein + water. */
  extras: boolean;
}

export const DEFAULT_META: NutritionMeta = {
  goals: { protein_g: 150, water_ml: 3000, carbs_g: 250, fibre_g: 30, kcal: 2500 },
  usuals: [{ label: "Protein shake", protein_g: 25, carbs_g: 3, fibre_g: 0, kcal: 120, water_ml: 0 }],
  extras: false,
};

export const blankEntry = (): Omit<NutritionEntry, "id" | "at"> => ({
  protein_g: 0, carbs_g: 0, fibre_g: 0, kcal: 0, water_ml: 0,
});

const localDayKey = (d: string) => `naturalreps-nutrition-${d}`;
const LOCAL_META = "naturalreps-nutrition-meta";

function readLocal<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export function useNutrition(date: Date) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const day = dayKey(date);
  const [entries, setEntries] = useState<NutritionEntry[]>([]);
  const [meta, setMeta] = useState<NutritionMeta>(DEFAULT_META);
  const [error, setError] = useState("");

  // live subscription (instant from cache, also when offline)
  useEffect(() => {
    if (!uid) {
      const load = () => {
        setEntries(readLocal<NutritionEntry[]>(localDayKey(day), []));
        setMeta({ ...DEFAULT_META, ...readLocal<Partial<NutritionMeta>>(LOCAL_META, {}) });
      };
      queueMicrotask(load);
      return;
    }
    const unsubDay = onSnapshot(
      doc(db, "users", uid, "nutrition", day),
      (snap) => setEntries(((snap.data()?.entries ?? []) as NutritionEntry[]).slice().sort((a, b) => a.at.localeCompare(b.at))),
      (e) => setError(e.code === "permission-denied" ? "Nutrition sync blocked — publish the latest firestore.rules." : "Couldn't load nutrition.")
    );
    const unsubMeta = onSnapshot(
      doc(db, "users", uid, "meta", "nutrition"),
      (snap) => setMeta({ ...DEFAULT_META, ...(snap.data() as Partial<NutritionMeta> | undefined) }),
      () => {}
    );
    return () => {
      unsubDay();
      unsubMeta();
    };
  }, [uid, day]);

  const add = useCallback(
    (e: Omit<NutritionEntry, "id" | "at">) => {
      const entry: NutritionEntry = { ...blankEntry(), ...e, id: crypto.randomUUID(), at: new Date().toISOString() };
      if (!entry.label) delete entry.label;
      if (!uid) {
        const next = [...readLocal<NutritionEntry[]>(localDayKey(day), []), entry];
        localStorage.setItem(localDayKey(day), JSON.stringify(next));
        setEntries(next);
        return;
      }
      setDoc(doc(db, "users", uid, "nutrition", day), { date: day, entries: arrayUnion(entry) }, { merge: true }).catch(
        () => setError("Couldn't save — it will retry when you're back online.")
      );
    },
    [uid, day]
  );

  const remove = useCallback(
    (entry: NutritionEntry) => {
      if (!uid) {
        const next = readLocal<NutritionEntry[]>(localDayKey(day), []).filter((x) => x.id !== entry.id);
        localStorage.setItem(localDayKey(day), JSON.stringify(next));
        setEntries(next);
        return;
      }
      setDoc(doc(db, "users", uid, "nutrition", day), { entries: arrayRemove(entry) }, { merge: true }).catch(() => {});
    },
    [uid, day]
  );

  const saveMeta = useCallback(
    (patch: Partial<NutritionMeta>) => {
      const next = { ...meta, ...patch };
      setMeta(next);
      if (!uid) localStorage.setItem(LOCAL_META, JSON.stringify(next));
      else setDoc(doc(db, "users", uid, "meta", "nutrition"), next).catch(() => {});
    },
    [uid, meta]
  );

  const totals = useMemo(
    () =>
      entries.reduce(
        (t, e) => ({
          protein_g: t.protein_g + (e.protein_g || 0),
          carbs_g: t.carbs_g + (e.carbs_g || 0),
          fibre_g: t.fibre_g + (e.fibre_g || 0),
          kcal: t.kcal + (e.kcal || 0),
          water_ml: t.water_ml + (e.water_ml || 0),
        }),
        blankEntry()
      ),
    [entries]
  );

  return { entries, totals, meta, add, remove, saveMeta, error };
}

export interface DayTotals {
  date: string; // YYYY-MM-DD
  protein_g: number;
  carbs_g: number;
  fibre_g: number;
  kcal: number;
  water_ml: number;
  logged: boolean;
}

function sum(entries: NutritionEntry[]): Omit<DayTotals, "date" | "logged"> {
  return entries.reduce(
    (t, e) => ({
      protein_g: t.protein_g + (e.protein_g || 0),
      carbs_g: t.carbs_g + (e.carbs_g || 0),
      fibre_g: t.fibre_g + (e.fibre_g || 0),
      kcal: t.kcal + (e.kcal || 0),
      water_ml: t.water_ml + (e.water_ml || 0),
    }),
    blankEntry()
  );
}

/** Daily totals for the last `days` days (oldest first), plus goals. */
export function useNutritionHistory(days: number) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [byDay, setByDay] = useState<Record<string, NutritionEntry[]>>({});
  const [meta, setMeta] = useState<NutritionMeta>(DEFAULT_META);

  const keys = useMemo(() => {
    const now = new Date();
    return Array.from({ length: days }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i))));
  }, [days]);

  useEffect(() => {
    if (!uid) {
      queueMicrotask(() => {
        setByDay(Object.fromEntries(keys.map((k) => [k, readLocal<NutritionEntry[]>(localDayKey(k), [])])));
        setMeta({ ...DEFAULT_META, ...readLocal<Partial<NutritionMeta>>(LOCAL_META, {}) });
      });
      return;
    }
    const q = query(collection(db, "users", uid, "nutrition"), where("date", ">=", keys[0]), where("date", "<=", keys[keys.length - 1]));
    const unsub = onSnapshot(
      q,
      (snap) => setByDay(Object.fromEntries(snap.docs.map((d) => [d.id, (d.data().entries ?? []) as NutritionEntry[]]))),
      () => {}
    );
    const unsubMeta = onSnapshot(
      doc(db, "users", uid, "meta", "nutrition"),
      (snap) => setMeta({ ...DEFAULT_META, ...(snap.data() as Partial<NutritionMeta> | undefined) }),
      () => {}
    );
    return () => {
      unsub();
      unsubMeta();
    };
  }, [uid, keys]);

  const series: DayTotals[] = useMemo(
    () => keys.map((date) => ({ date, ...sum(byDay[date] ?? []), logged: (byDay[date] ?? []).length > 0 })),
    [keys, byDay]
  );
  return { series, meta };
}
