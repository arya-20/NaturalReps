// The user's own exercise vocabulary, stored on the device:
//  - custom exercises they've created
//  - phrases they've corrected ("curls" → "EZ-Bar Curl"), learned so the
//    parser gets it right next time.

import { CatalogExercise, setUserVocabulary } from "./exercises";

const KEY = "naturalreps-vocab-v1";

interface Vocab {
  custom: CatalogExercise[];
  learned: Record<string, string>;
}

function read(): Vocab {
  if (typeof window === "undefined") return { custom: [], learned: {} };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "") as Vocab;
    return { custom: v.custom ?? [], learned: v.learned ?? {} };
  } catch {
    return { custom: [], learned: {} };
  }
}

function write(v: Vocab) {
  localStorage.setItem(KEY, JSON.stringify(v));
  setUserVocabulary(v.custom, v.learned);
}

let loaded = false;
/** Load the saved vocabulary into the parser (idempotent). */
export function loadUserVocab() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const v = read();
  setUserVocabulary(v.custom, v.learned);
}

/** Remember that `phrase` means `name` for this user. */
export function learnPhrase(phrase: string, name: string) {
  const p = phrase.trim().toLowerCase();
  if (!p) return;
  const v = read();
  v.learned[p] = name;
  write(v);
}

/** Add a custom exercise (no-op if it already exists). */
export function addCustomExercise(name: string, muscle = "Other") {
  const clean = name.trim().replace(/\s+/g, " ");
  if (!clean) return clean;
  const v = read();
  if (!v.custom.some((e) => e.name.toLowerCase() === clean.toLowerCase())) {
    v.custom.push({ name: clean, muscle, aliases: [] });
    write(v);
  }
  return clean;
}

/** The user's custom exercises (for Settings). */
export function listCustomExercises(): CatalogExercise[] {
  return read().custom;
}

export function removeCustomExercise(name: string) {
  const v = read();
  v.custom = v.custom.filter((e) => e.name !== name);
  write(v);
}

export function learnedCount(): number {
  return Object.keys(read().learned).length;
}

/** Forget phrases learned from renames. */
export function resetLearned() {
  const v = read();
  v.learned = {};
  write(v);
}

/** Everything stored, for data export. */
export function exportVocab(): Vocab {
  return read();
}
