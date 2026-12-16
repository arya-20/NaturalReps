"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WorkoutEntry } from "@/lib/types";
import { SessionApi, formatElapsed } from "@/lib/session";
import { sessionTitle } from "@/lib/stats";
import { useSettings } from "@/lib/settings";
import { useVoiceInput } from "@/lib/useVoiceInput";
import { ExerciseCard } from "@/components/WorkoutView";
import ExercisePicker from "@/components/ExercisePicker";
import { ChevronDownIcon, MicIcon, PlusIcon, SendIcon } from "@/components/icons";
import { pickBestTranscript } from "@/lib/ruleParser";

type Feedback = { text: string; tone: "ok" | "warn" } | null;

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Keep the screen awake during a session (where supported). */
function useWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    type Sentinel = { release: () => Promise<void> };
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<Sentinel> } };
    let lock: Sentinel | null = null;
    const req = () => nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    req();
    const onVis = () => document.visibilityState === "visible" && req();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => {});
    };
  }, [enabled]);
}

export default function SessionScreen({
  api,
  onMinimise,
  onFinished,
  save,
}: {
  api: SessionApi;
  onMinimise: () => void;
  onFinished: () => void;
  save: (e: WorkoutEntry) => Promise<void>;
}) {
  const { session } = api;
  const now = useNow();
  const { restTarget, voiceLang, keepAwake, autoSendVoice, unit } = useSettings();
  useWakeLock(keepAwake);
  const [text, setText] = useState("");
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [picker, setPicker] = useState<{ mode: "add" } | { mode: "rename"; idx: number } | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [voiceTip, setVoiceTip] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const listEnd = useRef<HTMLDivElement>(null);

  const current = session?.current ?? null;
  const submit = useCallback(
    (input: string) => {
      const res = api.say(input);
      if (!res) return;
      if (!res.changes.length) {
        setFeedback({
          tone: "warn",
          text: current
            ? "Didn't catch that. Try “80 for 8” or a lift name."
            : "Say a lift first, e.g. “bench”, then your sets.",
        });
        return;
      }
      const parts = res.changes.map((c) =>
        c.created
          ? c.added
            ? `Started ${c.exercise} · ${c.added} set${c.added === 1 ? "" : "s"}`
            : `Started ${c.exercise}`
          : c.added > 0
          ? `+${c.added} set${c.added === 1 ? "" : "s"} · ${c.exercise}`
          : `Updated ${c.exercise}`
      );
      const warn = res.issues.find((i) => /missing|guessed|couldn|uneven|unrecognised|said \d/.test(i));
      setFeedback({ tone: warn ? "warn" : "ok", text: parts.join("  ·  ") + (warn ? " — check the numbers" : "") });
      setTimeout(() => listEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
    },
    [api, current]
  );

  // Voice → text box. Of the recogniser's guesses, keep the one that reads most like a workout.
  const voiceHandlers = useMemo(
    () => ({
      onLive: (t: string) => setText(t),
      onDone: (candidates: string[]) => {
        const s = api.session;
        const best = s ? pickBestTranscript(candidates, s.exercises, s.current, unit) : candidates[0];
        if (autoSendVoice) {
          submit(best);
          setText("");
        } else setText(best);
      },
    }),
    [api.session, unit, autoSendVoice, submit]
  );
  const voice = useVoiceInput(voiceHandlers, voiceLang);

  // rest alert: vibrate once when rest reaches the target
  const restMs = session?.last_set_at ? now - new Date(session.last_set_at).getTime() : 0;
  const restDone = restTarget > 0 && restMs >= restTarget * 1000;
  const alerted = useRef<string | null>(null);
  useEffect(() => {
    if (restDone && session?.last_set_at && alerted.current !== session.last_set_at) {
      alerted.current = session.last_set_at;
      navigator.vibrate?.([200, 100, 200]);
    }
  }, [restDone, session?.last_set_at]);

  if (!session) return null;

  const elapsed = formatElapsed(now - new Date(session.started_at).getTime());
  const rest = session.last_set_at ? formatElapsed(now - new Date(session.last_set_at).getTime()) : null;
  const totalSets = session.exercises.reduce((n, e) => n + e.sets.length, 0);

  async function handleSave() {
    setSaving(true);
    const entry = api.finish({ title, notes });
    try {
      if (entry) await save(entry);
      onFinished();
    } catch {
      setFeedback({ tone: "warn", text: "Couldn't save. Your session is still on this device — try again." });
    } finally {
      setSaving(false);
      setFinishing(false);
    }
  }

  return (
    <div className="pb-44">
      {/* top bar: minimise · timer · finish */}
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={onMinimise}
          aria-label="Minimise session"
          className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface"
        >
          <ChevronDownIcon className="h-[18px] w-[18px]" />
        </button>
        <div className="text-center">
          <p className="eyebrow flex items-center justify-center gap-1.5">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> Live session
          </p>
          <p className="display font-mono text-[28px] leading-tight tabular-nums" aria-label={`Elapsed ${elapsed}`}>
            {elapsed}
          </p>
        </div>
        <button
          onClick={() => setFinishing(true)}
          className="h-10 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent"
        >
          Finish
        </button>
      </div>

      {rest && (
        <div className="mb-4 flex justify-center">
          <span className={`chip font-mono tabular-nums ${restDone ? "chip-accent" : ""}`}>
            Rest {rest}
            {restDone ? " · go" : restTarget ? ` / ${formatElapsed(restTarget * 1000)}` : ""}
          </span>
        </div>
      )}

      {session.exercises.length === 0 ? (
        <div className="py-8">
          <h1 className="display text-[36px] leading-[1.05]">
            What are you
            <br />
            training?
          </h1>
          <p className="mt-3 text-[15px] text-muted">
            Say a lift to start it, then your sets as you go. Everything adds up here.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {["bench", "squat 100 for 5", "lat pulldown 3x10 at 60"].map((ex) => (
              <button key={ex} onClick={() => submit(ex)} className="chip">
                &ldquo;{ex}&rdquo;
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {session.exercises.map((ex, i) => (
            <ExerciseCard
              key={ex.exercise}
              ex={ex}
              active={ex.exercise === session.current}
              onChange={(next) => api.setExercise(i, next)}
              onActivate={() => api.setCurrent(ex.exercise)}
              onRename={() => setPicker({ mode: "rename", idx: i })}
              onRemove={() => api.removeExercise(i)}
            />
          ))}
        </div>
      )}

      <button onClick={() => setPicker({ mode: "add" })} className="chip mt-3">
        <PlusIcon className="h-3 w-3" /> Add exercise
      </button>
      <div ref={listEnd} />

      {/* input dock */}
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] bg-gradient-to-t from-bg from-70% to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-10">
        {feedback && (
          <div
            role="status"
            className={`mb-2 flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-[13px] ${
              feedback.tone === "ok" ? "border-line bg-surface text-text" : "border-warn/30 bg-warn/10 text-warn"
            }`}
          >
            <span>{feedback.text}</span>
            {api.canUndo && (
              <button
                onClick={() => {
                  api.undo();
                  setFeedback(null);
                }}
                className="flex-none font-semibold text-muted hover:text-text"
              >
                Undo
              </button>
            )}
          </div>
        )}
        {voiceTip && (
          <div role="dialog" aria-label="How to use voice" className="mb-2 rounded-2xl border border-accent/40 bg-surface p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
            <p className="text-[15px] font-semibold">Just say the exercise and what you did.</p>
            <p className="mt-1 text-sm text-muted">
              Weight, reps and sets — e.g. <span className="text-text">&ldquo;bench 80 kilos for 8, 3 sets&rdquo;</span>. You can also say
              <span className="text-text"> warm-up</span>, <span className="text-text">to failure</span> or
              <span className="text-text"> same again</span>.
            </p>
            <button onClick={() => setVoiceTip(false)} className="mt-3 h-9 rounded-full bg-accent px-4 text-sm font-semibold text-on-accent">
              Got it
            </button>
          </div>
        )}
        {voice.listening && (
          <div className="mb-2 flex h-8 items-center justify-center gap-1" aria-label="Listening">
            {Array.from({ length: 14 }, (_, i) => (
              <span
                key={i}
                className="w-1 rounded bg-accent"
                style={{ animation: `wave 1.1s ease-in-out ${-((i * 0.37) % 1)}s infinite` }}
              />
            ))}
          </div>
        )}
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            submit(text);
            setText("");
          }}
        >
          <div className="relative min-w-0 flex-1">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Log a lift or set"
              placeholder={voice.listening ? "Listening…" : session.current ? `${session.current}: “80 for 8”` : "Say or type a lift"}
              enterKeyHint="send"
              className={`h-14 w-full rounded-[18px] border bg-surface pl-4 pr-14 text-[15px] outline-none placeholder:text-muted focus:border-accent ${
                voice.listening ? "border-accent" : "border-line"
              }`}
            />
            {text.trim() && !voice.listening && (
              <button
                type="submit"
                aria-label="Log it"
                className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-[14px] bg-accent text-on-accent"
              >
                <SendIcon className="h-5 w-5" strokeWidth={2.4} />
              </button>
            )}
          </div>
          {voice.supported && (
            <button
              type="button"
              onClick={() => {
                if (voice.listening) voice.stop();
                else {
                  // first mic tap of this workout: show what to say
                  const key = `naturalreps-voicetip-${session.id}`;
                  if (!localStorage.getItem(key)) {
                    localStorage.setItem(key, "1");
                    setVoiceTip(true);
                  }
                  setText("");
                  voice.start();
                }
              }}
              aria-label={voice.listening ? "Stop listening" : "Speak"}
              aria-pressed={voice.listening}
              className={`grid h-14 w-14 flex-none place-items-center rounded-[18px] transition-colors ${
                voice.listening ? "bg-text text-bg" : text.trim() ? "border border-line bg-surface text-text" : "bg-accent text-on-accent"
              }`}
            >
              <MicIcon className="h-6 w-6" />
            </button>
          )}
        </form>
        {voice.error && (
          <p className="mt-1.5 text-xs text-muted">
            Voice: {voice.error === "not-allowed" ? "microphone blocked — allow it in your browser settings" : voice.error}. Tip: your keyboard&apos;s mic works
            here too.
          </p>
        )}
        <p className="mt-2 text-center text-[11px] text-muted">
          {session.exercises.length} exercise{session.exercises.length === 1 ? "" : "s"} · {totalSets} set
          {totalSets === 1 ? "" : "s"} · saved on this device
        </p>
      </div>

      {picker && (
        <ExercisePicker
          title={picker.mode === "add" ? "Add exercise" : "Change exercise"}
          onClose={() => setPicker(null)}
          onPick={(name) => {
            if (picker.mode === "add") api.addExercise(name);
            else api.renameExercise(picker.idx, name);
            setPicker(null);
          }}
        />
      )}

      {finishing && (
        <div className="fixed inset-0 z-50 mx-auto max-w-[430px]" role="dialog" aria-modal="true" aria-label="Finish session">
          <button aria-label="Keep going" onClick={() => setFinishing(false)} className="absolute inset-0 bg-black/60" />
          <div
            className="absolute inset-x-0 bottom-0 rounded-t-[28px] border-t border-line bg-surface px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3"
            style={{ animation: "sheet-in 220ms cubic-bezier(.2,.8,.2,1)" }}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
            <h2 className="text-lg font-semibold">Finish session?</h2>
            <p className="mt-1 text-sm text-muted">
              {elapsed} · {session.exercises.filter((e) => e.sets.length).length} exercises · {totalSets} sets
            </p>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 60))}
              placeholder={
                session.exercises.some((e) => e.sets.length)
                  ? sessionTitle({ id: "", created_at: "", raw_text: "", exercises: session.exercises.filter((e) => e.sets.length) })
                  : "Workout name"
              }
              aria-label="Workout name (optional)"
              className="mt-4 w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-accent"
            />
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 1000))}
              rows={3}
              placeholder="Notes (optional) — how it felt, form cues, pain…"
              aria-label="Notes (optional)"
              className="mt-2 w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[15px] outline-none placeholder:text-muted focus:border-accent"
            />
            <button
              onClick={handleSave}
              disabled={saving || totalSets === 0}
              className="mt-4 h-14 w-full rounded-[18px] bg-accent text-base font-semibold text-on-accent disabled:opacity-40"
            >
              {saving ? "Saving…" : "Save workout"}
            </button>
            <button
              onClick={() => setFinishing(false)}
              className="mt-2.5 h-12 w-full rounded-2xl border border-line text-[15px] font-semibold"
            >
              Keep going
            </button>
            <button
              onClick={() => {
                if (confirm("Discard this session? This can't be undone.")) {
                  api.discard();
                  onFinished();
                }
              }}
              className="mt-2.5 h-11 w-full text-sm font-semibold text-fail"
            >
              Discard session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
