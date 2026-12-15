"use client";

import { useMemo, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { useSettings } from "@/lib/settings";
import { displayWeight } from "@/lib/units";
import {
  isoWeek,
  prSessionIds,
  sessionSetCount,
  sessionTitle,
  sessionVolumeKg,
  weekSummary,
} from "@/lib/stats";
import WorkoutView from "@/components/WorkoutView";
import { TrashIcon } from "@/components/icons";
import EditWorkoutSheet from "@/components/EditWorkoutSheet";

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

function greeting(d: Date) {
  const h = d.getHours();
  if (h < 12) return "Morning";
  if (h < 18) return "Afternoon";
  return "Evening";
}

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

export default function HomeScreen({
  history,
  onChanged,
  storage,
  name,
  initials,
}: {
  history: WorkoutEntry[];
  onChanged: () => void;
  storage: { remove: (id: string) => Promise<void>; save: (w: WorkoutEntry) => Promise<void> };
  name?: string;
  initials: string;
}) {
  const { unit } = useSettings();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<WorkoutEntry | null>(null);
  const now = useMemo(() => new Date(), []);
  const week = useMemo(() => weekSummary(history, now), [history, now]);
  const prIds = useMemo(() => prSessionIds(history), [history]);
  const maxDay = Math.max(1, ...week.days.map((d) => d.volumeKg));
  const conv = (kg: number) => displayWeight(kg, unit) ?? 0;

  async function handleDelete(id: string) {
    if (!confirm("Delete this session?")) return;
    await storage.remove(id);
    setOpenId(null);
    onChanged();
  }

  const dateLabel = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  return (
    <div>
      {/* greeting */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="eyebrow">
            {dateLabel} · Week {isoWeek(now)}
          </p>
          <h1 className="display mt-1 text-[34px] leading-tight">
            {greeting(now)}
            {name ? `, ${name}` : ""}
          </h1>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface-2 text-[13px] font-semibold">
          {initials}
        </div>
      </div>

      {/* week strip */}
      <div className="mb-5 grid grid-cols-7 gap-1.5">
        {week.days.map((d, i) => (
          <div
            key={i}
            className={`rounded-2xl pb-3 pt-2.5 text-center text-[11px] text-muted ${
              d.isToday ? "border border-line bg-surface" : ""
            }`}
          >
            {DAY_LETTERS[i]}
            <b className="mt-0.5 block text-base font-semibold text-text">{d.date.getDate()}</b>
            <i className={`mx-auto mt-1.5 block h-1.5 w-1.5 rounded-full ${d.trained ? "bg-accent" : "bg-line"}`} />
          </div>
        ))}
      </div>

      {/* weekly volume */}
      <section className="card mb-7 p-5">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Volume this week</p>
          {week.changePct != null && (
            <span className={`chip ${week.changePct >= 0 ? "chip-accent" : ""}`}>
              {week.changePct >= 0 ? "↑" : "↓"} {Math.abs(week.changePct)}%
            </span>
          )}
        </div>
        <p className="display mt-3 text-[60px] leading-[0.95]">
          {fmt(conv(week.volumeKg))}
          <span className="ml-1.5 text-[22px] font-normal tracking-normal text-muted">{unit}</span>
        </p>
        <p className="mt-1.5 text-[13px] text-muted">
          {week.sessions} {week.sessions === 1 ? "session" : "sessions"}
          {week.weekStreak > 1 && ` · ${week.weekStreak}-week streak`}
        </p>
        <div className="mt-4 flex h-14 items-end gap-2" aria-hidden>
          {week.days.map((d, i) => (
            <div
              key={i}
              style={{ height: `${Math.max(12, (d.volumeKg / maxDay) * 100)}%` }}
              className={`flex-1 rounded-md ${
                d.isToday && d.volumeKg > 0 ? "bg-accent" : "border border-line bg-surface-2"
              }`}
            />
          ))}
        </div>
      </section>

      {/* recent sessions */}
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">Recent sessions</h2>
        <span className="text-[13px] text-muted">{history.length} total</span>
      </div>

      {history.length === 0 ? (
        <div className="card border-dashed p-8 text-center text-sm text-muted">
          No sessions yet. Tap <span className="font-semibold text-accent">+</span> and describe your
          workout.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {history.map((w) => {
            const d = new Date(w.created_at);
            const open = openId === w.id;
            const names = w.exercises.map((e) => e.exercise);
            return (
              <li key={w.id} className="card overflow-hidden">
                <button
                  onClick={() => setOpenId(open ? null : w.id)}
                  aria-expanded={open}
                  className="flex w-full gap-3.5 p-4 text-left"
                >
                  <div className="w-12 flex-none border-r border-line pr-3 text-center">
                    <small className="font-mono text-[10px] tracking-[0.1em] text-muted">
                      {d.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()}
                    </small>
                    <b className="mt-0.5 block text-2xl font-semibold">{d.getDate()}</b>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="mb-1 flex items-center gap-2 text-[15.5px] font-semibold">
                      <span className="truncate">{w.title || sessionTitle(w)}</span>
                      {prIds.has(w.id) && <span className="chip chip-accent px-1.5 py-0.5 text-[10px]">PR</span>}
                    </h3>
                    <p className="mb-2.5 text-[12.5px] text-muted">
                      {w.exercises.length} {w.exercises.length === 1 ? "exercise" : "exercises"} ·{" "}
                      {sessionSetCount(w)} sets · {fmt(conv(sessionVolumeKg(w)))} {unit}
                      {w.duration_s ? ` · ${Math.max(1, Math.round(w.duration_s / 60))} min` : ""}
                    </p>
                    {!open && (
                      <div className="flex flex-wrap gap-1.5">
                        {names.slice(0, 2).map((n) => (
                          <span key={n} className="chip">
                            {n}
                          </span>
                        ))}
                        {names.length > 2 && <span className="chip">+{names.length - 2}</span>}
                      </div>
                    )}
                  </div>
                </button>

                {open && (
                  <div className="border-t border-line px-4 pb-4 pt-4">
                    {w.notes && <p className="mb-4 whitespace-pre-wrap rounded-xl bg-surface-2 px-3 py-2.5 text-sm text-muted">{w.notes}</p>}
                    <WorkoutView workout={w} />
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs text-muted">
                        {d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <div className="flex items-center gap-4">
                        <button onClick={() => setEditing(w)} className="text-xs font-semibold text-accent">
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(w.id)}
                          className="flex items-center gap-1.5 text-xs font-medium text-muted hover:text-fail"
                        >
                          <TrashIcon className="h-3.5 w-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <EditWorkoutSheet
          workout={editing}
          onClose={() => setEditing(null)}
          onSave={async (next) => {
            await storage.save(next);
            onChanged();
          }}
        />
      )}
    </div>
  );
}
