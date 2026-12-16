"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/settings";
import { useSocial } from "@/lib/useSocial";
import { displayWeight } from "@/lib/units";
import { epley1RM } from "@/lib/units";
import { sessionSetCount, sessionTitle, sessionVolumeKg } from "@/lib/stats";
import { SharedWorkout, setKudos } from "@/lib/social";
import Avatar from "@/components/Avatar";
import WorkoutView from "@/components/WorkoutView";
import FriendsSheet, { ClaimUsername, shareInvite } from "@/components/FriendsSheet";
import { UsersIcon } from "@/components/icons";
import { WeekCard } from "@/components/WorkoutHistory";
import { WorkoutEntry } from "@/lib/types";

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
}

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.round(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Instagram-style home: friends who trained, then their workouts. */
export default function HomeFeed({
  firstName,
  initialAdd,
  history,
  onOpenNutrition,
}: {
  firstName?: string;
  initialAdd?: string | null;
  history: WorkoutEntry[];
  onOpenNutrition: () => void;
}) {
  const { user } = useAuth();
  const { profile, feed, friends, incoming, people, refreshFeed } = useSocial();
  const [sheet, setSheet] = useState(!!initialAdd);
  const [only, setOnly] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  // friends who trained this week, most recent first ("stories" row)
  const active = useMemo(() => {
    const seen = new Map<string, string>();
    for (const w of feed ?? []) if (!seen.has(w.owner) && now - new Date(w.created_at).getTime() < 7 * 86400000) seen.set(w.owner, w.created_at);
    return [...seen.entries()];
  }, [feed, now]);

  const posts = (feed ?? []).filter((w) => !only || w.owner === only);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="eyebrow">{new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" })}</p>
          <h1 className="display mt-1 text-[30px] leading-tight">
            {greeting(new Date(now))}
            {firstName ? `, ${firstName}` : ""}
          </h1>
        </div>
        <button
          onClick={() => setSheet(true)}
          aria-label={`Friends${incoming.length ? `, ${incoming.length} requests` : ""}`}
          className="relative grid h-11 w-11 place-items-center rounded-full border border-line bg-surface"
        >
          <UsersIcon className="h-5 w-5" />
          {incoming.length > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-on-accent">
              {incoming.length}
            </span>
          )}
        </button>
      </div>

      {/* your week first: training days, volume, today's protein + water */}
      <WeekCard history={history} onOpenNutrition={onOpenNutrition} />

      <h2 className="mb-3 mt-8 text-[17px] font-semibold">Friends</h2>

      {profile === null ? (
        <section className="card p-5">
          <h2 className="mb-3 text-[17px] font-semibold">See your friends&apos; workouts</h2>
          <ClaimUsername />
        </section>
      ) : (
        <>
          {active.length > 0 && (
            <div className="-mx-5 mb-5 flex gap-4 overflow-x-auto px-5 pb-1" aria-label="Friends active this week">
              {active.map(([uid, at]) => {
                const p = people[uid];
                const today = now - new Date(at).getTime() < 86400000;
                return (
                  <button
                    key={uid}
                    onClick={() => setOnly((o) => (o === uid ? null : uid))}
                    aria-pressed={only === uid}
                    className={`flex w-16 flex-none flex-col items-center gap-1.5 ${only && only !== uid ? "opacity-40" : ""}`}
                  >
                    <Avatar name={p?.display_name || p?.username} photo={p?.photo} size={56} ring={today} />
                    <span className="w-full truncate text-center text-[11px] text-muted">{p?.username ?? "…"}</span>
                  </button>
                );
              })}
            </div>
          )}

          {feed === null ? (
            <div className="space-y-2.5">
              {[0, 1].map((i) => (
                <div key={i} className="card h-36 animate-pulse" />
              ))}
            </div>
          ) : friends.length === 0 ? (
            <section className="card p-6 text-center">
              <UsersIcon className="mx-auto mb-3 h-8 w-8 text-muted" />
              <h2 className="text-[17px] font-semibold">Train together</h2>
              <p className="mx-auto mt-1 max-w-[260px] text-sm text-muted">Add your gym mates to see their sessions here.</p>
              <div className="mt-4 flex justify-center gap-2">
                <button onClick={() => setSheet(true)} className="h-11 rounded-full bg-accent px-5 text-sm font-semibold text-on-accent">
                  Add friends
                </button>
                {profile && (
                  <button onClick={() => shareInvite(profile.username)} className="h-11 rounded-full border border-line px-5 text-sm font-semibold">
                    Invite
                  </button>
                )}
              </div>
            </section>
          ) : posts.length === 0 ? (
            <p className="card border-dashed p-6 text-center text-sm text-muted">No workouts from your friends yet.</p>
          ) : (
            <ul className="space-y-3">
              {posts.map((w) => (
                <Post key={`${w.owner}-${w.id}`} w={w} me={user?.uid ?? ""} name={people[w.owner]?.display_name} photo={people[w.owner]?.photo} />
              ))}
              <li>
                <button onClick={refreshFeed} className="w-full py-3 text-center text-[13px] text-muted">
                  Refresh
                </button>
              </li>
            </ul>
          )}
        </>
      )}

      {sheet && <FriendsSheet onClose={() => setSheet(false)} initialAdd={initialAdd} />}
    </div>
  );
}

function Post({ w, me, name, photo }: { w: SharedWorkout; me: string; name?: string; photo?: string }) {
  const { unit } = useSettings();
  const [open, setOpen] = useState(false);
  const [kudos, setK] = useState<string[]>(w.kudos ?? []);
  const entry = { ...w, raw_text: "" };
  const mine = kudos.includes(me);

  // headline lifts: top 3 exercises by best estimated 1RM
  const top = w.exercises
    .map((e) => {
      const best = e.sets
        .filter((s) => !s.warmup && s.weight_kg != null && s.reps != null)
        .sort((a, b) => epley1RM(b.weight_kg!, b.reps!) - epley1RM(a.weight_kg!, a.reps!))[0];
      return { name: e.exercise, best, sets: e.sets.length };
    })
    .slice(0, 3);

  async function toggle() {
    const on = !mine;
    setK((k) => (on ? [...k, me] : k.filter((x) => x !== me)));
    try {
      await setKudos(w.owner, w.id, me, on);
    } catch {
      setK((k) => (on ? k.filter((x) => x !== me) : [...k, me]));
    }
  }

  return (
    <li className="card overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 pt-4">
        <Avatar name={name || w.username} photo={photo} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-semibold">{name || w.username}</p>
          <p className="text-[12px] text-muted">
            @{w.username} · {timeAgo(w.created_at)}
          </p>
        </div>
      </div>

      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="block w-full px-4 pb-3 pt-3 text-left">
        <h3 className="display text-[22px] leading-tight">{w.title || sessionTitle(entry)}</h3>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["Volume", `${Math.round(displayWeight(sessionVolumeKg(entry), unit) ?? 0).toLocaleString("en-GB")}`, unit],
            ["Sets", String(sessionSetCount(entry)), ""],
            ["Time", w.duration_s ? String(Math.max(1, Math.round(w.duration_s / 60))) : "—", w.duration_s ? "min" : ""],
          ].map(([l, v, u]) => (
            <div key={l} className="rounded-xl bg-surface-2 px-3 py-2">
              <p className="text-[10.5px] uppercase tracking-wider text-muted">{l}</p>
              <p className="font-mono text-[15px] font-semibold">
                {v}
                <span className="ml-0.5 text-[11px] font-normal text-muted">{u}</span>
              </p>
            </div>
          ))}
        </div>
        {!open && (
          <ul className="mt-3 space-y-1">
            {top.map((t) => (
              <li key={t.name} className="flex justify-between text-[13.5px]">
                <span className="truncate text-muted">{t.name}</span>
                <span className="flex-none font-mono">
                  {t.best ? `${displayWeight(t.best.weight_kg, unit)}×${t.best.reps}` : `${t.sets} sets`}
                </span>
              </li>
            ))}
            {w.exercises.length > 3 && <li className="text-[12px] text-muted">+{w.exercises.length - 3} more</li>}
          </ul>
        )}
      </button>
      {open && (
        <div className="border-t border-line px-4 py-4">
          <WorkoutView workout={w} />
        </div>
      )}

      <div className="flex items-center gap-3 border-t border-line px-4 py-2.5">
        <button onClick={toggle} aria-pressed={mine} className={`flex items-center gap-1.5 text-sm font-semibold ${mine ? "text-accent" : "text-muted"}`}>
          <span aria-hidden className={`text-lg ${mine ? "" : "grayscale"}`}>💪</span>
          {mine ? "Kudos given" : "Give kudos"}
        </button>
        {kudos.length > 0 && <span className="ml-auto text-[12px] text-muted">{kudos.length} kudos</span>}
      </div>
    </li>
  );
}
