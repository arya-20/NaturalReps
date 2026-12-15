// Breadth: every name/alias in the catalogue resolves to its lift, the same
// number phrasings work across many lifts, and people's different names for
// the same exercise all land in one place.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseWorkoutRules } from "../src/lib/ruleParser";
import { EXERCISE_CATALOG, canonicalise } from "../src/lib/exercises";
import type { ParsedWorkout } from "../src/lib/types";

const fmt = (w: ParsedWorkout) =>
  w.exercises
    .map((e) => `${e.exercise}: ` + e.sets.map((s) => `${s.weight_kg ?? "bw"}x${s.reps ?? "?"}${s.warmup ? "w" : ""}${s.to_failure ? "f" : ""}`).join(" "))
    .join(" | ");
const r = (n: number, s: string) => Array(n).fill(s).join(" ");

// 1. Every alias → its exercise (catches collisions between lifts)
for (const ex of EXERCISE_CATALOG) {
  for (const alias of [ex.name, ...ex.aliases]) {
    test(`alias: "${alias}" → ${ex.name}`, () => {
      const res = parseWorkoutRules(`${alias} 3x10 at 40`);
      assert.equal(res.workout.exercises[0]?.exercise, ex.name);
      assert.equal(fmt(res.workout), `${ex.name}: ${r(3, "40x10")}`);
    });
  }
}

// 2. Number phrasings × lifts
const LIFTS: [string, string][] = [
  ["bench", "Barbell Bench Press"], ["squats", "Back Squat"], ["deadlift", "Deadlift"],
  ["ohp", "Overhead Press"], ["lat pulldown", "Lat Pulldown"], ["rdl", "Romanian Deadlift"],
  ["leg press", "Leg Press"], ["incline db press", "Incline Dumbbell Press"], ["cable row", "Seated Cable Row"],
  ["hip thrust", "Hip Thrust"], ["leg extension", "Leg Extension"], ["skull crushers", "Skull Crusher"],
  ["hammer curls", "Hammer Curl"], ["t bar row", "T-Bar Row"], ["hack squat", "Hack Squat"],
];
const TEMPLATES: [(x: string) => string, string][] = [
  [(x) => `${x} 3x8 at 60`, r(3, "60x8")],
  [(x) => `${x} 60 for 8, 8 and 7`, "60x8 60x8 60x7"],
  [(x) => `3 sets of 8 ${x} at 60`, r(3, "60x8")],
  [(x) => `${x} sixty kilos eight reps three sets`, r(3, "60x8")],
  [(x) => `${x} 60kg x 8`, "60x8"],
  [(x) => `${x} 60 x 8 x 3`, r(3, "60x8")],
  [(x) => `did ${x} 60 for 8 then same again`, "60x8 60x8"],
  [(x) => `${x} 60 for 8 x3`, r(3, "60x8")],
  [(x) => `${x}: 50x10, 60x8, 70x6`, "50x10 60x8 70x6"],
  [(x) => `${x} warm up 40 for 12 then 60 for 8 8 6 last set to failure`, "40x12w 60x8 60x8 60x6f"],
  [(x) => `${x} 60 70 80 for 6`, "60x6 70x6 80x6"],
  [(x) => `${x} 4 sets of 10 with 60`, r(4, "60x10")],
  [(x) => `${x} sixty for ten ten and eight`, "60x10 60x10 60x8"],
  [(x) => `${x} 60 kilos for 3 sets of 8`, r(3, "60x8")],
];
for (const [phrase, name] of LIFTS)
  for (const [tpl, sets] of TEMPLATES)
    test(`pattern: ${tpl(phrase)}`, () => assert.equal(fmt(parseWorkoutRules(tpl(phrase)).workout), `${name}: ${sets}`));

// 3. Different names people use for the same lift
const SAME_LIFT: [string, string][] = [
  ["flat bench", "Barbell Bench Press"], ["bench press", "Barbell Bench Press"], ["benching", "Barbell Bench Press"],
  ["barbell bench", "Barbell Bench Press"], ["bb bench", "Barbell Bench Press"],
  ["military press", "Overhead Press"], ["shoulder press", "Overhead Press"], ["standing press", "Overhead Press"],
  ["pulldowns", "Lat Pulldown"], ["lat pull downs", "Lat Pulldown"], ["lap pull down", "Lat Pulldown"],
  ["romanian deadlifts", "Romanian Deadlift"], ["r d l", "Romanian Deadlift"], ["rdls", "Romanian Deadlift"],
  ["stiff legged deadlift", "Stiff-Leg Deadlift"], ["sldl", "Stiff-Leg Deadlift"],
  ["hex bar deadlift", "Trap Bar Deadlift"], ["trap bar", "Trap Bar Deadlift"],
  ["seated row", "Seated Cable Row"], ["low row", "Seated Cable Row"],
  ["bent over rows", "Bent-Over Barbell Row"], ["barbell rows", "Bent-Over Barbell Row"], ["yates row", "Bent-Over Barbell Row"],
  ["one arm row", "Dumbbell Row"], ["db rows", "Dumbbell Row"], ["single arm dumbbell row", "Dumbbell Row"],
  ["chin ups", "Pull-Up"], ["pullups", "Pull-Up"], ["chinups", "Pull-Up"],
  ["side raises", "Lateral Raise"], ["lat raises", "Lateral Raise"], ["laterals", "Lateral Raise"], ["db lateral raise", "Lateral Raise"],
  ["reverse flys", "Rear Delt Fly"], ["reverse pec deck", "Rear Delt Fly"], ["rear delts", "Rear Delt Fly"],
  ["pec dec", "Pec Deck"], ["machine flys", "Pec Deck"], ["butterfly", "Pec Deck"],
  ["cable crossovers", "Cable Fly"], ["cable flyes", "Cable Fly"],
  ["db press", "Dumbbell Bench Press"], ["dumbbell bench", "Dumbbell Bench Press"],
  ["incline dumbbells", "Incline Dumbbell Press"], ["incline db", "Incline Dumbbell Press"],
  ["rope pushdowns", "Tricep Pushdown"], ["tricep push downs", "Tricep Pushdown"], ["cable pushdown", "Tricep Pushdown"],
  ["skullcrushers", "Skull Crusher"], ["skulls", "Skull Crusher"], ["lying tricep extensions", "Skull Crusher"],
  ["french press", "Overhead Tricep Extension"], ["overhead extensions", "Overhead Tricep Extension"],
  ["bicep curls", "Barbell Curl"], ["biceps curl", "Barbell Curl"],
  ["ez curls", "EZ-Bar Curl"], ["ez bar curls", "EZ-Bar Curl"],
  ["db curls", "Dumbbell Curl"], ["alternating curls", "Dumbbell Curl"],
  ["leg extensions", "Leg Extension"], ["quad extensions", "Leg Extension"],
  ["hamstring curls", "Leg Curl"], ["lying leg curls", "Leg Curl"], ["ham curls", "Leg Curl"],
  ["split squats", "Bulgarian Split Squat"], ["bulgarians", "Bulgarian Split Squat"], ["rfess", "Bulgarian Split Squat"],
  ["hip thrusts", "Hip Thrust"], ["glute thrust", "Hip Thrust"],
  ["calf raises", "Calf Raise"], ["calves", "Calf Raise"], ["seated calf raises", "Calf Raise"],
  ["farmers walks", "Farmer's Carry"], ["farmer carry", "Farmer's Carry"],
  ["press ups", "Push-Up"], ["pushups", "Push-Up"],
  ["squats", "Back Squat"], ["back squats", "Back Squat"], ["high bar squat", "Back Squat"],
  ["smith squats", "Smith Machine Squat"], ["hack squats", "Hack Squat"],
  ["abductors", "Hip Abduction"], ["adductor machine", "Hip Adduction"],
  ["face pulls", "Face Pull"], ["facepulls", "Face Pull"],
];
for (const [phrase, name] of SAME_LIFT)
  test(`same lift: "${phrase}" → ${name}`, () => assert.equal(parseWorkoutRules(`${phrase} 50 for 10`).workout.exercises[0]?.exercise, name));

// 4. Speech mis-hearings / typos (fuzzy + sound-alike)
const MISHEARD: [string, string][] = [
  ["bench pres", "Barbell Bench Press"], ["squad", "Back Squat"], ["lateral race", "Lateral Raise"],
  ["dead lifts", "Deadlift"], ["romainian deadlift", "Romanian Deadlift"], ["lat pull dawn", "Lat Pulldown"],
  ["tricep push dawns", "Tricep Pushdown"], ["skull crusher's", "Skull Crusher"], ["leg extentions", "Leg Extension"],
  ["hamer curls", "Hammer Curl"], ["preacher curles", "Preacher Curl"], ["bulgarian split squads", "Bulgarian Split Squat"],
  ["face poles", "Face Pull"], ["cable flies", "Cable Fly"], ["pec deck fly", "Pec Deck"],
  ["incline dumbell press", "Incline Dumbbell Press"], ["overhead pres", "Overhead Press"], ["hip thrusters", "Hip Thrust"],
  ["calf rays", "Calf Raise"], ["seated cable rose", "Seated Cable Row"],
];
for (const [phrase, name] of MISHEARD)
  test(`misheard: "${phrase}" → ${name}`, () => assert.equal(parseWorkoutRules(`${phrase} 50 for 10`).workout.exercises[0]?.exercise, name));

test("canonicalise maps free names to the catalogue", () => {
  assert.equal(canonicalise("flat barbell bench"), "Barbell Bench Press");
  assert.equal(canonicalise("Lat Pull-Downs"), "Lat Pulldown");
  assert.equal(canonicalise("my weird cable thing"), "My Weird Cable Thing");
});
