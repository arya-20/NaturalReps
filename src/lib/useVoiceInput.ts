"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Minimal typing for the Web Speech API (not in standard TS lib DOM).
interface Alternative {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResultLike {
  length: number;
  [i: number]: Alternative;
  isFinal: boolean;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number } & Record<number, SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}
type Ctor = new () => SpeechRecognitionLike;

function getCtor(): Ctor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}

const SILENCE_MS = 2000;

/**
 * Browser speech-to-text.
 *  - `onLive(text)` fires as you speak (for showing a live transcript).
 *  - `onDone(candidates)` fires once when you stop: the top transcript plus
 *    alternative hearings, so the caller can pick the one that makes most sense.
 * Keeps listening through short pauses; stops ~2s after you finish talking.
 */
export function useVoiceInput(
  handlers: { onLive?: (text: string) => void; onDone: (candidates: string[]) => void },
  lang = "en-GB"
) {
  const [supported] = useState(() => !!getCtor());
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const cb = useRef(handlers);
  const finals = useRef<Alternative[][]>([]);
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    cb.current = handlers;
  }, [handlers]);

  useEffect(() => {
    const C = getCtor();
    if (!C) return;
    const rec = new C();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onresult = (e) => {
      const done: Alternative[][] = [];
      let interim = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) done.push(Array.from({ length: r.length }, (_, k) => r[k]));
        else interim += r[0].transcript;
      }
      finals.current = done;
      const live = [...done.map((alts) => alts[0].transcript), interim].join(" ").replace(/\s+/g, " ").trim();
      cb.current.onLive?.(live);
      if (silence.current) clearTimeout(silence.current);
      silence.current = setTimeout(() => rec.stop(), SILENCE_MS);
    };
    rec.onend = () => {
      if (silence.current) clearTimeout(silence.current);
      setListening(false);
      const parts = finals.current;
      finals.current = [];
      if (!parts.length) return;
      // candidate k = k-th alternative of every phrase (falling back to the top one)
      const n = Math.max(...parts.map((p) => p.length));
      const candidates = Array.from({ length: n }, (_, k) =>
        parts.map((alts) => (alts[k] ?? alts[0]).transcript).join(" ").replace(/\s+/g, " ").trim()
      ).filter((t, i, all) => t && all.indexOf(t) === i);
      if (candidates.length) cb.current.onDone(candidates);
    };
    rec.onerror = (ev) => {
      if (ev.error !== "no-speech" && ev.error !== "aborted") setError(ev.error || "Voice error");
      setListening(false);
    };
    recRef.current = rec;
    return () => {
      if (silence.current) clearTimeout(silence.current);
      rec.onend = null;
      rec.stop();
    };
  }, [lang]);

  const start = useCallback(() => {
    setError("");
    finals.current = [];
    try {
      recRef.current?.start();
      setListening(true);
      // stop if nothing is said at all
      if (silence.current) clearTimeout(silence.current);
      silence.current = setTimeout(() => recRef.current?.stop(), 6000);
    } catch {
      // start() throws if already started; ignore
    }
  }, []);

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  return { supported, listening, error, start, stop };
}
