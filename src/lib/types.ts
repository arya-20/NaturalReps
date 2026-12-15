export interface WorkoutSet {
  weight_kg: number | null;
  reps: number | null;
  warmup: boolean;
  to_failure: boolean;
}

export interface Exercise {
  exercise: string;
  sets: WorkoutSet[];
}

export interface ParsedWorkout {
  exercises: Exercise[];
}

export interface WorkoutEntry extends ParsedWorkout {
  id: string;
  created_at: string; // ISO timestamp
  raw_text: string;
  /** Session length in seconds (live sessions only). */
  duration_s?: number;
  /** Optional user-given name, e.g. "Push day". */
  title?: string;
  notes?: string;
}

/** One quick-add or food entry. Unset nutrients are 0. */
export interface NutritionEntry {
  id: string;
  at: string; // ISO time
  label?: string;
  protein_g: number;
  carbs_g: number;
  fibre_g: number;
  kcal: number;
  water_ml: number;
}

export interface NutritionGoals {
  protein_g: number;
  water_ml: number;
  carbs_g?: number;
  fibre_g?: number;
  kcal?: number;
}
