# NaturalReps — Project Context & Next Steps

_A working brief for the app. Keep real keys out of this file. Last updated 16 Dec 2026._

## One-line description (for non-technical readers)
**NaturalReps is a phone app where you log your gym workout by speaking or typing as you train ("bench 80 for 8", "same again"), track protein and water, and see your friends' workouts. Workout logging is understood on the phone itself, so it's instant, free and works offline. Built with TypeScript and Next.js, hosted on Vercel.**

## Where everything lives
| Thing | Location |
|---|---|
| Live app (hosting) | **Vercel** → https://natural-reps.vercel.app |
| Source code (git) | **GitHub** → https://github.com/arya-20/NaturalReps |
| Local project folder | `~/local-projects/personal/NaturalReps` (outside OneDrive) |
| Auth + database | **Firebase** → console.firebase.google.com (project `naturalreps`) |
| Firebase config (local dev) | `.env.local` → `NEXT_PUBLIC_FIREBASE_*` (template: `.env.example`) |
| Firebase config (production) | Vercel → Environment Variables → `NEXT_PUBLIC_FIREBASE_*` |
| App Check key (optional) | Vercel → `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_KEY` |
| Support email / version | `src/lib/app.ts` |
| Deploy trigger | any `git push` to `main` → Vercel auto-deploys |
| Headless screenshot tool | Microsoft Edge (`--headless=new --screenshot=`; min window width ~500px) |

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4
- **On-device parser** (`lib/ruleParser.ts`) — no AI, no network
- Firebase Auth (Google + email/password) + Cloud Firestore with persistent offline cache
- IndexedDB fallback when signed out; Recharts; Geist + Geist Mono
- Tests: Node's built-in test runner (`npm test`, 909 cases). npm can't install new dev deps here (`edgesOut` bug), hence no Vitest.

## App layout
- **Home** — greeting, week strip, volume-this-week card, today's protein + water → **Friends feed** (active-this-week avatars, workout cards, kudos 💪). Friends button (top right) opens add / invite / requests.
- **+** — starts a live session (timer). Editable workout title and start time, running volume, exercise cards with "Last time" line, voice/text dock, rest timer, undo, Finish (duration, name, notes).
- **Nutrition** — protein + water (carbs / fibre / kcal optional), quick-adds, saved "usuals", day switcher, goals.
- **Profile** — photo, @username, stats (workouts / friends / week streak), Edit / Share profile, verify-email banner; tabs **Progress** (trends chart → personal bests → nutrition history) and **Workouts** (history, edit, delete). Gear → **Settings**.
- **Settings** — account (profile, email status, change password), training (units, rest alert, voice language, log straight after speaking, keep screen on, my exercises), nutrition goals, friends & sharing, export data, sign out (confirm), delete account, privacy / terms / feedback / version.

## How the parser works
1. Clean text, turn number words into numbers ("one hundred and twenty" → 120).
2. Find exercise names: exact alias → user-learned phrase → typo-tolerant (edit distance) → sound-alike (simplified Metaphone).
3. Tag remaining words (kg, for, x, sets, warm up, failure, same again, then…).
4. Apply gym-grammar patterns ("3x8 at 80", "80 for 8, 8, 6", "60, 65, 70… all 8 reps").
5. Flag anything guessed (confidence "low") so the UI says "check the numbers".

`parseIntoSession()` adds an utterance to a live session: a lift name alone starts an empty card; bare numbers go to the current lift; "same again" / "last one to failure" edit the last set.

**Voice:** the mic transcribes live into the text box (keeps listening through pauses, stops ~2 s after you finish). The recogniser returns up to 3 hearings; `pickBestTranscript()` keeps the one that parses best. User checks the box, then taps send (or turns on "Log straight after speaking"). First mic tap per workout shows a full-screen guide with a 3 s read timer.

## Project map
```
src/
  app/page.tsx              # tabs, live session, SocialProvider, invite links (/?add=username)
  app/privacy, app/terms    # legal pages
  components/
    HomeFeed.tsx            # Home: week card + friends feed + kudos
    SessionScreen.tsx       # live session (+ VoiceTip guide)
    NutritionScreen.tsx     # nutrition tab (+ GoalsSheet)
    ProfileScreen.tsx       # profile header + Progress / Workouts tabs
    SettingsScreen.tsx      # settings page (+ DeleteAccount)
    FriendsSheet.tsx        # add / invite / requests / friend list, ClaimUsername, BottomSheet
    EditProfileSheet.tsx · AvatarCropper.tsx · Avatar.tsx · VerifyBanner.tsx
    WorkoutHistory.tsx      # saved workouts list + WeekCard (week strip, volume, today's fuel)
    EditWorkoutSheet.tsx    # edit saved workout (date/time, duration, sets…)
    WorkoutView.tsx         # read-only list + editable ExerciseCard
    ProgressCharts.tsx · NutritionHistory.tsx · ExercisePicker.tsx · BottomNav.tsx · AuthScreen.tsx · LegalPage.tsx
  lib/
    ruleParser.ts           # parser (parseWorkoutRules, parseIntoSession, pickBestTranscript)
    exercises.ts            # catalogue (~115 lifts + aliases), matching, sound-alike keys
    userVocab.ts            # custom exercises + learned phrases (localStorage)
    session.ts              # useActiveSession (persisted, undo, title, start time)
    social.ts · useSocial.tsx  # profiles, usernames, friendships, shared feed, kudos
    nutrition.ts            # useNutrition, useNutritionHistory
    stats.ts                # week summary, streaks, PRs, session titles, e1RM series
    useVoiceInput.ts        # Web Speech API: live transcript + alternatives
    firebase.ts · firestore.ts · storage.ts · useStorage.ts · auth.tsx · settings.tsx · units.ts · app.ts
test/
  ruleParser.test.ts · holdout.test.ts · session.test.ts · variations.test.ts
```

## Improving parser accuracy
- New slang / mis-hearing → add to `aliases` in `src/lib/exercises.ts` (never rename an existing `name`).
- New phrasing → add a case to `test/ruleParser.test.ts`, run `npm test`, fix.
- Users can also teach it: renaming a card learns the phrase; "Add as new exercise" creates custom lifts.
- Decided: no hard-coded "chatter" filters — the voice guide sets expectations instead.

## Data model
```ts
users/{uid}/workouts/{id}     WorkoutEntry { id, created_at, raw_text, duration_s?, title?, notes?,
                                exercises: [{ exercise, sets: [{ weight_kg, reps, warmup, to_failure }] }] }
users/{uid}/nutrition/{date}  { date: "YYYY-MM-DD", entries: [{ id, at, label?, protein_g, carbs_g, fibre_g, kcal, water_ml }] }
users/{uid}/meta/nutrition    { goals, usuals, extras }
users/{uid}/shared/{id}       workout copy without notes + kudos: uid[] — readable by accepted friends
profiles/{uid}                { username, display_name, share, created_at, photo? (≤120 KB JPEG data URL) }
usernames/{name}              { uid }
friendships/{uidA_uidB}       { members (sorted), requester, status: pending|accepted, created_at }
```
Device only (localStorage): prefs, active session, custom vocab, signed-out nutrition.

Rules (`firestore.rules`): owner-only private data; social writes need a verified email; only accepted friends read shared workouts; friends may only toggle their own kudos; field whitelists and size limits. **Publish in the Firebase console after every change.**

Weights always stored in **kg**; display converts to the chosen unit.

## Firebase setup (done — for reference)
1. Authentication → Sign-in method → enable **Email/Password** and **Google**.
2. Firestore → create (europe-west2) → publish `firestore.rules`.
3. Authentication → Settings → **Authorized domains** → add `natural-reps.vercel.app`.

## Next steps

### Do first (console steps)
1. **Publish the latest `firestore.rules`** (Firestore → Rules → paste → Publish). Needed for nutrition, friends, kudos and profile photos.
2. **Test with a second account**: request → accept → workout in feed → kudos → photo change.
3. **Revoke old OpenAI key** and delete `OPENAI_API_KEY` from Vercel.
4. **App Check**: register web app with reCAPTCHA Enterprise → Vercel `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_KEY` → redeploy → monitor → Enforce.
5. **Budget alert** if on the Blaze plan (Google Cloud → Billing → Budgets, £5).
6. Auth → Templates: check verification + password-reset email wording.
7. Change `SUPPORT_EMAIL` in `src/lib/app.ts` to a dedicated address before sharing widely (it's public on the legal pages).

### Build next
1. **Native iOS via Capacitor** — needs Xcode; Apple speech recognition with exercise-name hints, Apple Health, App Store ($99/yr).
2. Social extras: PR badges in feed, comments, back-fill older workouts when sharing is turned on, block/report.
3. Routines / templates ("repeat last Push day").

### Done
- **16 Dec:** Home = week overview + friends feed with kudos; Profile tab (photo with crop/zoom, username, stats, Progress / Workouts) and full Settings page; legal pages; email verification only gates social; voice transcribes into the box with best-of-3 hearings; full-screen voice guide; live session title, editable start time, running volume, "Last time" per lift; editable duration on finish and on saved workouts; sleeker listening state; sign-out confirm; trends above PBs.
- **15 Dec:** Volt redesign, README, iOS icons; OpenAI removed → on-device parser with fuzzy + sound-alike matching, learned phrases, custom exercises; live sessions (timers, continuous log, undo, name + notes); exercise picker by muscle group; Nutrition tab + history; Friends (usernames, requests, invites, feed); edit saved workouts; security (email verification, password reset, delete account, App Check code, strict rules); Firestore offline cache.

## Known caveats
- Web voice input depends on the browser (Safari/Chrome OK); the keyboard's dictation mic is a reliable fallback.
- Google sign-in can be unreliable in iOS home-screen mode; email login is reliable.
- Turning sharing on only shares new workouts.
