// On-device workout parser: free text / speech → structured sets.
// Pure functions, no network. How it works:
//   1. clean the text and turn number words into numbers
//   2. find exercise names (exact alias → user-learned → typo-tolerant → sound-alike)
//   3. tag the remaining words (kg, for, x, sets, warm up, failure, same again…)
//   4. apply gym-grammar patterns ("3x8 at 80", "80 for 8, 8, 6", "60, 65, 70… all 8")
//   5. flag anything it had to guess, so the UI can ask the user to check

import type { Exercise, ParsedWorkout, WorkoutSet } from "./types";
import { ALIAS_MAP, MAX_ALIAS_WORDS, USER_ALIASES, WORD_MAP_LOOKUP, fuzzyAlias, isBodyweight, soundAlike } from "./exercises";

export interface RuleParseResult {
  workout: ParsedWorkout;
  /** "high" = safe to use as-is; "low" = something was guessed — worth a glance. */
  confidence: "high" | "low";
  issues: string[];
}

type Unit = "kg" | "lb";
const LB = 0.45359237;

// ---------------------------------------------------------------------------
// 1. Text clean-up → word array (",", ";" kept as their own words)

function cleanText(raw: string): string[] {
  const s = raw
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[×*]/g, " x ")
    .replace(/@/g, " at ")
    .replace(/½/g, ".5")
    .replace(/(\d),(\d{3})\b/g, "$1$2") // 1,000 → 1000
    .replace(/(\d)\s*\/\s*(?=\d)/g, "$1 , ") // 5/5/5 → 5 , 5 , 5
    .replace(/(\d)([a-z])/g, "$1 $2") // 50kg → 50 kg, 3x8 → 3 x8
    .replace(/([a-z])(\d)/g, "$1 $2") // x8 → x 8
    .replace(/\.(?!\d)/g, " ; ") // full stops (not decimals) end a clause
    .replace(/[!?;\n]+/g, " ; ")
    .replace(/,/g, " , ")
    .replace(/[-–—]/g, " ")
    .replace(/[^a-z0-9.,; ]+/g, " ");
  // "thirty twos" / "tens" (dumbbells) → "thirty two s"
  const PLURAL: Record<string, string> = {
    twos: "two", threes: "three", fours: "four", fives: "five", sixes: "six", sevens: "seven",
    eights: "eight", nines: "nine", tens: "ten", twelves: "twelve", fifteens: "fifteen",
    twenties: "twenty", thirties: "thirty", forties: "forty", fifties: "fifty",
  };
  return s.split(/\s+/).filter(Boolean).flatMap((w) => (PLURAL[w] ? [PLURAL[w], "s"] : [w]));
}

// ---------------------------------------------------------------------------
// 2. Number words

const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const isNumWord = (w: string) => w in UNITS || w in TENS || w === "hundred";
const isDigits = (w: string) => /^\d+(\.\d+)?$/.test(w);

/** Read a number at ws[i] (digits, or words like "one hundred and twenty five"). */
function readNumber(ws: string[], i: number): { v: number; used: number } | null {
  if (isDigits(ws[i])) return { v: parseFloat(ws[i]), used: 1 };
  let j = i;
  let cur = 0;
  let any = false;
  if (ws[j] === "a" && ws[j + 1] === "hundred") j++;
  while (j < ws.length) {
    const w = ws[j];
    if (w in UNITS && (!any || (cur >= 20 && cur % 10 === 0 && UNITS[w] < 10))) { cur += UNITS[w]; any = true; j++; continue; }
    if (w in TENS && (!any || (cur >= 100 && cur % 100 === 0))) { cur += TENS[w]; any = true; j++; continue; }
    if (w === "hundred") { cur = (any ? cur : 1) * 100; any = true; j++; continue; }
    if (w === "and" && any && cur >= 100 && cur % 100 === 0 && ws[j + 1] && (ws[j + 1] in UNITS || ws[j + 1] in TENS)) { j++; continue; }
    break;
  }
  return any ? { v: cur, used: j - i } : null;
}

// ---------------------------------------------------------------------------
// 3. Find exercise mentions (longest alias match, then fuzzy for typos / mis-hearings)

const FILLER = new Set(
  ("i im ive id did do done then and the a an my on of at for with set sets rep reps x by kg kgs k lb lbs " +
    "warm warmup warmups warming up failure fail failed to till til until last first second third fourth final " +
    "all each every was were is it its that this them those some after next today workout session started start " +
    "finished got hit went plus more again same also so but just about around roughly like heavy heavier light " +
    "lighter easy hard felt good bad pr new max kilo kilos kilogram kilograms pound pounds plate plates bodyweight " +
    "body weight weighted add added extra rest seconds minutes sec secs min mins s times total round rounds working " +
    "work top half point side sides arm arms hand hands leg legs per in into onto followed afterwards using then " +
    "had have finally lastly straight repetition repetitions repeat another single go did one two three four five " +
    "six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty " +
    "thirty forty fourty fifty sixty seventy eighty ninety hundred from down right okay ok um uh er yeah really " +
    "pretty quite bit little slow slowly paused controlled strict clean form tempo day dropped drop dropping went up upped bumped " +
    "increased moved superset supersetted giant circuit").split(/\s+/)
);

interface Mention { start: number; end: number; name: string; fuzzy: boolean }

function lookup(words: string[]): string | undefined {
  const hit =
    USER_ALIASES.get(words.join(" ")) ?? ALIAS_MAP.get(words.join(" ")) ?? ALIAS_MAP.get(words.join(""));
  if (hit) return hit;
  const last = words[words.length - 1];
  if (last.length > 3 && last.endsWith("s")) {
    const sing = [...words.slice(0, -1), last.slice(0, -1)];
    return ALIAS_MAP.get(sing.join(" ")) ?? ALIAS_MAP.get(sing.join(""));
  }
  return undefined;
}

const isSep = (w: string) => w === "," || w === ";";

function findMentions(words: string[]): Mention[] {
  const mapped = words.map(WORD_MAP_LOOKUP);
  const out: Mention[] = [];
  let i = 0;
  while (i < mapped.length) {
    if (isDigits(mapped[i]) || isSep(mapped[i])) { i++; continue; }
    let found: Mention | null = null;
    for (let len = Math.min(Math.max(MAX_ALIAS_WORDS, 6), mapped.length - i); len >= 1 && !found; len--) {
      const span = mapped.slice(i, i + len);
      if (span.some(isSep) || span.some(isDigits)) continue;
      if (len === 1 && FILLER.has(span[0])) continue;
      const name = lookup(span);
      if (name) found = { start: i, end: i + len, name, fuzzy: false };
    }
    if (!found) {
      for (let len = Math.min(3, mapped.length - i); len >= 1 && !found; len--) {
        const span = mapped.slice(i, i + len);
        if (span.some((w) => FILLER.has(w) || isDigits(w) || isSep(w))) continue;
        const f = fuzzyAlias(span.join(" "));
        const sound = f ? undefined : soundAlike(span.join(" "));
        if (f) found = { start: i, end: i + len, name: f.name, fuzzy: true };
        else if (sound) found = { start: i, end: i + len, name: sound, fuzzy: true };
      }
    }
    if (found) { out.push(found); i = found.end; } else i++;
  }
  return out;
}

/**
 * Where does the block for a mention start? Text after the previous exercise
 * belongs to it, except a set-count prefix like "3 sets of" / "4x" / "10 reps of"
 * directly before this exercise's name.
 */
function blockStart(words: string[], m: Mention, floor: number): number {
  let s = m.start;
  while (s > floor && !isSep(words[s - 1]) && !/^(then|next|afterwards)$/.test(words[s - 1])) s--;
  const code = (w: string) =>
    isDigits(w) || isNumWord(w) ? "N" : /^(sets?|rounds?)$/.test(w) ? "S" : /^(x|by)$/.test(w) ? "X" :
    w === "of" ? "O" : /^(reps?|repetitions?)$/.test(w) ? "R" : /^(i|did|done|and|the|my|some|a|also|then|next|another|more)$/.test(w) ? "F" : "?";
  const re = /^F*(?:N+(?:S|X)O?(?:N+R?O?)?|N+RO?)?F*$/;
  for (let t = s; t < m.start; t++) {
    const c = words.slice(t, m.start).map(code).join("");
    if (re.test(c) && (t === s || c.includes("N"))) return t;
  }
  return m.start;
}

// ---------------------------------------------------------------------------
// 4. Tokenise a block's words

type Tok =
  | { t: "num"; v: number }
  | { t: "kw"; k: string }
  | { t: "word"; w: string };

function tokenise(ws: string[]): Tok[] {
  const toks: Tok[] = [];
  const prevTok = () => toks[toks.length - 1];
  for (let i = 0; i < ws.length; ) {
    const w = ws[i];
    const n1 = ws[i + 1] ?? "";
    const two = `${w} ${n1}`;

    if (/^(warm ups?|warming up)$/.test(two)) { toks.push({ t: "kw", k: "warmup" }); i += 2; continue; }
    if (/^(to|till|til|until) (failure|fail)$/.test(two)) { toks.push({ t: "kw", k: "failure" }); i += 2; continue; }
    if (/^(and then|after that|followed by)$/.test(two)) { toks.push({ t: "kw", k: ";" }); i += 2; continue; }
    if (two === "body weight") { toks.push({ t: "kw", k: "bw" }); i += 2; continue; }
    if (/^(same again|another one|one more)$/.test(two)) { toks.push({ t: "kw", k: "again" }); i += 2; continue; }
    if (/^(each|per) (side|arm|hand|leg|dumbbell)$/.test(two)) { i += 2; continue; }
    if (/^(a|one) plates?$/.test(two)) { toks.push({ t: "num", v: 1 }, { t: "kw", k: "plates" }); i += 2; continue; }
    if (w === "and" && n1 === "a" && ws[i + 2] === "half" && prevTok()?.t === "num") { (prevTok() as { v: number }).v += 0.5; i += 3; continue; }
    if (w === "point" && prevTok()?.t === "num" && (/^\d$/.test(n1) || n1 === "five")) {
      (prevTok() as { v: number }).v += (n1 === "five" ? 5 : Number(n1)) / 10; i += 2; continue;
    }
    // "last one", "the first one" — pronoun, not the number 1
    if (w === "one" && /^(last|first|final|the|that|this|second|third|next|each|every)$/.test(ws[i - 1] ?? "")) { i++; continue; }

    const n = readNumber(ws, i);
    if (n) { toks.push({ t: "num", v: n.v }); i += n.used; continue; }

    let k = "";
    if (/^(warmup|warmups|warm)$/.test(w)) k = "warmup";
    else if (/^(failure|failed|fail)$/.test(w)) k = "failure";
    else if (/^(then|next|afterwards|finally|lastly|;)$/.test(w)) k = ";";
    else if (w === ",") k = ",";
    else if (/^(bodyweight|bw)$/.test(w)) k = "bw";
    else if (/^(again|repeat|same)$/.test(w)) k = "again";
    else if (w === "more" && prevTok()?.t === "num") k = "more";
    else if (/^(sets?|rounds?)$/.test(w)) k = "sets";
    else if (w === "times" && prevTok()?.t === "num") k = (prevTok() as { v: number }).v <= 6 ? "sets" : "reps"; // "three times" = sets
    else if (/^(reps?|repetitions?|times)$/.test(w)) k = "reps";
    else if (/^(kg|kgs|kilo|kilos|kilogram|kilograms|k)$/.test(w)) k = "kg";
    else if (/^(lb|lbs|pound|pounds)$/.test(w)) k = "lb";
    else if (/^plates?$/.test(w)) k = "plates";
    else if (w === "s" && prevTok()?.t === "num") k = "each"; // "30s" dumbbells
    else if (/^(x|by)$/.test(w)) k = "x";
    else if (/^(at|with|using|on)$/.test(w)) k = "at";
    else if (w === "for") k = "for";
    else if (w === "of") k = "of";
    else if (/^(and|&)$/.test(w)) k = "and";
    else if (/^(all|every)$/.test(w) || (w === "each" && (isDigits(n1) || isNumWord(n1) || n1 === "for"))) k = "all";
    else if (/^(first)$/.test(w)) k = "first";
    else if (/^(last|final)$/.test(w)) k = "last";
    if (w === "twice") { toks.push({ t: "num", v: 2 }, { t: "kw", k: "sets" }); i++; continue; }
    toks.push(k ? { t: "kw", k } : { t: "word", w });
    i++;
  }
  return toks;
}

// ---------------------------------------------------------------------------
// 5. Read a clause into weights / reps / pairs / counts

interface Clause {
  count?: number;
  more?: number;
  weights: (number | null)[];
  reps: number[];
  pairs: { w: number | null; r: number }[];
  bare: number[][];
  warmup: boolean;
  failure: boolean;
  first: boolean;
  last: boolean;
  all: boolean;
  again: number;
  /** "one more at 220 for 8" — "again" before any numbers just introduces the set */
  againLead: number;
  bw: boolean;
}

const toKg = (v: number, unit: Unit) => (unit === "kg" ? v : Math.round(v * LB * 10) / 10);

/** "100 8 8 7" → weight 100, reps [8, 8, 7] (leading big numbers, trailing small). */
function splitWeightReps(vals: number[]): { w: number[]; r: number[] } | null {
  const k = vals.findIndex((v) => v <= 25);
  if (k <= 0) return null;
  const w = vals.slice(0, k);
  const r = vals.slice(k);
  return w.every((v) => v > 25) && r.every((v) => v <= 25) ? { w, r } : null;
}

function readClause(toks: Tok[], unit: Unit, issues: string[]): Clause {
  const c: Clause = { weights: [], reps: [], pairs: [], bare: [], warmup: false, failure: false, first: false, last: false, all: false, again: 0, againLead: 0, bw: false };
  const kw = (i: number) => (toks[i]?.t === "kw" ? (toks[i] as { k: string }).k : "");
  const num = (i: number) => (toks[i]?.t === "num" ? (toks[i] as { v: number }).v : null);
  type U = Unit | "each" | "plates" | null;
  const unitAt = (i: number): U => {
    const k = kw(i);
    return k === "kg" || k === "lb" || k === "each" || k === "plates" ? (k as U) : null;
  };
  const weightOf = (v: number, u: U) =>
    u === "plates" ? (unit === "kg" ? 20 + v * 40 : toKg(45 + v * 90, "lb")) : toKg(v, u === "kg" || u === "lb" ? u : unit);

  /** Read "5, 5 and 4" / "60 65 70" from i; stops before a number that starts its own "W for R" / "W x R". */
  const readList = (i: number) => {
    const vals: number[] = [];
    let j = i;
    while (num(j) != null) {
      vals.push(num(j)!);
      j++;
      if (unitAt(j) === "kg" || unitAt(j) === "lb") {
        // "60kg, 65kg and 70kg" — skip the repeated unit if the list continues
        const sep = kw(j + 1);
        if ((sep === "," || sep === "and") && num(j + 2) != null && kw(j + 3) !== "for" && kw(j + 3) !== "x") { j += 2; continue; }
        break;
      }
      const sep = kw(j);
      if ((sep === "," || sep === "and") && num(j + 1) != null) {
        const after = kw(j + 2);
        if (after === "for" || after === "x" || after === "sets" || ((unitAt(j + 2) === "kg" || unitAt(j + 2) === "lb") && kw(j + 3) === "for")) break;
        j++;
        continue;
      }
      if (num(j) != null && kw(j + 1) !== "for" && kw(j + 1) !== "x" && kw(j + 1) !== "sets" && kw(j + 1) !== "more") continue;
      break;
    }
    return { vals, next: j };
  };

  let i = 0;
  while (i < toks.length) {
    const t = toks[i];
    if (t.t === "word") { i++; continue; }
    if (t.t === "kw") {
      if (t.k === "warmup") c.warmup = true;
      else if (t.k === "failure") c.failure = true;
      else if (t.k === "first") c.first = true;
      else if (t.k === "last") c.last = true;
      else if (t.k === "all") c.all = true;
      else if (t.k === "bw") c.bw = true;
      else if (t.k === "again") {
        if (toks.slice(0, i).some((x) => x.t === "num")) c.again++;
        else c.againLead++;
      }
      else if (t.k === "x" && num(i + 1) != null && (c.pairs.length || c.reps.length) && kw(i + 2) !== "x" && kw(i + 2) !== "for") {
        c.count = num(i + 1)!; // "80 for 8 x3"
        i += 2;
        continue;
      }
      else if (t.k === "at" && num(i + 1) != null) {
        // "at 80", "with 12s", "at 80 for 8"
        const { vals, next } = readList(i + 1);
        const u = unitAt(next);
        const after = u ? next + 1 : next;
        if (kw(after) === "for" && num(after + 1) != null && vals.length === 1) {
          const r = readList(after + 1);
          for (const rv of r.vals) c.pairs.push({ w: weightOf(vals[0], u), r: rv });
          i = r.next + (kw(r.next) === "reps" ? 1 : 0);
          continue;
        }
        if (kw(next) === "reps") { c.reps.push(...vals); i = next + 1; continue; }
        c.weights.push(...vals.map((v) => weightOf(v, u)));
        i = after;
        continue;
      }
      i++;
      continue;
    }

    const { vals, next } = readList(i);
    const u = unitAt(next);
    const after = u ? next + 1 : next;
    const k = kw(after);

    // "3 sets", "3 sets of 10", "3 sets of 10 reps"
    if (kw(next) === "sets" && vals.length === 1) {
      c.count = (c.count ?? 0) + vals[0];
      let j = next + 1;
      if (kw(j) === "of") j++;
      if (num(j) != null) {
        const r = readList(j);
        const ru = unitAt(r.next);
        if (ru) { c.weights.push(...r.vals.map((v) => weightOf(v, ru))); i = r.next + 1; }
        else if (kw(r.next) === "x" || kw(r.next) === "for") { i = j; } // "3 sets 100x5" — let the pair logic read it
        else { c.reps.push(...r.vals); i = r.next + (kw(r.next) === "reps" ? 1 : 0); }
        continue;
      }
      i = j;
      continue;
    }
    if (kw(next) === "more" && vals.length === 1) { c.more = vals[0]; i = next + 1; continue; }
    if (kw(next) === "reps") {
      const split = vals.length > 1 ? splitWeightReps(vals) : null;
      if (split) { c.weights.push(...split.w.map((v) => toKg(v, unit))); c.reps.push(...split.r); }
      else c.reps.push(...vals);
      i = next + 1;
      continue;
    }

    // A x B — sets×reps ("3x8"), weight×reps ("100x5"), or reps×weight ("8 x 60kg")
    if (k === "x" && vals.length === 1 && num(after + 1) != null) {
      const A = vals[0];
      const r = readList(after + 1);
      const bu = unitAt(r.next);
      const B = r.vals;
      let end = r.next + (bu ? 1 : 0);
      if (kw(end) === "reps") end++;
      if (kw(end) === "x" && num(end + 1) != null && B.length === 1) {
        // three-part: "3x8x80" (sets×reps×weight) or "100x5x3" (weight×reps×sets)
        const C = num(end + 1)!;
        const cu = unitAt(end + 2);
        if (A > 20 || u) for (let n = 0; n < C; n++) c.pairs.push({ w: weightOf(A, u), r: B[0] });
        else { c.count = A; c.reps.push(B[0]); c.weights.push(weightOf(C, cu)); }
        i = end + 2 + (cu ? 1 : 0);
        continue;
      }
      if (!u && A <= 12 && B.length >= 2 && B[0] <= 30 && B.slice(1).every((v) => v > 25) && (bu || B.length === 2)) {
        // "3x8 80kg" → 3 sets of 8 at 80
        c.count = (c.count ?? 0) + A;
        c.reps.push(B[0]);
        c.weights.push(...B.slice(1).map((v) => weightOf(v, bu)));
      } else if (u || A > 12) for (const b of B) c.pairs.push({ w: weightOf(A, u), r: b });
      else if (bu || (B.length === 1 && B[0] > 30)) c.pairs.push({ w: weightOf(B[0], bu), r: A });
      else { c.count = (c.count ?? 0) + A; c.reps.push(...B); }
      i = end;
      continue;
    }

    // W for R  /  W for R, R, R  /  W for N sets of R
    if (k === "for" && num(after + 1) != null) {
      const r = readList(after + 1);
      const ws = vals.map((v) => weightOf(v, u));
      let end = r.next;
      if (kw(end) === "reps") end++;
      if (kw(r.next) === "sets" && r.vals.length === 1) {
        c.weights.push(...ws);
        c.count = (c.count ?? 0) + r.vals[0];
        i = r.next + 1;
        continue;
      }
      if (ws.length === 1) for (const rv of r.vals) c.pairs.push({ w: ws[0], r: rv });
      else if (r.vals.length === 1) for (const w of ws) c.pairs.push({ w, r: r.vals[0] });
      else {
        const n = Math.min(ws.length, r.vals.length);
        for (let q = 0; q < n; q++) c.pairs.push({ w: ws[q], r: r.vals[q] });
        if (ws.length !== r.vals.length) issues.push("uneven weight/rep lists");
      }
      i = end;
      continue;
    }

    if (u) { c.weights.push(...vals.map((v) => weightOf(v, u))); i = after; continue; }
    c.bare.push(vals);
    i = next;
  }
  return c;
}

const blank = (w: number | null, r: number | null): WorkoutSet => ({ weight_kg: w, reps: r, warmup: false, to_failure: false });

/** Resolve unlabelled numbers using what else the clause says. */
function resolveBare(c: Clause, unit: Unit, issues: string[]) {
  for (const vals of c.bare) {
    const hasW = c.weights.length > 0;
    const hasR = c.reps.length > 0;
    const split = splitWeightReps(vals);
    if (c.pairs.length && !hasW && !hasR && vals.every((v) => v > 25)) {
      const r = c.pairs[0].r; // "60, 65 and 70 for 8"
      c.pairs.unshift(...vals.map((v) => ({ w: toKg(v, unit), r })));
    } else if (hasR && !hasW) c.weights.push(...vals.map((v) => toKg(v, unit)));
    else if (hasW && !hasR) c.reps.push(...vals);
    else if (!hasW && !hasR) {
      if (split) { c.weights.push(...split.w.map((v) => toKg(v, unit))); c.reps.push(...split.r); }
      else if (vals.every((v) => v > 25)) {
        c.weights.push(...vals.map((v) => toKg(v, unit)));
      } else {
        c.reps.push(...vals);
        issues.push(`guessed ${vals.join(", ")} = reps`);
      }
    } else issues.push(`couldn't place ${vals.join(", ")}`);
  }
  c.bare = [];
}

function clauseSets(c: Clause, unit: Unit, issues: string[]): WorkoutSet[] {
  resolveBare(c, unit, issues);
  if (c.bw && c.weights.length === 0) c.weights.push(null);
  const sets: WorkoutSet[] = [];
  const W = c.weights;
  const R = c.reps;
  if (W.length || R.length) {
    if (W.length === R.length) W.forEach((w, q) => sets.push(blank(w, R[q])));
    else if (R.length <= 1) (W.length ? W : [null]).forEach((w) => sets.push(blank(w, R[0] ?? null)));
    else if (W.length <= 1) R.forEach((r) => sets.push(blank(W[0] ?? null, r)));
    else {
      const n = Math.min(W.length, R.length);
      for (let q = 0; q < n; q++) sets.push(blank(W[q], R[q]));
      issues.push("uneven weight/rep lists");
    }
  }
  for (const p of c.pairs) sets.push(blank(p.w, p.r));
  if (c.count != null && sets.length > 0 && sets.length < c.count) {
    if (sets.length === 1) while (sets.length < c.count) sets.push({ ...sets[0] });
    else issues.push(`said ${c.count} sets but listed ${sets.length}`);
  }
  if (c.warmup) sets.forEach((s) => (s.warmup = true));
  if (c.failure && !c.last) {
    if (c.all || sets.length === 1) sets.forEach((s) => (s.to_failure = true));
    else if (sets.length) sets[sets.length - 1].to_failure = true;
  }
  return sets;
}

// ---------------------------------------------------------------------------
// 6. Interpret one exercise block (clauses separated by "," / ";" / "then")

function splitClauses(toks: Tok[]): Tok[][] {
  const out: Tok[][] = [[]];
  toks.forEach((t, idx) => {
    if (t.t === "kw" && (t.k === ";" || t.k === ",")) {
      const prev = toks[idx - 1];
      const next = toks[idx + 1];
      const prevIsNumish = prev?.t === "num" || (prev?.t === "kw" && /^(kg|lb|each|reps)$/.test(prev.k));
      // keep "60, 65 and 70" / "100 for 5, 110 for 5" together
      if (t.k === "," && prevIsNumish && next?.t === "num" && !(prev?.t === "kw" && prev.k === "reps")) return;
      out.push([]);
    } else out[out.length - 1].push(t);
  });
  return out.filter((c) => c.length);
}

function interpretBlock(toks: Tok[], unit: Unit, name: string, issues: string[], initial: WorkoutSet[] = []): WorkoutSet[] {
  const sets: WorkoutSet[] = initial.map((s) => ({ ...s }));
  const base = sets.length;
  let declared: number | null = null;
  let pendingCount: number | null = null;
  // a trailing run of half-filled sets from earlier ("60, 65, 70kg" said before "all 8 reps")
  let prev: { start: number; end: number } | null = null;
  if (base) {
    let k = base;
    const half = (s: WorkoutSet) => s.reps == null || s.weight_kg == null;
    while (k > 0 && half(sets[k - 1])) k--;
    prev = k < base ? { start: k, end: base } : { start: base - 1, end: base };
  }

  splitClauses(toks).forEach((ct) => {
    const c = readClause(ct, unit, issues);
    const nothing = !c.weights.length && !c.reps.length && !c.pairs.length && !c.bare.length && !c.bw;

    if (nothing && c.count != null && !c.warmup) {
      const prevOne = prev && prev.end - prev.start === 1 ? sets[prev.start] : null;
      if (prevOne && prev!.end === sets.length) {
        // "100kg for 5 reps, 3 sets" → replicate that set
        while (sets.length < prev!.start + c.count) sets.push({ ...prevOne });
        prev = { start: prev!.start, end: sets.length };
        return;
      }
      if (sets.length === base && declared == null) declared = c.count;
      else pendingCount = c.count;
      return;
    }
    if (pendingCount != null && c.count == null) { c.count = pendingCount; pendingCount = null; }
    if (c.more != null) {
      const last = sets[sets.length - 1];
      c.count = c.more;
      if (last && !c.reps.length && !c.pairs.length && !c.bare.length) c.reps.push(last.reps ?? 0);
      if (last && !c.weights.length && !c.pairs.length && !c.bare.length) c.weights.push(last.weight_kg);
    }

    // pure modifiers: "same again", "last one to failure", "first was a warm-up"
    if (nothing && c.more == null) {
      for (let n = 0; n < c.again + c.againLead && sets.length; n++) sets.push({ ...sets[sets.length - 1], warmup: false });
      if (c.warmup && sets.length) (c.last ? sets[sets.length - 1] : sets[0]).warmup = true;
      if (c.failure && sets.length) {
        if (c.all) sets.forEach((s) => !s.warmup && (s.to_failure = true));
        else sets[sets.length - 1].to_failure = true;
      }
      return;
    }

    const prevSets = prev ? sets.slice(prev.start, prev.end) : [];
    const noNewW = !c.weights.length && !c.pairs.length && !c.bw;
    const noNewR = !c.reps.length && !c.pairs.length;

    // "…60, 65 and 70kg, all 8 reps" → fill missing reps on the previous clause
    if (noNewW && prevSets.length && prevSets.every((s) => s.reps == null) && (c.reps.length || c.bare.length)) {
      const R = [...c.reps, ...c.bare.flat()];
      if (prevSets.length === 1 && c.count != null && c.count > 1) {
        const base = prevSets[0];
        const repl = Array.from({ length: c.count }, () => ({ ...base, reps: R[0] }));
        sets.splice(prev!.start, 1, ...repl);
        prev = { start: prev!.start, end: prev!.start + repl.length };
      } else if (R.length === 1) prevSets.forEach((s) => (s.reps = R[0]));
      else if (R.length === prevSets.length) prevSets.forEach((s, q) => (s.reps = R[q]));
      else if (prevSets.length === 1) {
        const base = prevSets[0];
        const repl = R.map((r) => ({ ...base, reps: r }));
        sets.splice(prev!.start, 1, ...repl);
        prev = { start: prev!.start, end: prev!.start + repl.length };
      } else issues.push("couldn't match reps to sets");
      if (c.failure) sets[prev!.end - 1].to_failure = true;
      return;
    }
    // "3 sets of 8, at 80kg" → fill missing weights on the previous clause
    if (noNewR && !c.bare.length && c.weights.length && c.count == null && prevSets.length && prevSets.every((s) => s.weight_kg == null)) {
      if (c.weights.length === 1) prevSets.forEach((s) => (s.weight_kg = c.weights[0]));
      else if (c.weights.length === prevSets.length) prevSets.forEach((s, q) => (s.weight_kg = c.weights[q]));
      else issues.push("couldn't match weights to sets");
      return;
    }

    const made = clauseSets(c, unit, issues);
    const start = sets.length;
    sets.push(...made);
    prev = { start, end: sets.length };
    for (let n = 0; n < c.again && sets.length; n++) sets.push({ ...sets[sets.length - 1], warmup: false });
    if (c.failure && c.last && sets.length) sets[sets.length - 1].to_failure = true;
  });

  if (declared != null) {
    const d: number = declared + base;
    if (sets.length > base && sets.length < d) {
      const tmpl = [...sets].reverse().find((s) => !s.warmup) ?? sets[sets.length - 1];
      while (sets.length < d) sets.push({ ...tmpl, warmup: false, to_failure: false });
    } else if (sets.length > d) issues.push(`${name}: said ${declared} sets but found ${sets.length - base}`);
  }
  return sets;
}

// ---------------------------------------------------------------------------
// 7. Public entry points

interface Block { name: string; phrase: string; sets: WorkoutSet[] }

function contentful(toks: Tok[]): boolean {
  return toks.some((t) => t.t === "num" || (t.t === "kw" && /^(again|failure|warmup|bw|more)$/.test(t.k)));
}

/**
 * Core parser. With `session`, sets are appended to exercises already logged,
 * and leading numbers with no exercise name ("80 for 8", "same again") go to `current`.
 */
function parseCore(
  text: string,
  unit: Unit,
  session: Exercise[] | null,
  current: string | null
): { blocks: Block[]; issues: string[] } {
  const issues: string[] = [];
  const words = cleanText(text);
  const mentions = findMentions(words);
  const existing = (name: string) => session?.find((e) => e.exercise === name)?.sets ?? [];
  const blocks: Block[] = [];
  const touch = (b: Block) => {
    const same = blocks.find((x) => x.name === b.name);
    if (same) { same.sets = b.sets; same.phrase ||= b.phrase; } else blocks.push(b);
  };

  // words before the first named exercise belong to the current one
  const leadEnd = mentions.length ? blockStart(words, mentions[0], 0) : words.length;
  if (session && current && leadEnd > 0) {
    const toks = tokenise(words.slice(0, leadEnd));
    if (contentful(toks)) {
      const prior = blocks.find((b) => b.name === current)?.sets ?? existing(current);
      touch({ name: current, phrase: "", sets: interpretBlock(toks, unit, current, issues, prior) });
    }
  } else if (!mentions.length) {
    issues.push("no known exercise found");
  }
  if (!mentions.length) return { blocks, issues };

  for (const m of mentions) if (m.fuzzy) issues.push(`matched "${words.slice(m.start, m.end).join(" ")}" → ${m.name}`);
  const starts = mentions.map((m, k) => (k === 0 ? (session && current ? leadEnd : 0) : blockStart(words, m, mentions[k - 1].end)));

  mentions.forEach((m, k) => {
    const to = k + 1 < mentions.length ? starts[k + 1] : words.length;
    const toks = [...tokenise(words.slice(starts[k], m.start)), ...tokenise(words.slice(m.end, to))];
    const unknown = toks.filter((t): t is { t: "word"; w: string } => t.t === "word" && !FILLER.has(t.w)).map((t) => t.w);
    if (unknown.length) issues.push(`${m.name}: unrecognised "${unknown.join(" ")}"`);
    const prior = blocks.find((b) => b.name === m.name)?.sets ?? existing(m.name);
    touch({ name: m.name, phrase: words.slice(m.start, m.end).join(" "), sets: interpretBlock(toks, unit, m.name, issues, prior) });
  });
  return { blocks, issues };
}

function qualityIssues(exercises: Exercise[], issues: string[], allowEmpty: boolean) {
  for (const ex of exercises) {
    if (!ex.sets.length && !allowEmpty) issues.push(`${ex.exercise}: no sets`);
    if (ex.sets.some((s) => s.reps == null)) issues.push(`${ex.exercise}: missing reps`);
    if (!isBodyweight(ex.exercise) && ex.sets.some((s) => s.weight_kg == null)) issues.push(`${ex.exercise}: missing weight`);
    if (ex.sets.some((s) => (s.reps ?? 0) > 100 || (s.weight_kg ?? 0) > 500)) issues.push(`${ex.exercise}: implausible numbers`);
  }
}

/** One-shot parse of a whole workout description. */
export function parseWorkoutRules(text: string, unit: Unit = "kg"): RuleParseResult {
  const { blocks, issues } = parseCore(text, unit, null, null);
  const exercises = blocks.map((b) => ({ exercise: b.name, sets: b.sets }));
  qualityIssues(exercises, issues, false);
  return {
    workout: { exercises: exercises.filter((e) => e.sets.length) },
    confidence: issues.length ? "low" : "high",
    issues,
  };
}

export interface SessionUpdate {
  /** The full, updated exercise list (order preserved, new ones appended). */
  exercises: Exercise[];
  /** Exercise that new numbers will go to next. */
  current: string | null;
  /** What changed, for feedback ("Started Bench Press", "+3 sets on Squat"). */
  changes: { exercise: string; created: boolean; added: number; phrase: string }[];
  confidence: "high" | "low";
  issues: string[];
}

/**
 * Add an utterance to a live session. Never removes what's there:
 * "bench" → starts an empty Bench card; "80 for 8" → adds to the current lift;
 * "same again" / "last one to failure" → edit the current lift's last set.
 */
export function parseIntoSession(
  text: string,
  session: Exercise[],
  current: string | null,
  unit: Unit = "kg"
): SessionUpdate {
  const { blocks, issues } = parseCore(text, unit, session, current);
  const exercises = session.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s })) }));
  const changes: SessionUpdate["changes"] = [];
  let nextCurrent = current;
  for (const b of blocks) {
    const idx = exercises.findIndex((e) => e.exercise === b.name);
    const before = idx >= 0 ? exercises[idx].sets.length : 0;
    if (idx >= 0) exercises[idx] = { exercise: b.name, sets: b.sets };
    else exercises.push({ exercise: b.name, sets: b.sets });
    changes.push({ exercise: b.name, created: idx < 0, added: b.sets.length - before, phrase: b.phrase });
    nextCurrent = b.name;
  }
  qualityIssues(blocks.map((b) => ({ exercise: b.name, sets: b.sets })), issues, true);
  return { exercises, current: nextCurrent, changes, confidence: issues.length ? "low" : "high", issues };
}

/**
 * Speech recognisers return several guesses. Pick the one that reads most like
 * a workout: recognised lifts and sets score up, guesses/unknown words score down,
 * and earlier (more confident) guesses win ties.
 */
export function pickBestTranscript(
  candidates: string[],
  session: Exercise[],
  current: string | null,
  unit: Unit = "kg"
): string {
  let best = candidates[0] ?? "";
  let bestScore = -Infinity;
  candidates.forEach((c, i) => {
    const r = parseIntoSession(c, session, current, unit);
    // tie-break: explicit structure ("for", "x", "kg", "reps"…) is more likely what was said
    const structure = (c.toLowerCase().match(/\b(for|x|by|at|kg|kgs|kilos?|lbs?|reps?|sets?)\b/g) ?? []).length;
    const score =
      r.changes.reduce((n, ch) => n + 10 + Math.max(0, ch.added) * 3, 0) - r.issues.length * 2 + Math.min(structure, 3) * 0.6 - i * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  });
  return best;
}
