"use client";

import { useMemo, useState } from "react";
import { EXERCISE_CATALOG, allExerciseNames, muscleFor, normaliseWords } from "@/lib/exercises";
import { addCustomExercise } from "@/lib/userVocab";
import { CloseIcon, PlusIcon } from "@/components/icons";

// Muscle → picker category (legs grouped together, custom last).
const GROUPS: { id: string; label: string; muscles: string[] }[] = [
  { id: "chest", label: "Chest", muscles: ["Chest"] },
  { id: "back", label: "Back", muscles: ["Back"] },
  { id: "shoulders", label: "Shoulders", muscles: ["Shoulders"] },
  { id: "biceps", label: "Biceps", muscles: ["Biceps"] },
  { id: "triceps", label: "Triceps", muscles: ["Triceps"] },
  { id: "legs", label: "Legs", muscles: ["Quads", "Hamstrings", "Glutes", "Calves"] },
  { id: "core", label: "Core", muscles: ["Core"] },
  { id: "forearms", label: "Forearms", muscles: ["Forearms"] },
  { id: "other", label: "Custom & other", muscles: ["Other"] },
];
const groupOf = (name: string) => GROUPS.find((g) => g.muscles.includes(muscleFor(name)))?.id ?? "other";

/** Bottom sheet to pick (or create) an exercise, browsable by muscle group. */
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
  const [group, setGroup] = useState<string | null>(null);
  const names = useMemo(() => allExerciseNames(), []);

  const results = useMemo(() => {
    const words = normaliseWords(q);
    const inGroup = group ? names.filter((n) => groupOf(n) === group) : names;
    if (!words.length) return inGroup;
    const hay = (n: string) => {
      const ex = EXERCISE_CATALOG.find((e) => e.name === n);
      return normaliseWords([n, ...(ex?.aliases ?? [])].join(" ")).join(" ");
    };
    return inGroup
      .map((n) => ({ n, h: hay(n) }))
      .filter(({ h }) => words.every((w) => h.includes(w)))
      .sort((a, b) => a.n.length - b.n.length)
      .map(({ n }) => n);
  }, [q, group, names]);

  // sectioned list when browsing (no search text)
  const sections = useMemo(
    () =>
      GROUPS.map((g) => ({ ...g, items: results.filter((n) => groupOf(n) === g.id).sort() })).filter((g) => g.items.length),
    [results]
  );

  const exact = names.some((n) => n.toLowerCase() === q.trim().toLowerCase());
  const usedGroups = useMemo(() => GROUPS.filter((g) => names.some((n) => groupOf(n) === g.id)), [names]);

  const row = (n: string) => (
    <li key={n}>
      <button onClick={() => onPick(n)} className="flex w-full items-center justify-between rounded-xl px-2 py-3 text-left hover:bg-surface-2">
        <span className="text-[15px]">{n}</span>
        <span className="text-xs text-muted">{muscleFor(n) === "Other" ? "Custom" : muscleFor(n)}</span>
      </button>
    </li>
  );

  return (
    <div className="fixed inset-0 z-50 mx-auto max-w-[430px]" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/60" />
      <div
        className="absolute inset-x-0 bottom-0 flex h-[85dvh] flex-col rounded-t-[28px] border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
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
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search or add an exercise"
            aria-label="Search exercises"
            className="mb-3 w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-accent"
          />
          {/* muscle-group filter */}
          <div className="-mx-5 mb-2 flex gap-1.5 overflow-x-auto px-5 pb-1" role="tablist" aria-label="Muscle group">
            {[{ id: null as string | null, label: "All" }, ...usedGroups].map((g) => (
              <button
                key={g.label}
                role="tab"
                aria-selected={group === g.id}
                onClick={() => setGroup(g.id)}
                className={`flex-none rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                  group === g.id ? "border-transparent bg-text text-bg" : "border-line text-muted"
                }`}
              >
                {g.label === "Custom & other" ? "Custom" : g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {q.trim() && !exact && (
            <button
              onClick={() => onPick(addCustomExercise(q, group ? GROUPS.find((g) => g.id === group)!.muscles[0] : "Other") || q.trim())}
              className="mb-1 flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left text-accent"
            >
              <PlusIcon className="h-4 w-4" /> Add &ldquo;{q.trim()}&rdquo; as a new exercise
            </button>
          )}
          {q.trim() ? (
            <ul>{results.map(row)}</ul>
          ) : (
            sections.map((s) => (
              <section key={s.id} className="mb-3">
                {!group && <h3 className="eyebrow sticky top-0 z-10 bg-surface py-2">{s.label}</h3>}
                <ul>{s.items.map(row)}</ul>
              </section>
            ))
          )}
          {q.trim() && results.length === 0 && exact === false && (
            <p className="px-2 py-3 text-sm text-muted">No match in {group ? GROUPS.find((g) => g.id === group)?.label : "the list"}.</p>
          )}
        </div>
      </div>
    </div>
  );
}
