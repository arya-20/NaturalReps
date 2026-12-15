"use client";

import { useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { sessionTitle } from "@/lib/stats";
import { ExerciseCard } from "@/components/WorkoutView";
import ExercisePicker from "@/components/ExercisePicker";
import { CloseIcon, PlusIcon } from "@/components/icons";

/** Full-screen editor for a saved workout. */
export default function EditWorkoutSheet({
  workout,
  onSave,
  onClose,
}: {
  workout: WorkoutEntry;
  onSave: (w: WorkoutEntry) => Promise<void>;
  onClose: () => void;
}) {
  const [w, setW] = useState<WorkoutEntry>(() => structuredClone(workout));
  const [picker, setPicker] = useState<{ mode: "add" } | { mode: "rename"; idx: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const setEx = (i: number, ex: WorkoutEntry["exercises"][number]) =>
    setW((x) => ({ ...x, exercises: x.exercises.map((e, k) => (k === i ? ex : e)) }));

  function pick(name: string) {
    if (!picker) return;
    setW((x) => {
      if (picker.mode === "add") {
        return x.exercises.some((e) => e.exercise === name) ? x : { ...x, exercises: [...x.exercises, { exercise: name, sets: [] }] };
      }
      const from = x.exercises[picker.idx];
      const target = x.exercises.findIndex((e) => e.exercise === name);
      if (target >= 0 && target !== picker.idx) {
        return {
          ...x,
          exercises: x.exercises
            .map((e, k) => (k === target ? { ...e, sets: [...e.sets, ...from.sets] } : e))
            .filter((_, k) => k !== picker.idx),
        };
      }
      return { ...x, exercises: x.exercises.map((e, k) => (k === picker.idx ? { ...e, exercise: name } : e)) };
    });
    setPicker(null);
  }

  async function save() {
    const exercises = w.exercises.filter((e) => e.sets.length);
    if (!exercises.length) {
      setError("A workout needs at least one set. Delete it from Home instead.");
      return;
    }
    setSaving(true);
    try {
      const next: WorkoutEntry = { ...w, exercises };
      const title = w.title?.trim();
      const notes = w.notes?.trim();
      if (title) next.title = title.slice(0, 60);
      else delete next.title;
      if (notes) next.notes = notes.slice(0, 1000);
      else delete next.notes;
      await onSave(next);
      onClose();
    } catch {
      setError("Couldn't save. Try again.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px] overflow-y-auto bg-bg" role="dialog" aria-modal="true" aria-label="Edit workout">
      <div className="px-5 pb-32 pt-[calc(env(safe-area-inset-top)+1rem)]">
        <div className="mb-4 flex items-center justify-between">
          <button onClick={onClose} aria-label="Cancel" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface">
            <CloseIcon className="h-[18px] w-[18px]" />
          </button>
          <p className="eyebrow">Edit workout</p>
          <span className="h-10 w-10" />
        </div>

        <p className="mb-3 text-sm text-muted">
          {new Date(w.created_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
        </p>
        <input
          value={w.title ?? ""}
          onChange={(e) => setW((x) => ({ ...x, title: e.target.value.slice(0, 60) }))}
          placeholder={sessionTitle(w)}
          aria-label="Workout name"
          className="w-full rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-accent"
        />
        <textarea
          value={w.notes ?? ""}
          onChange={(e) => setW((x) => ({ ...x, notes: e.target.value.slice(0, 1000) }))}
          rows={2}
          placeholder="Notes"
          aria-label="Notes"
          className="mb-4 mt-2 w-full resize-none rounded-2xl border border-line bg-surface px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-accent"
        />

        <div className="space-y-3">
          {w.exercises.map((ex, i) => (
            <ExerciseCard
              key={`${ex.exercise}-${i}`}
              ex={ex}
              active={false}
              onChange={(next) => setEx(i, next)}
              onActivate={() => {}}
              onRename={() => setPicker({ mode: "rename", idx: i })}
              onRemove={() => setW((x) => ({ ...x, exercises: x.exercises.filter((_, k) => k !== i) }))}
            />
          ))}
        </div>
        <button onClick={() => setPicker({ mode: "add" })} className="chip mt-3">
          <PlusIcon className="h-3 w-3" /> Add exercise
        </button>
        {error && <p className="mt-4 text-sm text-fail">{error}</p>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-[430px] bg-gradient-to-t from-bg from-60% to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-8">
        <button onClick={save} disabled={saving} className="h-14 w-full rounded-[18px] bg-accent text-base font-semibold text-on-accent disabled:opacity-50">
          {saving ? "Saving…" : "Save changes"}
        </button>
      </div>

      {picker && (
        <ExercisePicker title={picker.mode === "add" ? "Add exercise" : "Change exercise"} onClose={() => setPicker(null)} onPick={pick} />
      )}
    </div>
  );
}
