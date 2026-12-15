"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Minimal typing for the Web Speech API (not in standard TS lib DOM).
interface SpeechRecognitionResultLike {
  0: { transcript: string };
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

/** Browser speech-to-text. Calls `onFinal` with each finished utterance. */
export function useVoiceInput(onFinal: (text: string) => void, lang = "en-GB") {
  const [supported] = useState(() => !!getCtor());
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const cb = useRef(onFinal);
  useEffect(() => {
    cb.current = onFinal;
  }, [onFinal]);

  // Create the recogniser once; the latest callback is read through a ref.
  useEffect(() => {
    const C = getCtor();
    if (!C) return;
    const rec = new C();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (e) => {
      let text = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) text += e.results[i][0].transcript;
      if (text.trim()) cb.current(text.trim());
    };
    rec.onend = () => setListening(false);
    rec.onerror = (ev) => {
      if (ev.error !== "no-speech" && ev.error !== "aborted") setError(ev.error || "Voice error");
      setListening(false);
    };
    recRef.current = rec;
    return () => rec.stop();
  }, [lang]);

  const start = useCallback(() => {
    setError("");
    try {
      recRef.current?.start();
      setListening(true);
    } catch {
      // start() throws if already started; ignore
    }
  }, []);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return { supported, listening, error, start, stop };
}
