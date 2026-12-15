// Friends: usernames, friend requests and a shared workout feed.
//
//   usernames/{name}               { uid }                       – unique handle → uid
//   profiles/{uid}                 { username, display_name, share, created_at }
//   friendships/{uidA_uidB}        { members:[a,b] (sorted), requester, status: pending|accepted, created_at }
//   users/{uid}/shared/{workoutId} { …workout summary, no notes }  – readable by accepted friends only
//
// Access is enforced by firestore.rules; this file just reads/writes.

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { WorkoutEntry } from "./types";

export interface Profile {
  username: string;
  display_name: string;
  share: boolean;
}

export interface Friendship {
  id: string;
  members: [string, string];
  requester: string;
  status: "pending" | "accepted";
}

export interface SharedWorkout extends Omit<WorkoutEntry, "notes" | "raw_text"> {
  owner: string;
  username: string;
}

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
export const pairId = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);
export const otherMember = (f: Friendship, me: string) => (f.members[0] === me ? f.members[1] : f.members[0]);

export async function getProfile(uid: string): Promise<Profile | null> {
  const snap = await getDoc(doc(db, "profiles", uid));
  return snap.exists() ? (snap.data() as Profile) : null;
}

export function watchProfile(uid: string, cb: (p: Profile | null) => void) {
  return onSnapshot(
    doc(db, "profiles", uid),
    (s) => cb(s.exists() ? (s.data() as Profile) : null),
    () => cb(null)
  );
}

/** Claim a username (fails if taken) and create the public profile. */
export async function createProfile(uid: string, username: string, displayName: string, share: boolean) {
  const name = username.trim().toLowerCase();
  if (!USERNAME_RE.test(name)) throw Object.assign(new Error("bad username"), { code: "username/invalid" });
  const existing = await getDoc(doc(db, "usernames", name));
  if (existing.exists() && existing.data().uid !== uid) throw Object.assign(new Error("taken"), { code: "username/taken" });
  const batch = writeBatch(db);
  batch.set(doc(db, "usernames", name), { uid });
  batch.set(doc(db, "profiles", uid), {
    username: name,
    display_name: displayName.trim().slice(0, 40),
    share,
    created_at: serverTimestamp(),
  });
  await batch.commit();
}

export async function setSharing(uid: string, share: boolean) {
  await updateDoc(doc(db, "profiles", uid), { share });
}

/** Look up a user by username. */
export async function findUser(username: string): Promise<{ uid: string; profile: Profile } | null> {
  const name = username.trim().toLowerCase().replace(/^@/, "");
  if (!USERNAME_RE.test(name)) return null;
  const u = await getDoc(doc(db, "usernames", name));
  if (!u.exists()) return null;
  const uid = u.data().uid as string;
  const profile = await getProfile(uid);
  return profile ? { uid, profile } : null;
}

export async function sendRequest(me: string, other: string) {
  if (me === other) throw Object.assign(new Error("self"), { code: "friend/self" });
  const id = pairId(me, other);
  const existing = await getDoc(doc(db, "friendships", id));
  if (existing.exists()) throw Object.assign(new Error("exists"), { code: "friend/exists" });
  const members = [me, other].sort() as [string, string];
  await setDoc(doc(db, "friendships", id), { members, requester: me, status: "pending", created_at: serverTimestamp() });
}

export const acceptRequest = (f: Friendship) => updateDoc(doc(db, "friendships", f.id), { status: "accepted" });
export const removeFriendship = (f: Friendship) => deleteDoc(doc(db, "friendships", f.id));

export function watchFriendships(me: string, cb: (f: Friendship[]) => void) {
  return onSnapshot(
    query(collection(db, "friendships"), where("members", "array-contains", me)),
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Friendship, "id">) }))),
    () => cb([])
  );
}

/** Copy a workout to the shared feed if the user has sharing on (notes stay private). */
export async function shareWorkout(uid: string, w: WorkoutEntry) {
  const profile = await getProfile(uid).catch(() => null);
  if (!profile?.share) return;
  const shared: SharedWorkout = {
    id: w.id,
    created_at: w.created_at,
    exercises: w.exercises,
    owner: uid,
    username: profile.username,
    ...(w.duration_s != null ? { duration_s: w.duration_s } : {}),
    ...(w.title ? { title: w.title } : {}),
  };
  await setDoc(doc(db, "users", uid, "shared", w.id), shared);
}

export const unshareWorkout = (uid: string, id: string) => deleteDoc(doc(db, "users", uid, "shared", id));

/** Latest shared workouts from each friend, newest first. */
export async function loadFeed(friendUids: string[], perFriend = 15): Promise<SharedWorkout[]> {
  const lists = await Promise.all(
    friendUids.map((f) =>
      getDocs(query(collection(db, "users", f, "shared"), orderBy("created_at", "desc"), limit(perFriend)))
        .then((s) => s.docs.map((d) => d.data() as SharedWorkout))
        .catch(() => [] as SharedWorkout[])
    )
  );
  return lists.flat().sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/** Remove everything social for this user (used by delete account). */
export async function deleteSocialData(uid: string) {
  const shared = await getDocs(collection(db, "users", uid, "shared"));
  const friendships = await getDocs(query(collection(db, "friendships"), where("members", "array-contains", uid)));
  const profile = await getProfile(uid).catch(() => null);
  const batch = writeBatch(db);
  shared.docs.forEach((d) => batch.delete(d.ref));
  friendships.docs.forEach((d) => batch.delete(d.ref));
  if (profile) {
    batch.delete(doc(db, "usernames", profile.username));
    batch.delete(doc(db, "profiles", uid));
  }
  await batch.commit();
}
