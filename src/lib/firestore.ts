import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "./firebase";
import { WorkoutEntry } from "./types";

// Workouts stored at: users/{uid}/workouts/{id}

/**
 * Firestore only resolves writes once the server confirms them, which never
 * happens offline. The write is already saved to the on-device cache and
 * queued, so wait briefly for fast errors (e.g. permission-denied) and move on.
 */
async function queued(write: Promise<void>): Promise<void> {
  write.catch((e) => console.error("Sync failed:", e));
  await Promise.race([write, new Promise<void>((r) => setTimeout(r, 1500))]);
}
function col(uid: string) {
  return collection(db, "users", uid, "workouts");
}

export async function saveWorkoutRemote(
  uid: string,
  entry: WorkoutEntry
): Promise<void> {
  await queued(setDoc(doc(db, "users", uid, "workouts", entry.id), entry));
}

export async function getWorkoutsRemote(uid: string): Promise<WorkoutEntry[]> {
  const q = query(col(uid), orderBy("created_at", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as WorkoutEntry);
}

export async function deleteWorkoutRemote(
  uid: string,
  id: string
): Promise<void> {
  await queued(deleteDoc(doc(db, "users", uid, "workouts", id)));
}
