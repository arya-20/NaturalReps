"use client";

import { useMemo, useState } from "react";
import { EXERCISE_CATALOG, allExerciseNames, muscleFor, normaliseWords } from "@/lib/exercises";
import { addCustomExercise } from "@/lib/userVocab";
import { CloseIcon, PlusIcon } from "@/components/icons";

/** Bottom sheet to pick (or create) an exercise. */
export default function ExercisePicker({
  title,
  onPick,
  onClose,
}: {
  title: string;
  onPick: (name: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const names = useMemo(() => allExerciseNames(), []);

  const results = useMemo(() => {
    const words = normaliseWords(q);
    if (!words.length) return names;
    const hay = (n: string) => {
      const ex = EXERCISE_CATALOG.find((e) => e.name === n);
      return normaliseWords([n, ...(ex?.aliases ?? [])].join(" ")).join(" ");
    };
    return names
      .map((n) => ({ n, h: hay(n) }))
      .filter(({ h }) => words.every((w) => h.includes(w)))
      .sort((a, b) => a.n.length - b.n.length)
      .map(({ n }) => n);
  }, [q, names]);

  const exact = results.some((n) => n.toLowerCase() === q.trim().toLowerCase());

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px]" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div
        className="absolute inset-x-0 bottom-0 flex max-h-[80dvh] flex-col rounded-t-[28px] border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
        style={{ animation: "sheet-in 220ms cubic-bezier(.2,.8,.2,1)" }}
      >
        <div className="px-5 pt-3">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full bg-surface-2">
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search exercises"
            aria-label="Search exercises"
            className="mb-3 w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-accent"
          />
        </div>
        <ul className="flex-1 overflow-y-auto px-5 pb-5">
          {q.trim() && !exact && (
            <li>
              <button
                onClick={() => onPick(addCustomExercise(q) ?? q)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left text-accent"
              >
                <PlusIcon className="h-4 w-4" /> Add &ldquo;{q.trim()}&rdquo; as a new exercise
              </button>
            </li>
          )}
          {results.map((n) => (
            <li key={n}>
              <button
                onClick={() => onPick(n)}
                className="flex w-full items-center justify-between rounded-xl px-2 py-3 text-left hover:bg-surface-2"
              >
                <span className="text-[15px]">{n}</span>
                <span className="text-xs text-muted">{muscleFor(n)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
