"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./auth";
import { Friendship, Profile, SharedWorkout, getProfile, loadFeed, otherMember, watchFriendships, watchProfile } from "./social";

export interface Social {
  /** undefined = loading, null = no username yet */
  profile: Profile | null | undefined;
  friendships: Friendship[];
  friends: string[]; // accepted friend uids
  incoming: Friendship[];
  outgoing: Friendship[];
  /** profiles of everyone we have a friendship with */
  people: Record<string, Profile>;
  feed: SharedWorkout[] | null;
  refreshFeed: () => void;
}

/** Exported so previews/tests can provide a fake value. */
export const SocialContext = createContext<Social | null>(null);
const Ctx = SocialContext;

export function SocialProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid ?? "";
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [people, setPeople] = useState<Record<string, Profile>>({});
  const [feed, setFeed] = useState<SharedWorkout[] | null>(null);

  useEffect(() => (uid ? watchProfile(uid, setProfile) : undefined), [uid]);
  useEffect(() => (uid && profile ? watchFriendships(uid, setFriendships) : undefined), [uid, profile]);

  const friends = useMemo(
    () => friendships.filter((f) => f.status === "accepted").map((f) => otherMember(f, uid)),
    [friendships, uid]
  );
  const friendKey = friends.join(",");

  useEffect(() => {
    const missing = friendships.map((f) => otherMember(f, uid)).filter((o) => !people[o]);
    if (!missing.length) return;
    Promise.all(missing.map((o) => getProfile(o).then((p) => [o, p] as const).catch(() => [o, null] as const))).then((rows) =>
      setPeople((n) => ({ ...n, ...Object.fromEntries(rows.filter(([, p]) => p) as [string, Profile][]) }))
    );
  }, [friendships, uid, people]);

  const refreshFeed = useCallback(() => {
    loadFeed(friendKey ? friendKey.split(",") : []).then(setFeed);
  }, [friendKey]);
  useEffect(() => {
    if (profile) refreshFeed();
    else if (profile === null) queueMicrotask(() => setFeed([]));
  }, [profile, refreshFeed]);

  const value = useMemo<Social>(
    () => ({
      profile,
      friendships,
      friends,
      incoming: friendships.filter((f) => f.status === "pending" && f.requester !== uid),
      outgoing: friendships.filter((f) => f.status === "pending" && f.requester === uid),
      people,
      feed,
      refreshFeed,
    }),
    [profile, friendships, friends, uid, people, feed, refreshFeed]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSocial(): Social {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSocial must be used within SocialProvider");
  return c;
}
