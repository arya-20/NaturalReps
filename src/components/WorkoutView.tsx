"use client";

import { Exercise, ParsedWorkout, WorkoutSet } from "@/lib/types";
import { displayWeight, lbToKg, Unit } from "@/lib/units";
import { useSettings } from "@/lib/settings";
import { muscleFor } from "@/lib/exercises";
import { CloseIcon, SparkIcon } from "@/components/icons";

interface Props {
  workout: ParsedWorkout;
  editable?: boolean;
  onChange?: (w: ParsedWorkout) => void;
  /** Wrap each exercise in its own card (used on the log screen). */
  cards?: boolean;
  /** Small label on the first card, e.g. "Parsed on device". */
  badge?: string;
}

export default function WorkoutView({ workout, editable, onChange, cards, badge }: Props) {
  const { unit } = useSettings();

  function update(next: ParsedWorkout) {
    onChange?.(next);
  }

  function updateSet(exIdx: number, setIdx: number, patch: Partial<WorkoutSet>) {
    const exercises = workout.exercises.map((ex, i) =>
      i !== exIdx
        ? ex
        : {
            ...ex,
            sets: ex.sets.map((s, j) => (j !== setIdx ? s : { ...s, ...patch })),
          }
    );
    update({ exercises });
  }

  function removeSet(exIdx: number, setIdx: number) {
    const exercises = workout.exercises
      .map((ex, i) =>
        i !== exIdx ? ex : { ...ex, sets: ex.sets.filter((_, j) => j !== setIdx) }
      )
      .filter((ex) => ex.sets.length > 0);
    update({ exercises });
  }

  function addSet(exIdx: number) {
    const ex = workout.exercises[exIdx];
    const last = ex.sets[ex.sets.length - 1];
    const newSet: WorkoutSet = last
      ? { ...last, warmup: false, to_failure: false }
      : { weight_kg: null, reps: null, warmup: false, to_failure: false };
    const exercises = workout.exercises.map((e, i) =>
      i !== exIdx ? e : { ...e, sets: [...e.sets, newSet] }
    );
    update({ exercises });
  }

  return (
    <div className={cards ? "space-y-3" : "space-y-5"}>
      {workout.exercises.map((ex, i) => (
        <div key={i} className={cards ? "card p-4" : ""}>
          <ExerciseBlock
            ex={ex}
            unit={unit}
            editable={!!editable}
            badge={cards && i === 0 ? badge : undefined}
            onSet={(setIdx, patch) => updateSet(i, setIdx, patch)}
            onRemoveSet={(setIdx) => removeSet(i, setIdx)}
            onAddSet={() => addSet(i)}
          />
        </div>
      ))}
    </div>
  );
}

function ExerciseBlock({
  ex,
  unit,
  editable,
  badge,
  onSet,
  onRemoveSet,
  onAddSet,
}: {
  ex: Exercise;
  unit: Unit;
  editable: boolean;
  badge?: string;
  onSet: (setIdx: number, patch: Partial<WorkoutSet>) => void;
  onRemoveSet: (setIdx: number) => void;
  onAddSet: () => void;
}) {
  // Warm-ups are labelled "W"; working sets are numbered 1..n.
  let working = 0;
  const labels = ex.sets.map((s) => (s.warmup ? "W" : String(++working)));
  const muscle = muscleFor(ex.exercise);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate text-[16px] font-semibold">{ex.exercise}</h4>
          {muscle !== "Other" && <p className="text-xs text-muted">{muscle}</p>}
        </div>
        {badge && (
          <span className="chip">
            <SparkIcon className="h-3 w-3" strokeWidth={2.2} />
            {badge}
          </span>
        )}
      </div>

      <table className="w-full border-collapse text-sm">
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

              {editable ? (
                <>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      inputMode="decimal"
                      aria-label={`Set ${j + 1} weight (${unit})`}
                      value={displayWeight(s.weight_kg, unit) ?? ""}
                      onChange={(e) => {
                        const val = e.target.value === "" ? null : Number(e.target.value);
                        const kg = val == null ? null : unit === "kg" ? val : lbToKg(val);
                        onSet(j, { weight_kg: kg });
                      }}
                      className="w-16 rounded-lg border border-line bg-surface-2 px-2 py-1.5 font-mono outline-none focus:border-accent"
                    />
                  </td>
                  <td className="py-2 pr-2">
                    <input
                      type="number"
                      inputMode="numeric"
                      aria-label={`Set ${j + 1} reps`}
                      value={s.reps ?? ""}
                      onChange={(e) =>
                        onSet(j, { reps: e.target.value === "" ? null : Number(e.target.value) })
                      }
                      className="w-12 rounded-lg border border-line bg-surface-2 px-2 py-1.5 font-mono outline-none focus:border-accent"
                    />
                  </td>
                  <td className="py-2">
                    <div className="flex items-center justify-end gap-1">
                      <TagToggle kind="w" on={s.warmup} onClick={() => onSet(j, { warmup: !s.warmup })} />
                      <TagToggle kind="f" on={s.to_failure} onClick={() => onSet(j, { to_failure: !s.to_failure })} />
                      <button
                        onClick={() => onRemoveSet(j)}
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

      {editable && (
        <button onClick={onAddSet} className="mt-2 text-xs font-medium text-muted hover:text-accent">
          + Add set
        </button>
      )}
    </div>
  );
}

const TAG = {
  w: { label: "Warm-up", short: "Warm", on: "text-warn bg-warn/15 border-transparent" },
  f: { label: "Failure", short: "Fail", on: "text-fail bg-fail/15 border-transparent" },
};

function Tag({ kind }: { kind: "w" | "f" }) {
  return (
    <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${TAG[kind].on}`}>
      {TAG[kind].label}
    </span>
  );
}

function TagToggle({ kind, on, onClick }: { kind: "w" | "f"; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      aria-label={TAG[kind].label}
      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
        on ? TAG[kind].on : "border-line text-muted"
      }`}
    >
      {TAG[kind].short}
    </button>
  );
}
