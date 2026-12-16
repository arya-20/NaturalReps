// Friends: usernames, friend requests and a shared workout feed.
//
//   usernames/{name}               { uid }                       – unique handle → uid
//   profiles/{uid}                 { username, display_name, share, created_at, photo? (small JPEG data URL) }
//   friendships/{uidA_uidB}        { members:[a,b] (sorted), requester, status: pending|accepted, created_at }
//   users/{uid}/shared/{workoutId} { …workout summary, no notes, kudos: uid[] }  – readable by accepted friends only
//
// Access is enforced by firestore.rules; this file just reads/writes.

import {
  arrayRemove,
  arrayUnion,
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
import { auth, db } from "./firebase";
import { WorkoutEntry } from "./types";

export interface Profile {
  username: string;
  display_name: string;
  share: boolean;
  photo?: string;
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
  kudos?: string[];
}

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

/**
 * Social writes need `email_verified` in the login token. A token issued before
 * the user verified still says false (for up to an hour), so on a permission
 * error refresh the user + token once and retry.
 */
async function withFreshAuth<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (e) {
    if ((e as { code?: string })?.code !== "permission-denied" || !auth.currentUser) throw e;
    await auth.currentUser.reload().catch(() => {});
    await auth.currentUser.getIdToken(true);
    try {
      return await write();
    } catch (e2) {
      const t = await auth.currentUser.getIdTokenResult().catch(() => null);
      console.error("Social write denied. email_verified in token:", t?.claims.email_verified, e2);
      throw Object.assign(new Error("denied"), {
        code: t?.claims.email_verified ? "rules/denied" : "auth/unverified",
      });
    }
  }
}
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
  await withFreshAuth(() => {
    const batch = writeBatch(db); // fresh batch per attempt (a batch can only be committed once)
    batch.set(doc(db, "usernames", name), { uid });
    batch.set(doc(db, "profiles", uid), {
      username: name,
      display_name: displayName.trim().slice(0, 40),
      share,
      created_at: serverTimestamp(),
    });
    return batch.commit();
  });
}

export async function setSharing(uid: string, share: boolean) {
  await withFreshAuth(() => updateDoc(doc(db, "profiles", uid), { share }));
}

/** Update display name and/or photo ("" photo removes it). */
export async function updateProfile(uid: string, patch: { display_name?: string; photo?: string | null }) {
  const data: Record<string, unknown> = {};
  if (patch.display_name != null) data.display_name = patch.display_name.trim().slice(0, 40);
  if (patch.photo !== undefined) data.photo = patch.photo ?? "";
  await withFreshAuth(() => updateDoc(doc(db, "profiles", uid), data));
}

/** Move to a new username atomically (old one is released). */
export async function changeUsername(uid: string, oldName: string, newName: string) {
  const name = newName.trim().toLowerCase();
  if (!USERNAME_RE.test(name)) throw Object.assign(new Error("bad username"), { code: "username/invalid" });
  if (name === oldName) return;
  const taken = await getDoc(doc(db, "usernames", name));
  if (taken.exists()) throw Object.assign(new Error("taken"), { code: "username/taken" });
  await withFreshAuth(() => {
    const batch = writeBatch(db);
    batch.set(doc(db, "usernames", name), { uid });
    batch.delete(doc(db, "usernames", oldName));
    batch.update(doc(db, "profiles", uid), { username: name });
    return batch.commit();
  });
}

/** Give / take back kudos on a friend's workout. */
export async function setKudos(owner: string, workoutId: string, me: string, on: boolean) {
  await withFreshAuth(() => updateDoc(doc(db, "users", owner, "shared", workoutId), { kudos: on ? arrayUnion(me) : arrayRemove(me) }));
}

/** Shrink an image file to a square JPEG data URL small enough to store on the profile. */
export async function imageToAvatar(file: File, size = 256): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas.getContext("2d")!.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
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
  await withFreshAuth(() => setDoc(doc(db, "friendships", id), { members, requester: me, status: "pending", created_at: serverTimestamp() }));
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
  await withFreshAuth(() => setDoc(doc(db, "users", uid, "shared", w.id), shared, { merge: true })); // merge keeps kudos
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
