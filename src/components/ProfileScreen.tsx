"use client";

import { useMemo, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { useSettings } from "@/lib/settings";
import { displayWeight } from "@/lib/units";
import { personalBests } from "@/lib/stats";
import ProgressCharts, { Segmented } from "@/components/ProgressCharts";
import { CloseIcon, SettingsIcon } from "@/components/icons";

export default function ProfileScreen({
  history,
  email,
  onSignOut,
}: {
  history: WorkoutEntry[];
  email?: string | null;
  onSignOut: () => void;
}) {
  const { unit } = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const totalSets = history.reduce(
    (acc, w) => acc + w.exercises.reduce((a, e) => a + e.sets.length, 0),
    0
  );
  const uniqueExercises = new Set(history.flatMap((w) => w.exercises.map((e) => e.exercise))).size;
  const bests = useMemo(() => personalBests(history).slice(0, 6), [history]);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="display text-[34px]">Progress</h1>
        <button
          onClick={() => setSettingsOpen(true)}
          aria-label="Settings"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface"
        >
          <SettingsIcon className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div className="mb-3.5 grid grid-cols-3 gap-2">
        <Stat label="Sessions" value={history.length} />
        <Stat label="Sets" value={totalSets} />
        <Stat label="Lifts" value={uniqueExercises} />
      </div>

      <ProgressCharts entries={history} />

      {bests.length > 0 && (
        <>
          <div className="mb-3 mt-7 flex items-baseline justify-between">
            <h2 className="text-[17px] font-semibold">Personal bests</h2>
            <span className="text-[13px] text-muted">{unit}</span>
          </div>
          <ul className="card">
            {bests.map((b, i) => (
              <li
                key={b.exercise}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}
              >
                <span className="truncate text-[15px] font-medium">{b.exercise}</span>
                <span className="flex-none font-mono text-[15px]">
                  {displayWeight(b.weightKg, unit)} × {b.reps}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {settingsOpen && (
        <SettingsSheet email={email} onSignOut={onSignOut} onClose={() => setSettingsOpen(false)} />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-3.5">
      <b className="display mb-1.5 block text-[30px] leading-none">{value}</b>
      <span className="eyebrow">{label}</span>
    </div>
  );
}

function SettingsSheet({
  email,
  onSignOut,
  onClose,
}: {
  email?: string | null;
  onSignOut: () => void;
  onClose: () => void;
}) {
  const { unit, setUnit } = useSettings();
  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px]" role="dialog" aria-modal="true" aria-label="Settings">
      <button aria-label="Close settings" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div
        className="absolute inset-x-0 bottom-0 rounded-t-[28px] border-t border-line bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3"
        style={{ animation: "sheet-in 220ms cubic-bezier(.2,.8,.2,1)" }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Settings</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-surface-2">
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="card divide-y divide-line bg-surface-2">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="text-[15px]">Units</span>
            <Segmented options={["kg", "lb"] as const} value={unit} onChange={setUnit} />
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3.5">
            <span className="text-[15px]">Account</span>
            <span className="truncate text-sm text-muted">{email ?? "Signed in"}</span>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="mt-4 h-12 w-full rounded-2xl border border-line text-[15px] font-semibold text-fail"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
