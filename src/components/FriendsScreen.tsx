"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { displayWeight } from "@/lib/units";
import { sessionSetCount, sessionTitle, sessionVolumeKg } from "@/lib/stats";
import {
  Friendship,
  Profile,
  SharedWorkout,
  USERNAME_RE,
  acceptRequest,
  createProfile,
  findUser,
  getProfile,
  loadFeed,
  otherMember,
  removeFriendship,
  sendRequest,
  setSharing,
  watchFriendships,
  watchProfile,
} from "@/lib/social";
import WorkoutView from "@/components/WorkoutView";
import { PlusIcon } from "@/components/icons";

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.round(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

const errText = (e: unknown) => {
  const code = (e as { code?: string })?.code ?? "";
  if (code === "username/taken") return "That username is taken.";
  if (code === "username/invalid") return "3–20 characters: lowercase letters, numbers or _.";
  if (code === "friend/self") return "That's you.";
  if (code === "friend/exists") return "You're already friends, or a request is pending.";
  if (code === "permission-denied") return "Not allowed — verify your email, or publish the latest firestore.rules.";
  if (code === "unavailable") return "You're offline. Friends needs a connection.";
  return "Something went wrong. Try again.";
};

export default function FriendsScreen({ initialAdd }: { initialAdd?: string | null }) {
  const { user } = useAuth();
  const uid = user!.uid;
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [names, setNames] = useState<Record<string, Profile>>({});
  const [feed, setFeed] = useState<SharedWorkout[] | null>(null);

  useEffect(() => watchProfile(uid, setProfile), [uid]);
  useEffect(() => (profile ? watchFriendships(uid, setFriendships) : undefined), [uid, profile]);

  const accepted = useMemo(() => friendships.filter((f) => f.status === "accepted"), [friendships]);
  const friendUids = useMemo(() => accepted.map((f) => otherMember(f, uid)), [accepted, uid]);
  const friendKey = friendUids.join(",");

  // profiles for everyone we have a friendship with
  useEffect(() => {
    const missing = friendships.map((f) => otherMember(f, uid)).filter((o) => !names[o]);
    if (!missing.length) return;
    Promise.all(missing.map((o) => getProfile(o).then((p) => [o, p] as const))).then((rows) =>
      setNames((n) => ({ ...n, ...Object.fromEntries(rows.filter(([, p]) => p) as [string, Profile][]) }))
    );
  }, [friendships, uid, names]);

  const refreshFeed = useCallback(() => {
    loadFeed(friendKey ? friendKey.split(",") : []).then(setFeed);
  }, [friendKey]);
  useEffect(() => {
    if (profile) refreshFeed();
  }, [profile, refreshFeed]);

  if (profile === undefined) return <p className="py-10 text-center text-sm text-muted">Loading…</p>;
  if (profile === null) return <Setup uid={uid} suggested={user?.email?.split("@")[0] ?? ""} displayName={user?.displayName ?? ""} />;

  const incoming = friendships.filter((f) => f.status === "pending" && f.requester !== uid);
  const outgoing = friendships.filter((f) => f.status === "pending" && f.requester === uid);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="display text-[34px] leading-tight">Friends</h1>
          <p className="text-[13px] text-muted">@{profile.username}</p>
        </div>
      </div>

      <AddFriend me={uid} myUsername={profile.username} initial={initialAdd ?? ""} />

      {incoming.length > 0 && (
        <section className="mb-5">
          <h2 className="eyebrow mb-2">Requests</h2>
          <ul className="card divide-y divide-line">
            {incoming.map((f) => {
              const p = names[otherMember(f, uid)];
              return (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={p?.display_name || p?.username} />
                  <span className="min-w-0 flex-1 truncate text-[15px]">
                    {p?.display_name || "Someone"} <span className="text-muted">@{p?.username ?? "…"}</span>
                  </span>
                  <button onClick={() => acceptRequest(f)} className="h-9 rounded-full bg-accent px-3.5 text-sm font-semibold text-on-accent">
                    Accept
                  </button>
                  <button onClick={() => removeFriendship(f)} className="h-9 px-1 text-sm text-muted">
                    Decline
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* feed */}
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">Feed</h2>
        <button onClick={refreshFeed} className="text-[13px] text-muted">
          Refresh
        </button>
      </div>
      {feed === null ? (
        <p className="card p-6 text-center text-sm text-muted">Loading…</p>
      ) : !accepted.length ? (
        <p className="card border-dashed p-6 text-center text-sm text-muted">Add a friend to see their workouts here.</p>
      ) : !feed.length ? (
        <p className="card border-dashed p-6 text-center text-sm text-muted">No shared workouts from your friends yet.</p>
      ) : (
        <ul className="space-y-2.5">
          {feed.map((w) => (
            <FeedCard key={`${w.owner}-${w.id}`} w={w} name={names[w.owner]?.display_name} />
          ))}
        </ul>
      )}

      {/* friends list + sharing */}
      <section className="mt-7">
        <h2 className="eyebrow mb-2">Your friends ({accepted.length})</h2>
        {accepted.length + outgoing.length === 0 ? (
          <p className="text-sm text-muted">None yet.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {[...accepted, ...outgoing].map((f) => {
              const p = names[otherMember(f, uid)];
              return (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={p?.display_name || p?.username} />
                  <span className="min-w-0 flex-1 truncate text-[15px]">
                    {p?.display_name || p?.username || "…"} <span className="text-muted">@{p?.username ?? "…"}</span>
                  </span>
                  {f.status === "pending" && <span className="chip">Pending</span>}
                  <button
                    onClick={() => confirm(f.status === "pending" ? "Cancel request?" : `Remove ${p?.username ?? "friend"}?`) && removeFriendship(f)}
                    className="text-sm text-muted hover:text-fail"
                  >
                    {f.status === "pending" ? "Cancel" : "Remove"}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <label className="card mt-3 flex items-center justify-between gap-4 p-4">
          <span>
            <span className="block text-[15px]">Share my workouts with friends</span>
            <span className="text-xs text-muted">New workouts only. Notes always stay private.</span>
          </span>
          <input
            type="checkbox"
            checked={profile.share}
            onChange={(e) => setSharing(uid, e.target.checked)}
            className="h-5 w-5 flex-none accent-[var(--accent)]"
          />
        </label>
      </section>
    </div>
  );
}

function Avatar({ name }: { name?: string }) {
  return (
    <span className="grid h-9 w-9 flex-none place-items-center rounded-full border border-line bg-surface-2 text-xs font-semibold uppercase">
      {(name ?? "?").slice(0, 2)}
    </span>
  );
}

function FeedCard({ w, name }: { w: SharedWorkout; name?: string }) {
  const { unit } = useSettings();
  const [open, setOpen] = useState(false);
  const entry = { ...w, raw_text: "" };
  const vol = Math.round(displayWeight(sessionVolumeKg(entry), unit) ?? 0).toLocaleString("en-GB");
  return (
    <li className="card overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="w-full p-4 text-left">
        <div className="mb-2 flex items-center gap-2.5">
          <Avatar name={name || w.username} />
          <span className="min-w-0 flex-1 truncate text-[14px]">
            <b className="font-semibold">{name || w.username}</b> <span className="text-muted">@{w.username}</span>
          </span>
          <span className="text-xs text-muted">{timeAgo(w.created_at)}</span>
        </div>
        <h3 className="text-[16px] font-semibold">{w.title || sessionTitle(entry)}</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">
          {w.exercises.length} exercises · {sessionSetCount(entry)} sets · {vol} {unit}
          {w.duration_s ? ` · ${Math.max(1, Math.round(w.duration_s / 60))} min` : ""}
        </p>
      </button>
      {open && (
        <div className="border-t border-line p-4">
          <WorkoutView workout={w} />
        </div>
      )}
    </li>
  );
}

function AddFriend({ me, myUsername, initial }: { me: string; myUsername: string; initial: string }) {
  const [name, setName] = useState(initial);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    setMsg(null);
    try {
      const found = await findUser(name);
      if (!found) setMsg({ t: "No one with that username.", ok: false });
      else {
        await sendRequest(me, found.uid);
        setMsg({ t: `Request sent to @${found.profile.username}.`, ok: true });
        setName("");
      }
    } catch (e) {
      setMsg({ t: errText(e), ok: false });
    } finally {
      setBusy(false);
    }
  }

  async function invite() {
    const url = `${location.origin}/?add=${myUsername}`;
    const text = `Add me on NaturalReps: @${myUsername}`;
    try {
      if (navigator.share) await navigator.share({ title: "NaturalReps", text, url });
      else {
        await navigator.clipboard.writeText(url);
        setMsg({ t: "Invite link copied.", ok: true });
      }
    } catch {
      // share sheet dismissed
    }
  }

  return (
    <section className="mb-6">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) send();
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value.toLowerCase())}
          placeholder="Add by @username"
          aria-label="Friend's username"
          autoCapitalize="none"
          autoCorrect="off"
          className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-surface px-4 text-[15px] outline-none placeholder:text-muted focus:border-accent"
        />
        <button disabled={busy || !name.trim()} className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-accent text-on-accent disabled:opacity-40" aria-label="Send request">
          <PlusIcon className="h-5 w-5" strokeWidth={2.4} />
        </button>
      </form>
      <div className="mt-2 flex items-center justify-between">
        {msg ? <p className={`text-sm ${msg.ok ? "text-muted" : "text-fail"}`} role="status">{msg.t}</p> : <span />}
        <button onClick={invite} className="flex-none text-[13px] font-semibold text-accent">
          Share invite link
        </button>
      </div>
    </section>
  );
}

function Setup({ uid, suggested, displayName }: { uid: string; suggested: string; displayName: string }) {
  const clean = suggested.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
  const [username, setUsername] = useState(clean.length >= 3 ? clean : "");
  const [name, setName] = useState(displayName);
  const [share, setShare] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError("");
    try {
      await createProfile(uid, username, name || username, share);
    } catch (e) {
      setError(errText(e));
      setBusy(false);
    }
  }

  return (
    <div className="pt-4">
      <h1 className="display text-[34px] leading-tight">Friends</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        Pick a username so friends can add you. You&apos;ll see each other&apos;s workouts — nothing else.
      </p>
      <div className="mt-6 space-y-2.5">
        <label className="block">
          <span className="eyebrow">Username</span>
          <div className="mt-1.5 flex items-center rounded-2xl border border-line bg-surface px-4 focus-within:border-accent">
            <span className="text-muted">@</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20))}
              autoCapitalize="none"
              autoCorrect="off"
              aria-label="Username"
              className="h-12 w-full bg-transparent pl-1 text-[15px] outline-none"
            />
          </div>
        </label>
        <label className="block">
          <span className="eyebrow">Display name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 40))}
            placeholder="e.g. Arya"
            aria-label="Display name"
            className="mt-1.5 h-12 w-full rounded-2xl border border-line bg-surface px-4 text-[15px] outline-none placeholder:text-muted focus:border-accent"
          />
        </label>
        <label className="card flex items-center justify-between gap-4 p-4">
          <span>
            <span className="block text-[15px]">Share my workouts with friends</span>
            <span className="text-xs text-muted">You can change this any time. Notes stay private.</span>
          </span>
          <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="h-5 w-5 flex-none accent-[var(--accent)]" />
        </label>
      </div>
      {error && <p className="mt-3 text-sm text-fail">{error}</p>}
      <button
        onClick={save}
        disabled={busy || !USERNAME_RE.test(username)}
        className="mt-5 h-14 w-full rounded-[18px] bg-accent text-base font-semibold text-on-accent disabled:opacity-40"
      >
        {busy ? "Saving…" : "Continue"}
      </button>
    </div>
  );
}
