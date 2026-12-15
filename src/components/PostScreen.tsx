"use client";

import { useCallback, useState } from "react";
import { ParsedWorkout, WorkoutEntry } from "@/lib/types";
import WorkoutView from "@/components/WorkoutView";
import { useVoiceInput } from "@/lib/useVoiceInput";
import { parseWorkoutRules } from "@/lib/ruleParser";
import { useSettings } from "@/lib/settings";
import { CheckIcon, CloseIcon, MicIcon, SparkIcon } from "@/components/icons";

const EXAMPLE =
  "4 sets of lat pull down, first set was warm up with 50kg 10 reps, then 3 sets 60, 65 and 70kg, all 8 reps, last one to failure";

export default function PostScreen({
  onSaved,
  onClose,
  storage,
}: {
  onSaved: () => void;
  onClose: () => void;
  storage: { save: (e: WorkoutEntry) => Promise<void> };
}) {
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState<ParsedWorkout | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [source, setSource] = useState<"device" | "ai">("device");
  const { unit } = useSettings();

  const onVoice = useCallback((t: string) => {
    setText((prev) => (prev ? prev + " " + t : t));
  }, []);
  const voice = useVoiceInput(onVoice);

  async function handleParse() {
    setError("");
    setNotice("");
    setParsed(null);
    if (!text.trim()) return;
    if (voice.listening) voice.stop();

    // 1. On-device rules: instant, free, works offline.
    const local = parseWorkoutRules(text, unit);
    if (local.confidence === "high" || !navigator.onLine) {
      setParsed(local.workout);
      setSource("device");
      if (local.confidence === "low" && local.workout.exercises.length)
        setNotice("Offline — parsed on device. Check the sets below.");
      if (!local.workout.exercises.length) setError("Couldn't find an exercise in that. Try naming the lift.");
      return;
    }

    // 2. Unsure → ask the AI to double-check; fall back to the device result.
    setLoading(true);
    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setParsed(data as ParsedWorkout);
      setSource("ai");
    } catch {
      if (local.workout.exercises.length) {
        setParsed(local.workout);
        setSource("device");
        setNotice("Parsed on device — some parts were unclear, so check the sets below.");
      } else setError("Couldn't find an exercise in that. Try naming the lift, e.g. \"bench 3x8 at 80\".");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!parsed || parsed.exercises.length === 0) return;
    setError("");
    setSaving(true);
    const entry: WorkoutEntry = {
      ...parsed,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      raw_text: text,
    };
    try {
      await storage.save(entry);
      onSaved();
    } catch (e) {
      const code = (e as { code?: string })?.code;
      setError(
        code === "permission-denied"
          ? "Couldn't save: Firestore rules not published. Publish firestore.rules in the Firebase console."
          : `Couldn't save your workout${code ? ` (${code})` : ""}. Please try again.`
      );
    } finally {
      setSaving(false);
    }
  }

  const canSave = !!parsed && parsed.exercises.length > 0;

  return (
    <div className="pb-28">
      {/* top bar */}
      <div className="mb-2 flex items-center justify-between">
        <button
          onClick={onClose}
          aria-label="Close"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface"
        >
          <CloseIcon className="h-[18px] w-[18px]" />
        </button>
        <p className="eyebrow">New session</p>
        <span className="h-10 w-10" />
      </div>

      <h1 className="display mb-4 mt-3 text-[40px] leading-[1.05]">
        What did you
        <br />
        train today?
      </h1>

      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (parsed) setParsed(null);
        }}
        rows={4}
        aria-label="Describe your workout"
        placeholder="e.g. bench 3×8 at 80kg, then incline dumbbells 30s for 10…"
        className="w-full resize-none bg-transparent text-[19px] leading-relaxed caret-accent outline-none placeholder:text-muted/60"
      />

      {!text && (
        <button onClick={() => setText(EXAMPLE)} className="chip mt-1">
          <SparkIcon className="h-3 w-3" /> Try an example
        </button>
      )}

      {/* listening waveform */}
      {voice.listening && (
        <div className="my-5 flex h-10 items-center justify-center gap-1" aria-label="Listening">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className="w-1 rounded bg-accent"
              style={{ animation: `wave 1.1s ease-in-out ${-((i * 0.37) % 1)}s infinite` }}
            />
          ))}
        </div>
      )}

      {voice.error && <p className="mt-3 text-xs text-muted">Voice: {voice.error}</p>}
      {error && <p className="mt-4 text-sm text-fail">{error}</p>}
      {notice && <p className="mt-4 text-sm text-warn">{notice}</p>}

      {loading && (
        <div className="card mt-6 animate-pulse p-5">
          <div className="mb-3 h-4 w-1/2 rounded bg-surface-2" />
          <div className="mb-2 h-3 w-full rounded bg-surface-2" />
          <div className="mb-2 h-3 w-full rounded bg-surface-2" />
          <div className="h-3 w-2/3 rounded bg-surface-2" />
        </div>
      )}

      {parsed && (
        <div className="mt-6">
          {parsed.exercises.length === 0 ? (
            <p className="card p-5 text-sm text-muted">
              Couldn&apos;t find any exercises in that. Try adding sets, reps and weights.
            </p>
          ) : (
            <WorkoutView
              workout={parsed}
              editable
              cards
              badge={source === "ai" ? "AI parsed" : "Parsed on device"}
              onChange={setParsed}
            />
          )}
        </div>
      )}

      {/* action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[430px] gap-2.5 bg-gradient-to-t from-bg from-60% to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-8">
        {voice.supported && (
          <button
            onClick={voice.listening ? voice.stop : voice.start}
            aria-label={voice.listening ? "Stop listening" : "Speak your workout"}
            aria-pressed={voice.listening}
            className={`grid h-14 w-14 flex-none place-items-center rounded-[18px] border transition-colors ${
              voice.listening
                ? "border-accent bg-accent/15 text-accent"
                : "border-line bg-surface text-text"
            }`}
          >
            <MicIcon className="h-[22px] w-[22px]" />
          </button>
        )}
        {canSave ? (
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[18px] bg-accent text-base font-semibold text-on-accent disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save session"}
            <CheckIcon className="h-[22px] w-[22px]" strokeWidth={2.4} />
          </button>
        ) : (
          <button
            onClick={handleParse}
            disabled={loading || !text.trim()}
            className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[18px] bg-accent text-base font-semibold text-on-accent disabled:opacity-40"
          >
            <SparkIcon className="h-5 w-5" strokeWidth={2.2} />
            {loading ? "Reading your workout…" : "Log it"}
          </button>
        )}
      </div>
    </div>
  );
}
