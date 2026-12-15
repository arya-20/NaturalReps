"use client";

import { useCallback, useMemo } from "react";
import { useAuth } from "./auth";
import { WorkoutEntry } from "./types";
import { saveWorkout, getWorkouts, deleteWorkout } from "./storage";
import { saveWorkoutRemote, getWorkoutsRemote, deleteWorkoutRemote } from "./firestore";
import { shareWorkout, unshareWorkout } from "./social";

/**
 * Unified workout storage. Signed in: Firestore (per-user, offline cache), and
 * a copy goes to the friends feed if sharing is on. Signed out: IndexedDB.
 */
export function useStorage() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const save = useCallback(
    async (entry: WorkoutEntry) => {
      if (uid) {
        await saveWorkoutRemote(uid, entry);
        shareWorkout(uid, entry).catch((e) => console.error("Share failed:", e));
      } else await saveWorkout(entry);
    },
    [uid]
  );

  const list = useCallback(async (): Promise<WorkoutEntry[]> => {
    if (uid) return getWorkoutsRemote(uid);
    return getWorkouts();
  }, [uid]);

  const remove = useCallback(
    async (id: string) => {
      if (uid) {
        await deleteWorkoutRemote(uid, id);
        unshareWorkout(uid, id).catch(() => {});
      } else await deleteWorkout(id);
    },
    [uid]
  );

  // Stable object so effects depending on it don't re-run every render.
  return useMemo(() => ({ save, list, remove, signedIn: !!uid }), [save, list, remove, uid]);
}
