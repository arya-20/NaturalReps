# NaturalReps — Services & Locations

Everything this app uses and where to find it.

## Services / accounts
| Service | Purpose | Where / URL | Login / owner |
|---|---|---|---|
| **GitHub** | Source code repo | https://github.com/arya-20/NaturalReps | arya-20 |
| **Vercel** | Hosting + serverless API + deploys | https://natural-reps.vercel.app (dashboard: vercel.com) | GitHub sign-in |
| **OpenAI** | Natural-language parsing (`gpt-4o-mini`) | https://platform.openai.com | personal account + billing |
| **Firebase** | Auth (Google + email/pw) + Firestore database | https://console.firebase.google.com — project `naturalreps` | Google account (aryagurjar20@gmail.com) |

## Keys / config
| Secret | Stored where |
|---|---|
| `OPENAI_API_KEY` (production) | Vercel → Project → Settings → Environment Variables |
| `NEXT_PUBLIC_FIREBASE_*` (production) | Vercel → Environment Variables |
| Local dev (all of the above) | `.env.local` (git-ignored; template in `.env.example`) |

## Code / files
| Item | Location |
|---|---|
| Local project folder | `~/local-projects/personal/NaturalReps` (outside OneDrive) |
| Context doc | `PROJECT_CONTEXT.md` |
| README hero image | `docs/screenshot.png` |
| App icons | `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` |

## Workflow
- Edit locally → `git push` to `main` → **Vercel auto-deploys**.
- Local dev: `npm run dev` → http://localhost:3000
- Visual check: headless Microsoft Edge (`/Applications/Microsoft Edge.app`). Minimum window width is ~500px, so app screens render at the 430px frame.

## Tech stack (plain)
TypeScript · Next.js 16 · Tailwind CSS v4 · OpenAI · Firebase Auth + Firestore · IndexedDB · Recharts · Vercel · GitHub.
