// Canonical exercise catalogue. The on-device parser maps free text / speech to
// `name` values here, so a lift is always stored under one name.
//
// IMPORTANT: never rename an existing `name` — saved workouts reference it.
// Add new spellings / slang / speech mis-hearings to `aliases` instead.
// Aliases are matched after normalisation (lowercase, punctuation stripped,
// plurals singularised, "db"→"dumbbell" etc.), so you don't need every variant.

export interface CatalogExercise {
  name: string;
  muscle: string;
  aliases: string[];
  /** Usually done without added weight (missing weight is normal). */
  bodyweight?: boolean;
}

export const EXERCISE_CATALOG: CatalogExercise[] = [
  // ---- Back ----
  { name: "Lat Pulldown", muscle: "Back", aliases: ["lat pull down", "pulldown", "pull down", "lats pulldown", "lap pulldown", "lat pool down", "cable pulldown"] },
  { name: "Wide-Grip Lat Pulldown", muscle: "Back", aliases: ["wide grip pulldown", "wide lat pulldown", "wide grip lat pull down"] },
  { name: "Close-Grip Lat Pulldown", muscle: "Back", aliases: ["close grip pulldown", "v bar pulldown", "close grip lat pull down", "neutral grip pulldown"] },
  { name: "Single-Arm Lat Pulldown", muscle: "Back", aliases: ["one arm pulldown", "single arm pulldown", "unilateral pulldown"] },
  { name: "Pull-Up", muscle: "Back", bodyweight: true, aliases: ["pull up", "pullup", "chin up", "chinup", "chin", "weighted pull up", "weighted chin up", "full up", "pull-ups"] },
  { name: "Assisted Pull-Up", muscle: "Back", aliases: ["assisted pull up", "assisted chin up", "machine assisted pull up"] },
  { name: "Seated Cable Row", muscle: "Back", aliases: ["cable row", "seated row", "low row", "cable seated row", "seated cable rows"] },
  { name: "Bent-Over Barbell Row", muscle: "Back", aliases: ["row", "barbell row", "bent over row", "bent row", "bent over barbell row", "yates row", "underhand row"] },
  { name: "Pendlay Row", muscle: "Back", aliases: ["pendlay"] },
  { name: "Dumbbell Row", muscle: "Back", aliases: ["one arm row", "single arm row", "one arm dumbbell row", "single arm dumbbell row", "kroc row", "bench row"] },
  { name: "T-Bar Row", muscle: "Back", aliases: ["tbar row", "t bar row", "landmine row", "tea bar row"] },
  { name: "Chest-Supported Row", muscle: "Back", aliases: ["chest supported row", "machine row", "seal row", "incline row", "chest supported dumbbell row"] },
  { name: "Meadows Row", muscle: "Back", aliases: ["meadow row"] },
  { name: "Inverted Row", muscle: "Back", bodyweight: true, aliases: ["bodyweight row", "australian pull up", "ring row"] },
  { name: "Straight-Arm Pulldown", muscle: "Back", aliases: ["straight arm pulldown", "straight arm pushdown", "lat prayer", "pullover cable"] },
  { name: "Dumbbell Pullover", muscle: "Back", aliases: ["pullover", "db pullover"] },
  { name: "Face Pull", muscle: "Back", aliases: ["facepull", "rope face pull", "face pole"] },
  { name: "Deadlift", muscle: "Back", aliases: ["conventional deadlift", "dead lift", "deads", "deadlifts", "conventional", "dead", "pulled", "deadlifted"] },
  { name: "Romanian Deadlift", muscle: "Hamstrings", aliases: ["rdl", "romanian dead lift", "romanian", "barbell rdl", "dumbbell rdl", "r d l"] },
  { name: "Stiff-Leg Deadlift", muscle: "Hamstrings", aliases: ["stiff leg deadlift", "sldl", "stiff legged deadlift", "straight leg deadlift"] },
  { name: "Sumo Deadlift", muscle: "Back", aliases: ["sumo dead lift", "sumo"] },
  { name: "Trap Bar Deadlift", muscle: "Back", aliases: ["hex bar deadlift", "trap bar", "hex bar", "trap bar dead"] },
  { name: "Rack Pull", muscle: "Back", aliases: ["block pull"] },
  { name: "Good Morning", muscle: "Hamstrings", aliases: ["good mornings"] },
  { name: "Hyperextension", muscle: "Back", aliases: ["back extension", "hyper extension", "roman chair"] },

  // ---- Chest ----
  { name: "Barbell Bench Press", muscle: "Chest", aliases: ["bench press", "bench", "flat bench", "barbell bench", "flat barbell bench", "flat bench press", "benching", "benched", "bench pressed", "paused bench", "bench chest"] },
  { name: "Incline Barbell Bench Press", muscle: "Chest", aliases: ["incline bench", "incline bench press", "incline barbell bench", "incline barbell press", "incline press", "incline barbell"] },
  { name: "Decline Barbell Bench Press", muscle: "Chest", aliases: ["decline bench", "decline bench press", "decline press"] },
  { name: "Dumbbell Bench Press", muscle: "Chest", aliases: ["dumbbell press", "flat dumbbell press", "dumbbell bench", "flat dumbbell bench", "dumbbell chest press"] },
  { name: "Incline Dumbbell Press", muscle: "Chest", aliases: ["incline dumbbell bench", "incline dumbbell", "incline dumbbell bench press", "incline dumbbells"] },
  { name: "Smith Machine Bench Press", muscle: "Chest", aliases: ["smith bench", "smith machine bench", "smith press", "smith machine press"] },
  { name: "Incline Smith Machine Press", muscle: "Chest", aliases: ["incline smith", "incline smith press", "incline smith bench", "smith incline"] },
  { name: "Dumbbell Fly", muscle: "Chest", aliases: ["dumbbell flye", "fly", "flye", "chest fly", "flat fly", "dumbbell flies"] },
  { name: "Cable Fly", muscle: "Chest", aliases: ["cable flye", "cable crossover", "crossover", "cable chest fly", "low to high fly", "high to low fly"] },
  { name: "Pec Deck", muscle: "Chest", aliases: ["pec deck fly", "machine fly", "pec dec", "pec fly", "peck deck", "butterfly"] },
  { name: "Push-Up", muscle: "Chest", bodyweight: true, aliases: ["push up", "pushup", "press up", "pressup"] },
  { name: "Chest Dip", muscle: "Chest", bodyweight: true, aliases: ["dip", "chest dips", "weighted dip", "parallel bar dip"] },
  { name: "Machine Chest Press", muscle: "Chest", aliases: ["chest press", "machine press", "hammer strength press", "seated chest press", "chest press machine"] },

  // ---- Shoulders ----
  { name: "Overhead Press", muscle: "Shoulders", aliases: ["ohp", "military press", "shoulder press", "standing press", "barbell shoulder press", "barbell overhead press", "o h p", "overhead"] },
  { name: "Seated Dumbbell Shoulder Press", muscle: "Shoulders", aliases: ["dumbbell shoulder press", "seated dumbbell press", "dumbbell overhead press", "seated shoulder press"] },
  { name: "Machine Shoulder Press", muscle: "Shoulders", aliases: ["shoulder press machine", "machine overhead press", "seated machine press"] },
  { name: "Landmine Press", muscle: "Shoulders", aliases: ["landmine", "single arm landmine press"] },
  { name: "Push Press", muscle: "Shoulders", aliases: [] },
  { name: "Arnold Press", muscle: "Shoulders", aliases: ["arnold", "arnolds"] },
  { name: "Lateral Raise", muscle: "Shoulders", aliases: ["side raise", "lat raise", "dumbbell lateral raise", "side lateral raise", "laterals", "lateral", "side delt raise", "lateral race", "lateral rays"] },
  { name: "Cable Lateral Raise", muscle: "Shoulders", aliases: ["cable side raise", "cable lat raise", "cable lateral"] },
  { name: "Machine Lateral Raise", muscle: "Shoulders", aliases: ["lateral raise machine", "machine lateral"] },
  { name: "Front Raise", muscle: "Shoulders", aliases: ["front delt raise", "plate front raise"] },
  { name: "Rear Delt Fly", muscle: "Shoulders", aliases: ["reverse fly", "rear delt raise", "rear delt flye", "reverse pec deck", "rear delt", "rear delts", "reverse flye", "rear fly"] },
  { name: "Upright Row", muscle: "Shoulders", aliases: ["upright"] },
  { name: "Shrug", muscle: "Shoulders", aliases: ["barbell shrug", "dumbbell shrug", "trap shrug"] },

  // ---- Biceps ----
  { name: "Barbell Curl", muscle: "Biceps", aliases: ["bicep curl", "biceps curl", "barbell bicep curl", "straight bar curl", "curl"] },
  { name: "EZ-Bar Curl", muscle: "Biceps", aliases: ["ez bar curl", "ez curl", "easy bar curl", "e z bar curl"] },
  { name: "Dumbbell Curl", muscle: "Biceps", aliases: ["alternating curl", "dumbbell bicep curl", "alternating dumbbell curl"] },
  { name: "Hammer Curl", muscle: "Biceps", aliases: ["hammer", "hammers", "rope hammer curl", "cross body hammer curl"] },
  { name: "Preacher Curl", muscle: "Biceps", aliases: ["ez bar preacher curl", "preacher", "machine preacher curl", "dumbbell preacher curl"] },
  { name: "Incline Dumbbell Curl", muscle: "Biceps", aliases: ["incline curl", "incline bicep curl"] },
  { name: "Cable Curl", muscle: "Biceps", aliases: ["cable bicep curl", "bayesian curl", "rope curl"] },
  { name: "Spider Curl", muscle: "Biceps", aliases: ["spider"] },
  { name: "Concentration Curl", muscle: "Biceps", aliases: ["concentration"] },

  // ---- Triceps ----
  { name: "Tricep Pushdown", muscle: "Triceps", aliases: ["triceps pushdown", "cable pushdown", "rope pushdown", "pushdown", "tricep push down", "push down", "rope push down", "tricep rope", "triceps rope", "bar pushdown", "v bar pushdown"] },
  { name: "Overhead Tricep Extension", muscle: "Triceps", aliases: ["overhead extension", "tricep extension", "french press", "overhead triceps extension", "overhead cable extension", "cable overhead extension", "overhead rope extension"] },
  { name: "Skull Crusher", muscle: "Triceps", aliases: ["skullcrusher", "lying tricep extension", "ez bar skull crusher", "skulls", "skull"] },
  { name: "Close-Grip Bench Press", muscle: "Triceps", aliases: ["close grip bench", "cgbp", "close grip"] },
  { name: "JM Press", muscle: "Triceps", aliases: ["j m press"] },
  { name: "Tricep Dip", muscle: "Triceps", bodyweight: true, aliases: ["bench dip", "triceps dip", "tricep dips machine", "dip machine"] },
  { name: "Tricep Kickback", muscle: "Triceps", aliases: ["kickback", "cable kickback", "dumbbell kickback"] },

  // ---- Forearms ----
  { name: "Wrist Curl", muscle: "Forearms", aliases: ["wrist curls", "forearm curl", "reverse wrist curl"] },
  { name: "Reverse Curl", muscle: "Forearms", aliases: ["reverse grip curl", "reverse barbell curl"] },
  { name: "Farmer's Carry", muscle: "Forearms", aliases: ["farmers walk", "farmers carry", "farmer walk", "farmer carry", "farmers"] },

  // ---- Legs ----
  { name: "Back Squat", muscle: "Quads", aliases: ["squat", "squatted", "barbell squat", "high bar squat", "low bar squat", "back squats", "squad", "squats"] },
  { name: "Front Squat", muscle: "Quads", aliases: ["front squad"] },
  { name: "Zercher Squat", muscle: "Quads", aliases: ["zercher"] },
  { name: "Box Squat", muscle: "Quads", aliases: [] },
  { name: "Pause Squat", muscle: "Quads", aliases: ["paused squat"] },
  { name: "Hack Squat", muscle: "Quads", aliases: ["machine hack squat", "hack", "hack squad", "reverse hack squat"] },
  { name: "Smith Machine Squat", muscle: "Quads", aliases: ["smith squat", "smith machine squat"] },
  { name: "Pendulum Squat", muscle: "Quads", aliases: ["pendulum"] },
  { name: "Belt Squat", muscle: "Quads", aliases: [] },
  { name: "Leg Press", muscle: "Quads", aliases: ["leg press machine", "legpress", "single leg press"] },
  { name: "Leg Extension", muscle: "Quads", aliases: ["quad extension", "leg extensions", "leg ext", "extensions", "quad extensions"] },
  { name: "Leg Curl", muscle: "Hamstrings", aliases: ["hamstring curl", "lying leg curl", "seated leg curl", "ham curl", "hamstring curls", "lying hamstring curl", "seated hamstring curl"] },
  { name: "Nordic Curl", muscle: "Hamstrings", bodyweight: true, aliases: ["nordic", "nordics", "nordic hamstring curl"] },
  { name: "Walking Lunge", muscle: "Quads", aliases: ["lunge", "walking lunges", "dumbbell lunge", "reverse lunge", "forward lunge", "barbell lunge"] },
  { name: "Bulgarian Split Squat", muscle: "Quads", aliases: ["split squat", "rear foot elevated split squat", "bulgarian", "bulgarians", "bss", "rfess"] },
  { name: "Step-Up", muscle: "Quads", aliases: ["step up", "box step up", "dumbbell step up"] },
  { name: "Goblet Squat", muscle: "Quads", aliases: ["goblet"] },
  { name: "Calf Raise", muscle: "Calves", aliases: ["standing calf raise", "seated calf raise", "calves", "calf", "calf press", "calf raises machine", "donkey calf raise"] },
  { name: "Hip Thrust", muscle: "Glutes", aliases: ["barbell hip thrust", "hip thruster", "glute thrust", "machine hip thrust"] },
  { name: "Glute Bridge", muscle: "Glutes", aliases: ["bridge", "barbell glute bridge"] },
  { name: "Hip Abduction", muscle: "Glutes", aliases: ["abduction", "abductor", "abductors", "hip abductor", "outer thigh"] },
  { name: "Hip Adduction", muscle: "Quads", aliases: ["adduction", "adductor", "adductors", "hip adductor", "inner thigh"] },
  { name: "Cable Glute Kickback", muscle: "Glutes", aliases: ["glute kickback", "cable kickback glute"] },

  // ---- Core ----
  { name: "Plank", muscle: "Core", bodyweight: true, aliases: ["front plank", "side plank"] },
  { name: "Hanging Leg Raise", muscle: "Core", bodyweight: true, aliases: ["leg raise", "hanging knee raise", "knee raise", "captain chair"] },
  { name: "Cable Crunch", muscle: "Core", aliases: ["rope crunch", "kneeling cable crunch"] },
  { name: "Crunch", muscle: "Core", bodyweight: true, aliases: ["sit up", "situp", "ab crunch", "machine crunch", "decline crunch"] },
  { name: "Russian Twist", muscle: "Core", aliases: ["twist"] },
  { name: "Ab Wheel Rollout", muscle: "Core", bodyweight: true, aliases: ["ab wheel", "ab rollout", "rollout", "ab roller"] },
  { name: "Pallof Press", muscle: "Core", aliases: ["pallof", "paloff press"] },
];

// Flat list of canonical names (pickers, search).
export const CANONICAL_NAMES: string[] = EXERCISE_CATALOG.map((e) => e.name);

const BY_NAME = new Map(EXERCISE_CATALOG.map((e) => [e.name, e]));

export function muscleFor(name: string): string {
  return BY_NAME.get(name)?.muscle ?? USER_EXERCISES.get(name)?.muscle ?? "Other";
}

export function isBodyweight(name: string): boolean {
  return !!(BY_NAME.get(name)?.bodyweight ?? USER_EXERCISES.get(name)?.bodyweight);
}

// ---------------------------------------------------------------------------
// Per-user additions (custom exercises + learned phrases), loaded from the
// device by lib/userVocab.ts. Checked before the built-in catalogue.

const USER_EXERCISES = new Map<string, CatalogExercise>();
/** normalised phrase → exercise name (learned from the user's corrections). */
export const USER_ALIASES = new Map<string, string>();

export function setUserVocabulary(custom: CatalogExercise[], learned: Record<string, string>) {
  USER_EXERCISES.clear();
  USER_ALIASES.clear();
  for (const ex of custom) {
    USER_EXERCISES.set(ex.name, ex);
    USER_ALIASES.set(norm(ex.name), ex.name);
    for (const a of ex.aliases) USER_ALIASES.set(norm(a), ex.name);
  }
  for (const [phrase, name] of Object.entries(learned)) USER_ALIASES.set(norm(phrase), name);
}

/** Every selectable exercise name: built-in + the user's custom ones. */
export function allExerciseNames(): string[] {
  return [...CANONICAL_NAMES, ...[...USER_EXERCISES.keys()].filter((n) => !BY_NAME.has(n))];
}

// ---------------------------------------------------------------------------
// Normalisation shared by the matcher and the rule-based parser.

/** Word-level rewrites applied before matching (abbreviations, spellings). */
const WORD_MAP: Record<string, string> = {
  db: "dumbbell", dbs: "dumbbell", dumbell: "dumbbell", dumbel: "dumbbell", dumbells: "dumbbell",
  bb: "barbell", bar: "bar", kb: "kettlebell",
  ez: "ez", "e-z": "ez",
  pulldowns: "pulldown", pushdowns: "pushdown",
  tri: "tricep", tris: "tricep", triceps: "tricep", bi: "bicep", bis: "bicep", biceps: "bicep",
  delts: "delt", lats: "lat", hammies: "hamstring", hams: "hamstring", quads: "quad", glutes: "glute",
  flies: "fly", flyes: "fly", flys: "fly",
  presses: "press", raises: "raise", rows: "row", curls: "curl", squats: "squat", lunges: "lunge",
  deadlifts: "deadlift", extensions: "extension", crunches: "crunch", dips: "dip",
  shrugs: "shrug", thrusts: "thrust", bridges: "bridge", kickbacks: "kickback", pullovers: "pullover",
  pullups: "pullup", chinups: "chinup", pushups: "pushup", situps: "situp", rollouts: "rollout",
  planks: "plank", twists: "twist", stepups: "stepup", "step-ups": "step up",
  laterals: "laterals",
};

export function normaliseWords(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => WORD_MAP[w] ?? w);
}

const norm = (s: string) => normaliseWords(s).join(" ");

/** Apply the abbreviation/plural rewrites to a single (already lowercased) word. */
export const WORD_MAP_LOOKUP = (w: string): string => WORD_MAP[w] ?? w;

/** Normalised alias (and canonical name) → canonical name. */
export const ALIAS_MAP: Map<string, string> = (() => {
  const map = new Map<string, string>();
  const add = (k: string, v: string) => {
    if (!k) return;
    if (!map.has(k)) map.set(k, v);
    // also index the de-hyphenated / joined form ("pull up" ↔ "pullup")
    const joined = k.replace(/ /g, "");
    if (joined !== k && !map.has(joined)) map.set(joined, v);
  };
  for (const ex of EXERCISE_CATALOG) add(norm(ex.name), ex.name);
  for (const ex of EXERCISE_CATALOG) for (const a of ex.aliases) add(norm(a), ex.name);
  return map;
})();

/** Longest alias length in words (bounds the n-gram search). */
export const MAX_ALIAS_WORDS = Math.max(...[...ALIAS_MAP.keys()].map((k) => k.split(" ").length));

// ---------------------------------------------------------------------------
// Sound-alike matching for speech mis-hearings ("squad" → squat, "lateral race"
// → lateral raise). A simplified Metaphone: spell each word the way it sounds,
// drop vowels after the first letter, and merge voiced/unvoiced pairs.

export function soundKey(phrase: string): string {
  return phrase
    .split(" ")
    .map((w) => {
      let s = w.replace(/[^a-z]/g, "");
      if (!s) return "";
      s = s
        .replace(/^kn|^gn|^pn|^wr/, (m) => m[1])
        .replace(/ph/g, "f").replace(/ck/g, "k").replace(/sch/g, "sk").replace(/tch/g, "x")
        .replace(/sh|ch/g, "x").replace(/th/g, "0").replace(/gh(?![aeiou])/g, "")
        .replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/q/g, "k").replace(/x/g, "ks")
        .replace(/dg/g, "j").replace(/g(?=[eiy])/g, "j")
        .replace(/z/g, "s").replace(/d/g, "t").replace(/b/g, "p").replace(/v/g, "f").replace(/g/g, "k")
        .replace(/([^aeiou])h/g, "$1").replace(/w(?![aeiou])|y(?![aeiou])/g, "");
      const first = s[0];
      const rest = s.slice(1).replace(/[aeiouhwy]/g, "");
      return ((/[aeiou]/.test(first) ? "a" : first) + rest).replace(/(.)\1+/g, "$1");
    })
    .filter(Boolean)
    .join(" ");
}

const SOUND_MAP: Map<string, string> = (() => {
  const map = new Map<string, string | null>();
  for (const [alias, name] of ALIAS_MAP) {
    if (alias.replace(/ /g, "").length < 5) continue; // short words collide too easily
    const k = soundKey(alias);
    if (k.replace(/ /g, "").length < 3) continue;
    const prev = map.get(k);
    map.set(k, prev === undefined || prev === name ? name : null); // null = ambiguous
  }
  return new Map([...map].filter((e): e is [string, string] => e[1] !== null));
})();

/** Exercise whose name *sounds* like the phrase, if unambiguous. */
export function soundAlike(phrase: string): string | undefined {
  if (phrase.replace(/ /g, "").length < 5) return undefined;
  return SOUND_MAP.get(soundKey(phrase));
}

/** Damerau-free Levenshtein distance (small strings only). */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/** Closest alias by edit distance, if it's close enough to be a typo / mis-hearing. */
export function fuzzyAlias(phrase: string): { name: string; distance: number } | null {
  if (phrase.length < 4) return null;
  const maxDist = phrase.length <= 6 ? 1 : phrase.length <= 12 ? 2 : 3;
  let best: { name: string; distance: number } | null = null;
  for (const [alias, name] of ALIAS_MAP) {
    if (Math.abs(alias.length - phrase.length) > maxDist) continue;
    const d = editDistance(alias, phrase);
    if (d <= maxDist && (!best || d < best.distance)) best = { name, distance: d };
  }
  return best;
}

/**
 * Best-effort canonicalisation of an exercise name to a catalogue entry.
 * Returns the canonical name on a confident match, else the title-cased input
 * so novel exercises still work.
 */
export function canonicalise(input: string): string {
  const n = norm(input);
  const exact = USER_ALIASES.get(n) ?? ALIAS_MAP.get(n) ?? ALIAS_MAP.get(n.replace(/ /g, ""));
  if (exact) return exact;
  const fuzzy = fuzzyAlias(n);
  if (fuzzy) return fuzzy.name;
  const sound = soundAlike(n);
  if (sound) return sound;
  // longest contained alias (e.g. "paused flat bench press" → bench press)
  let best = "";
  for (const key of ALIAS_MAP.keys())
    if (key.length > best.length && (` ${n} `).includes(` ${key} `)) best = key;
  if (best) return ALIAS_MAP.get(best)!;
  return input
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}
