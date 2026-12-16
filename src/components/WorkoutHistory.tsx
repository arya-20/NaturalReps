"use client";

import { useMemo, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { useSettings } from "@/lib/settings";
import { displayWeight } from "@/lib/units";
import {
  prSessionIds,
  sessionSetCount,
  sessionTitle,
  sessionVolumeKg,
  weekSummary,
} from "@/lib/stats";
import WorkoutView from "@/components/WorkoutView";
import { TrashIcon } from "@/components/icons";
import EditWorkoutSheet from "@/components/EditWorkoutSheet";
import { useNutrition } from "@/lib/nutrition";

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

/** The user's own saved workouts (expand to view, edit or delete). */
export default function WorkoutHistory({
  history,
  onChanged,
  storage,
}: {
  history: WorkoutEntry[];
  onChanged: () => void;
  storage: { remove: (id: string) => Promise<void>; save: (w: WorkoutEntry) => Promise<void> };
}) {
  const { unit } = useSettings();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<WorkoutEntry | null>(null);
  const prIds = useMemo(() => prSessionIds(history), [history]);
  const conv = (kg: number) => displayWeight(kg, unit) ?? 0;

  async function handleDelete(id: string) {
    if (!confirm("Delete this session?")) return;
    await storage.remove(id);
    setOpenId(null);
    onChanged();
  }

  return (
    <div>
      {/* recent sessions */}
      <p className="mb-3 text-[13px] text-muted">{history.length} workouts</p>

      {history.length === 0 ? (
        <div className="card border-dashed p-8 text-center text-sm text-muted">
          No workouts yet. Tap <span className="font-semibold text-accent">+</span> to start one.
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

/** This week: training-day strip, weekly volume vs last week, and today's protein + water. */
export function WeekCard({ history, onOpenNutrition }: { history: WorkoutEntry[]; onOpenNutrition?: () => void }) {
  const { unit } = useSettings();
  const [now] = useState(() => new Date());
  const week = useMemo(() => weekSummary(history, now), [history, now]);
  const maxDay = Math.max(1, ...week.days.map((d) => d.volumeKg));
  const conv = (kg: number) => displayWeight(kg, unit) ?? 0;
  return (
    <div>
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
      <section className="card p-5">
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
                d.volumeKg > 0 ? (d.isToday ? "bg-accent" : "bg-accent/45") : "border border-line bg-surface-2"
              }`}
            />
          ))}
        </div>
      </section>

      <TodayFuel onOpen={onOpenNutrition} />
    </div>
  );
}

const WATER = "#5ac8fa";

/** Compact today's protein + water vs goal (tap → Nutrition tab). */
function TodayFuel({ onOpen }: { onOpen?: () => void }) {
  const [today] = useState(() => new Date());
  const { totals, meta } = useNutrition(today);
  const g = meta.goals;
  const items = [
    { label: "Protein today", v: Math.round(totals.protein_g), goal: g.protein_g, unit: "g", color: "var(--accent)" },
    {
      label: "Water today",
      v: Number((totals.water_ml / 1000).toFixed(2)),
      goal: g.water_ml / 1000,
      unit: "L",
      color: WATER,
    },
  ];
  return (
    <button onClick={onOpen} className="mt-2.5 grid w-full grid-cols-2 gap-2.5 text-left" aria-label="Open nutrition">
      {items.map((it) => (
        <div key={it.label} className="card p-4">
          <p className="eyebrow">{it.label}</p>
          <p className="display mt-1.5 text-[26px] leading-none">
            {it.v}
            <span className="ml-1 text-[13px] font-normal tracking-normal text-muted">
              / {it.goal} {it.unit}
            </span>
          </p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full" style={{ width: `${it.goal ? Math.min(100, (it.v / it.goal) * 100) : 0}%`, background: it.color }} />
          </div>
        </div>
      ))}
    </button>
  );
}
