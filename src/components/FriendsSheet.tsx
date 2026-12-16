"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useSocial } from "@/lib/useSocial";
import { USERNAME_RE, acceptRequest, createProfile, findUser, otherMember, removeFriendship, sendRequest } from "@/lib/social";
import Avatar from "@/components/Avatar";
import { CloseIcon, PlusIcon } from "@/components/icons";

export const socialError = (e: unknown) => {
  const code = (e as { code?: string })?.code ?? "";
  if (code === "username/taken") return "That username is taken.";
  if (code === "username/invalid") return "3–20 characters: lowercase letters, numbers or _.";
  if (code === "friend/self") return "That's you.";
  if (code === "friend/exists") return "You're already friends, or a request is pending.";
  if (code === "auth/unverified") return "Verify your email first — use the banner on your Profile.";
  if (code === "rules/denied" || code === "permission-denied")
    return "The server refused this change. The app's Firebase rules may need updating — try again later.";
  if (code === "unavailable") return "You're offline. Friends needs a connection.";
  return "Something went wrong. Try again.";
};

export function BottomSheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: React.ReactNode; tall?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px]" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div
        className={`absolute inset-x-0 bottom-0 overflow-y-auto rounded-t-[28px] border-t border-line bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3 ${tall ? "h-[88dvh]" : "max-h-[88dvh]"}`}
        style={{ animation: "sheet-in 220ms cubic-bezier(.2,.8,.2,1)" }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-surface-2">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Pick a username (needed before using Friends). */
export function ClaimUsername({ onDone }: { onDone?: () => void }) {
  const { user, needsVerification } = useAuth();
  const clean = (user?.email?.split("@")[0] ?? "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
  const [username, setUsername] = useState(clean.length >= 3 ? clean : "");
  const [name, setName] = useState(user?.displayName ?? "");
  const [share, setShare] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (needsVerification)
    return <p className="text-sm text-muted">Verify your email (in Profile) to choose a username and add friends.</p>;

  async function save() {
    setBusy(true);
    setError("");
    try {
      await createProfile(user!.uid, username, name || username, share);
      onDone?.();
    } catch (e) {
      setError(socialError(e));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <p className="text-[15px] text-muted">Pick a username so friends can find you. They&apos;ll see your workouts — nothing else.</p>
      <div className="flex items-center rounded-2xl border border-line bg-surface-2 px-4 focus-within:border-accent">
        <span className="text-muted">@</span>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20))}
          autoCapitalize="none"
          autoCorrect="off"
          aria-label="Username"
          placeholder="username"
          className="h-12 w-full bg-transparent pl-1 text-[15px] outline-none placeholder:text-muted"
        />
      </div>
      <input
        value={name}
        onChange={(e) => setName(e.target.value.slice(0, 40))}
        placeholder="Display name"
        aria-label="Display name"
        className="h-12 w-full rounded-2xl border border-line bg-surface-2 px-4 text-[15px] outline-none placeholder:text-muted focus:border-accent"
      />
      <label className="flex items-center justify-between gap-4 py-1 text-[15px]">
        Share my workouts with friends
        <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
      </label>
      {error && <p className="text-sm text-fail">{error}</p>}
      <button
        onClick={save}
        disabled={busy || !USERNAME_RE.test(username)}
        className="h-12 w-full rounded-2xl bg-accent text-[15px] font-semibold text-on-accent disabled:opacity-40"
      >
        {busy ? "Saving…" : "Continue"}
      </button>
    </div>
  );
}

export async function shareInvite(username: string): Promise<string | null> {
  const url = `${location.origin}/?add=${username}`;
  try {
    if (navigator.share) await navigator.share({ title: "NaturalReps", text: `Add me on NaturalReps: @${username}`, url });
    else {
      await navigator.clipboard.writeText(url);
      return "Invite link copied.";
    }
  } catch {
    // dismissed
  }
  return null;
}

/** Add friends, invite link, requests and the friend list. */
export default function FriendsSheet({ onClose, initialAdd }: { onClose: () => void; initialAdd?: string | null }) {
  const { user } = useAuth();
  const uid = user!.uid;
  const { profile, friendships, incoming, people } = useSocial();
  const [name, setName] = useState(initialAdd ?? "");
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function send() {
    setBusy(true);
    setMsg(null);
    try {
      const found = await findUser(name);
      if (!found) setMsg({ t: "No one with that username.", ok: false });
      else {
        await sendRequest(uid, found.uid);
        setMsg({ t: `Request sent to @${found.profile.username}.`, ok: true });
        setName("");
      }
    } catch (e) {
      setMsg({ t: socialError(e), ok: false });
    } finally {
      setBusy(false);
    }
  }

  const others = friendships.filter((f) => !(f.status === "pending" && f.requester !== uid));

  return (
    <BottomSheet title="Friends" onClose={onClose} tall>
      {profile === null ? (
        <ClaimUsername />
      ) : (
        <>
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
              className="h-12 min-w-0 flex-1 rounded-2xl border border-line bg-surface-2 px-4 text-[15px] outline-none placeholder:text-muted focus:border-accent"
            />
            <button disabled={busy || !name.trim()} aria-label="Send request" className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-accent text-on-accent disabled:opacity-40">
              <PlusIcon className="h-5 w-5" strokeWidth={2.4} />
            </button>
          </form>
          <div className="mt-2 flex items-center justify-between gap-3">
            {msg ? <p className={`text-sm ${msg.ok ? "text-muted" : "text-fail"}`} role="status">{msg.t}</p> : <span />}
            {profile && (
              <button onClick={async () => { const m = await shareInvite(profile.username); if (m) setMsg({ t: m, ok: true }); }} className="flex-none text-[13px] font-semibold text-accent">
                Share invite link
              </button>
            )}
          </div>

          {incoming.length > 0 && (
            <>
              <h3 className="eyebrow mb-2 mt-6">Requests</h3>
              <ul className="divide-y divide-line rounded-2xl bg-surface-2">
                {incoming.map((f) => {
                  const p = people[otherMember(f, uid)];
                  return (
                    <li key={f.id} className="flex items-center gap-3 px-3.5 py-3">
                      <Avatar name={p?.display_name || p?.username} photo={p?.photo} />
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
            </>
          )}

          <h3 className="eyebrow mb-2 mt-6">Your friends ({friendships.filter((f) => f.status === "accepted").length})</h3>
          {others.length === 0 ? (
            <p className="text-sm text-muted">No friends yet — send your invite link to your gym mates.</p>
          ) : (
            <ul className="divide-y divide-line rounded-2xl bg-surface-2">
              {others.map((f) => {
                const p = people[otherMember(f, uid)];
                return (
                  <li key={f.id} className="flex items-center gap-3 px-3.5 py-3">
                    <Avatar name={p?.display_name || p?.username} photo={p?.photo} />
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
        </>
      )}
    </BottomSheet>
  );
}
