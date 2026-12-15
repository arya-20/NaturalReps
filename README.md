<div align="center">

<img src="public/icon-192.png" width="72" alt="NaturalReps icon" />

# NaturalReps

**Log lifts the way you talk.**

Describe your session in plain English, or say it out loud. AI turns it into clean sets, reps and progress.

[**Live app →**](https://natural-reps.vercel.app)

![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06B6D4?logo=tailwindcss&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-412991?logo=openai&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-DD2C00?logo=firebase&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000?logo=vercel&logoColor=white)

<img src="docs/screenshot.png" alt="NaturalReps: sign in, home, log and progress screens" />

</div>

---

## How it works

> _"4 sets of lat pulldown, warm up 50kg for 10, then 60, 65 and 70 all for 8, last one to failure"_

| Set | kg | Reps | |
|:---:|:---:|:---:|:---|
| W | 50 | 10 | Warm-up |
| 1 | 60 | 8 | |
| 2 | 65 | 8 | |
| 3 | 70 | 8 | Failure |

No dropdowns, no tapping through exercise lists. Review, tweak, save.

## Features

**Logging**
- **Natural language → structured data.** Exercises, weight, reps, warm-up and to-failure flags via OpenAI structured output.
- **Voice input.** Dictate with the Web Speech API; it feeds the same parser.
- **Consistent names.** A curated catalogue (~70 lifts + aliases) and server-side canonicalisation, so "bench", "flat bench" and "BB bench" are one lift.
- **Review before saving.** Edit any set, toggle warm-up / failure, add or remove sets.

**Insights**
- **This week at a glance.** Training-day strip, weekly volume vs last week, week streak.
- **Auto-named sessions.** e.g. _Pull · Back & Biceps_, from the muscles you trained.
- **PR detection.** Sessions that beat a previous estimated 1RM get a badge.
- **Progress charts.** Estimated 1RM (Epley) or volume per lift, over 1M / 3M / 1Y / All.
- **Personal bests** and **kg / lb** (stored in kg, shown in your unit).

**Platform**
- **Accounts + sync.** Firebase Auth (Google or email) with per-user Firestore storage; IndexedDB fallback when signed out.
- **Installable.** Add to Home Screen for a full-screen, app-like experience on iOS and Android.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4, Geist + Geist Mono |
| AI | OpenAI `gpt-4o-mini`, JSON-schema structured output |
| Data | Firebase Auth, Cloud Firestore, IndexedDB |
| Charts | Recharts |
| Hosting | Vercel (auto-deploy on push to `main`) |

## Architecture

```
Client (Next.js PWA)
  │  text / voice
  ▼
/api/parse  ── rate-limit · validate · canonicalise ──►  OpenAI (structured JSON)
  │
  ▼
Editable workout ──► Firestore  users/{uid}/workouts/{id}   (signed in)
                 └─► IndexedDB                              (signed out)
                          │
                          ▼
              Home stats · PRs · Progress charts
```

The OpenAI key exists only server-side. Firestore rules restrict each user to their own documents.

## Getting started

```bash
git clone https://github.com/arya-20/NaturalReps.git
cd NaturalReps
npm install
cp .env.example .env.local   # fill in OpenAI + Firebase values
npm run dev                  # http://localhost:3000
```

You'll need:
- An [OpenAI API key](https://platform.openai.com/api-keys) with a little credit (a fraction of a cent per log).
- A [Firebase](https://console.firebase.google.com) project with **Email/Password** and **Google** sign-in enabled, a Firestore database, and the rules from [`firestore.rules`](firestore.rules) published. Add your domain under *Authentication → Settings → Authorized domains*.

## Project structure

```
src/
  app/
    page.tsx            # tab shell: Home · Log · Progress
    layout.tsx          # fonts, providers, phone-width frame
    globals.css         # design tokens ("Volt" theme)
    api/parse/route.ts  # OpenAI parse endpoint
  components/           # screens, nav, workout table, charts, icons
  lib/
    stats.ts            # week summary, streaks, PRs, session names, series
    exercises.ts        # canonical catalogue + aliases
    auth.tsx · firestore.ts · storage.ts · useStorage.ts
```

## Security

- Per-IP rate limiting (10 req/min), in memory per serverless instance. Use a shared store such as Upstash Redis for production scale.
- Input is validated and capped at 800 characters before it reaches the model.
- Global security headers: HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.

## Roadmap

- [ ] Native iOS app via Capacitor, with Apple Health integration
- [ ] Edit saved sessions
- [ ] Rest timer and routine builder
- [ ] Shared rate limiting (Upstash Redis)

---

<div align="center">
<sub>Built by <a href="https://github.com/arya-20">Arya Gurjar</a> as a portfolio project.</sub>
</div>
