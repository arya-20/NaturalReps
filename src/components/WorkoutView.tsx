"use client";

import { Exercise, ParsedWorkout, WorkoutSet } from "@/lib/types";
import { displayWeight, lbToKg, Unit } from "@/lib/units";
import { useSettings } from "@/lib/settings";
import { muscleFor } from "@/lib/exercises";
import { ChevronDownIcon, CloseIcon, TrashIcon } from "@/components/icons";

/** Read-only list of a saved workout's exercises. */
export default function WorkoutView({ workout }: { workout: ParsedWorkout }) {
  const { unit } = useSettings();
  return (
    <div className="space-y-5">
      {workout.exercises.map((ex, i) => (
        <div key={i}>
          <Header ex={ex} />
          <SetTable ex={ex} unit={unit} />
        </div>
      ))}
    </div>
  );
}

/** Editable exercise card used in a live session. */
export function ExerciseCard({
  ex,
  active,
  onChange,
  onActivate,
  onRename,
  onRemove,
  previous,
}: {
  ex: Exercise;
  /** Summary of this lift from the last workout, e.g. "12 Dec · 80×8, 80×8, 80×6". */
  previous?: string;
  active: boolean;
  onChange: (ex: Exercise) => void;
  onActivate: () => void;
  onRename: () => void;
  onRemove: () => void;
}) {
  const { unit } = useSettings();
  const setPatch = (j: number, patch: Partial<WorkoutSet>) =>
    onChange({ ...ex, sets: ex.sets.map((s, k) => (k === j ? { ...s, ...patch } : s)) });
  const removeSet = (j: number) => onChange({ ...ex, sets: ex.sets.filter((_, k) => k !== j) });
  const addBlank = () =>
    onChange({ ...ex, sets: [...ex.sets, { weight_kg: null, reps: null, warmup: false, to_failure: false }] });
  const repeatLast = () => {
    const last = ex.sets[ex.sets.length - 1];
    if (last) onChange({ ...ex, sets: [...ex.sets, { ...last, warmup: false, to_failure: false }] });
  };

  return (
    <section
      onClick={active ? undefined : onActivate}
      className={`card p-4 transition-colors ${active ? "border-accent/70 shadow-[0_0_0_1px_rgba(200,255,46,0.35)]" : "cursor-pointer"}`}
      aria-current={active ? "true" : undefined}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRename();
          }}
          className="flex min-w-0 items-center gap-1 text-left"
          aria-label={`Change exercise: ${ex.exercise}`}
        >
          <span className="truncate text-[16px] font-semibold">{ex.exercise}</span>
          <ChevronDownIcon className="h-3.5 w-3.5 flex-none text-muted" />
        </button>
        <div className="flex flex-none items-center gap-2">
          {active && <span className="chip chip-accent px-2 py-0.5 text-[10px]">NOW</span>}
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!ex.sets.length || confirm(`Remove ${ex.exercise}?`)) onRemove();
            }}
            aria-label={`Remove ${ex.exercise}`}
            className="grid h-7 w-7 place-items-center rounded-full text-muted hover:text-fail"
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {previous && (
        <p className="-mt-1 mb-2 truncate text-xs text-muted">
          <span className="font-semibold text-text/70">Last time</span> · {previous}
        </p>
      )}
      {ex.sets.length === 0 ? (
        <p className="py-2 text-sm text-muted">No sets yet. Say &ldquo;80 for 8&rdquo; or tap Add set.</p>
      ) : (
        <SetTable ex={ex} unit={unit} edit={{ setPatch, removeSet }} />
      )}

      <div className="mt-2 flex gap-2" onClick={(e) => e.stopPropagation()}>
        <button onClick={addBlank} className="chip">
          + Add set
        </button>
        {ex.sets.length > 0 && (
          <button onClick={repeatLast} className="chip">
            Same again
          </button>
        )}
      </div>
    </section>
  );
}

function Header({ ex }: { ex: Exercise }) {
  const muscle = muscleFor(ex.exercise);
  return (
    <div className="mb-2 min-w-0">
      <h4 className="truncate text-[16px] font-semibold">{ex.exercise}</h4>
      {muscle !== "Other" && <p className="text-xs text-muted">{muscle}</p>}
    </div>
  );
}

function SetTable({
  ex,
  unit,
  edit,
}: {
  ex: Exercise;
  unit: Unit;
  edit?: { setPatch: (j: number, p: Partial<WorkoutSet>) => void; removeSet: (j: number) => void };
}) {
  // Warm-ups are labelled "W"; working sets are numbered 1..n.
  let working = 0;
  const labels = ex.sets.map((s) => (s.warmup ? "W" : String(++working)));

  return (
    <table className="w-full border-collapse text-sm" onClick={(e) => edit && e.stopPropagation()}>
      <thead>
        <tr className="text-left font-mono text-[10.5px] tracking-[0.1em] text-muted">
          <th className="w-10 pb-2 font-medium">SET</th>
          <th className="pb-2 font-medium">{unit.toUpperCase()}</th>
          <th className="pb-2 font-medium">REPS</th>
          <th className="pb-2" />
        </tr>
      </thead>
      <tbody>
        {ex.sets.map((s, j) => (
          <tr key={j} className="border-t border-line">
            <td className="py-2">
              <span className="inline-grid h-6 w-6 place-items-center rounded-lg border border-line bg-surface-2 font-mono text-xs">
                {labels[j]}
              </span>
            </td>
            {edit ? (
              <>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label={`Set ${j + 1} weight (${unit})`}
                    value={displayWeight(s.weight_kg, unit) ?? ""}
                    placeholder="—"
                    onChange={(e) => {
                      const val = e.target.value === "" ? null : Number(e.target.value);
                      edit.setPatch(j, { weight_kg: val == null ? null : unit === "kg" ? val : lbToKg(val) });
                    }}
                    className="w-16 rounded-lg border border-line bg-surface-2 px-2 py-1.5 font-mono outline-none placeholder:text-muted focus:border-accent"
                  />
                </td>
                <td className="py-2 pr-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label={`Set ${j + 1} reps`}
                    value={s.reps ?? ""}
                    placeholder="—"
                    onChange={(e) => edit.setPatch(j, { reps: e.target.value === "" ? null : Number(e.target.value) })}
                    className="w-12 rounded-lg border border-line bg-surface-2 px-2 py-1.5 font-mono outline-none placeholder:text-muted focus:border-accent"
                  />
                </td>
                <td className="py-2">
                  <div className="flex items-center justify-end gap-1">
                    <TagToggle kind="w" on={s.warmup} onClick={() => edit.setPatch(j, { warmup: !s.warmup })} />
                    <TagToggle kind="f" on={s.to_failure} onClick={() => edit.setPatch(j, { to_failure: !s.to_failure })} />
                    <button
                      onClick={() => edit.removeSet(j)}
                      aria-label={`Remove set ${j + 1}`}
                      className="grid h-7 w-6 place-items-center text-muted hover:text-fail"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </>
            ) : (
              <>
                <td className="py-2 font-mono">{displayWeight(s.weight_kg, unit) ?? "—"}</td>
                <td className="py-2 font-mono">{s.reps ?? "—"}</td>
                <td className="py-2 text-right">
                  {s.warmup && <Tag kind="w" />}
                  {s.to_failure && <Tag kind="f" />}
                </td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const TAG = {
  w: { label: "Warm-up", short: "Warm", on: "text-warn bg-warn/15 border-transparent" },
  f: { label: "Failure", short: "Fail", on: "text-fail bg-fail/15 border-transparent" },
};

function Tag({ kind }: { kind: "w" | "f" }) {
  return <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TAG[kind].on}`}>{TAG[kind].label}</span>;
}

function TagToggle({ kind, on, onClick }: { kind: "w" | "f"; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      aria-label={TAG[kind].label}
      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors ${on ? TAG[kind].on : "border-line text-muted"}`}
    >
      {TAG[kind].short}
    </button>
  );
}
