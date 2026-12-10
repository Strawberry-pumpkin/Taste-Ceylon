This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).
# Rasa

## Getting Started
Rasa ("taste" in Sinhala) is an app for learning Sri Lankan cooking. It brings recipes, a photo
dish scanner and paid live classes with Sri Lankan cooks together in one place. Cooks teach in
Sinhala or Tamil, and learners read live captions in their own language.

First, run the development server:
Built with Next.js (App Router), React, TypeScript and Tailwind CSS. Supabase handles accounts,
classes and bookings; Gemini powers the scanner and the live captions; LiveKit carries the live
video; Dodo Payments takes the money.

> Design rules, tokens, screens and conventions live in [CLAUDE.md](CLAUDE.md) (the same rules for
> other coding agents are in [AGENTS.md](AGENTS.md)). Read it before changing the UI.

## Quick start (no accounts needed)

Every service has an offline mock, so the app runs with nothing configured.

```bash
npm install
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.
Open <http://localhost:3000>. Without Supabase, you are signed in as a mock user. Pick who with the
`mock_role` cookie, or `MOCK_SESSION_ROLE` in `.env.local`: `learner`, `cook`, `moderator`,
`support` or `admin`. In the browser console:

```js
document.cookie = "mock_role=cook; path=/"
```

## Requirements

- **Node.js 24** (the caption worker runs `.mts` files directly) and **npm**. The repo uses
  `package-lock.json`, so use `npm`, not `pnpm`.
- Optional, depending on what you work on: a Supabase project, a Gemini API key, a LiveKit server
  or LiveKit Cloud project, a Dodo Payments test account, a Firebase project.

## Setup

### 1. Install and create your env file

```bash
npm install
cp .env.example .env.local        # PowerShell: Copy-Item .env.example .env.local
```

Fill in only the groups you need (see [Environment variables](#environment-variables)). Never commit
`.env.local`.

### 2. Supabase (accounts, classes, bookings)

1. Create a project at <https://supabase.com>.
2. Run the SQL files in `supabase/migrations/` in order, then `supabase/seed.sql` if you want sample
   data. The full list and the dashboard settings (auth hook, providers, redirect URLs, staff
   accounts) are in [supabase/README.md](supabase/README.md).
3. Put the project URL and publishable key in `.env.local`
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
4. For buying classes, also set `SUPABASE_SERVICE_ROLE_KEY` (server only).

### 3. Gemini (dish scanner and live captions)

Create a key in [Google AI Studio](https://aistudio.google.com) and set `GEMINI_API_KEY`.
Free-tier requests can be used by Google to improve its products, so do not send recordings of
people who have not agreed to it.

### 4. Live video (LiveKit)

Live video is a mock by default. For real video:

1. Run a LiveKit server locally: `livekit-server --dev` (install from
   <https://docs.livekit.io/home/self-hosting/local/>), or create a LiveKit Cloud project.
2. Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` and `NEXT_PUBLIC_VIDEO_ROOM=livekit`.
   Local dev values: `ws://localhost:7880`, `devkey`, `secret`.
3. Open the cook's page and the learner's page in separate browser profiles or at different
   addresses (`localhost` and `127.0.0.1`) so their sign-in cookies stay apart.

Learners only watch. Only the cook publishes camera and microphone.

### 5. Live captions worker

A small separate process joins the class room, sends the cook's audio to Gemini and publishes
the translated captions.

```bash
node --env-file=.env.local worker/captions/server.mts
```

- It listens on port 4001. The app calls it through `CAPTION_WORKER_URL`.
- Set `CAPTION_WORKER_SECRET` to the same value in the app and in the worker's `.env.local`.
- When the app is deployed, the worker must be reachable over HTTPS. A Cloudflare tunnel does this
  from a laptop, for example `cloudflared tunnel --url http://localhost:4001`. A quick tunnel gets a
  new address every restart, so update `CAPTION_WORKER_URL` on the host each time.
- The worker needs `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` and `GEMINI_API_KEY`
  pointing at the **same** LiveKit server the deployed app uses.
- To judge Gemini's quality on your own recordings first, see `worker/captions/test-kit/README.md`.

### 6. Payments (Dodo Payments, test mode)

1. In Dodo, create an API key and a **$20 monthly** Pro product (test mode).
2. Set `DODO_PAYMENTS_API_KEY` and `DODO_PRO_PRODUCT_ID`. Leave `DODO_PAYMENTS_ENVIRONMENT` empty
   (or `test_mode`) until you go live.
3. Deploy the webhook, which is the only thing that changes a plan or adds a booking:
   `supabase functions deploy dodo-webhook --no-verify-jwt`. Add its secrets and the endpoint in
   Dodo as described in [supabase/README.md](supabase/README.md). Subscribe the endpoint to
   `subscription.*`, `payment.succeeded` and `refund.succeeded`.
4. Each class gets its own Dodo product the first time someone buys it. Pro members and admins
   join any class without buying.

### 7. Firebase (scan history)

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.
Optional. Fill in the `NEXT_PUBLIC_FIREBASE_*` values from your Firebase web app. Without them, scan
history uses the mock service.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.
## Environment variables

## Learn More
Copy [.env.example](.env.example) to `.env.local`. Leave a variable empty to keep that feature on
its mock. Variables starting with `NEXT_PUBLIC_` are visible in the browser, so never put a secret in
one.

To learn more about Next.js, take a look at the following resources:
| Variable | Used for | Secret |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | no |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase public key | no |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase access (saving class products) | **yes** |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | Firebase web config for scan history | no |
| `GEMINI_API_KEY` | Dish scanner and live captions | **yes** |
| `NEXT_PUBLIC_VIDEO_ROOM` | `livekit` for real video, empty for the mock | no |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | LiveKit server and credentials | key and secret: **yes** |
| `CAPTION_WORKER_URL` | Where the app reaches the caption worker | no |
| `CAPTION_WORKER_SECRET` | Shared password between the app and the worker | **yes** |
| `DODO_PAYMENTS_API_KEY` | Dodo API key | **yes** |
| `DODO_PAYMENTS_ENVIRONMENT` | `test_mode` (default) or `live_mode` | no |
| `DODO_PRO_PRODUCT_ID` | The Pro subscription product | no |
| `DODO_PAYMENTS_WEBHOOK_KEY` | Edge Function only: set as a Supabase secret | **yes** |
| `MOCK_SESSION_ROLE` | Optional: mock user when there is no Supabase | no |
| `DISH_RECOGNIZER`, `OLLAMA_URL`, `OLLAMA_MODEL`, `GEMINI_MODEL`, `GEMINI_LIVE_MODEL` | Optional model overrides | no |
| `CAPTION_WORKER_PORT`, `CAPTION_WORKER_HOST` | Optional worker address (default `0.0.0.0:4001`) | no |

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
## Commands

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!
| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 |
| `npm run build` / `npm start` | Production build, then serve it |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check |
| `npm run i18n:translate` | Translate `messages/en.json` into the other languages (needs `GEMINI_API_KEY`) |
| `npm run i18n:check` | Fail if a language file is missing keys |

## Deploy on Vercel
Add every user-facing string to `messages/en.json`, then run the two i18n commands. Details are in
[CLAUDE.md](CLAUDE.md) under "Content and language".

## Project layout

```
app/[lang]/        pages (the language segment is hidden from URLs)
app/api/           billing and class checkout routes
components/        UI, layout and live-class components
content/           recipes, classes and policies
lib/               services (mock and real), actions, pricing, i18n
messages/          interface strings, one file per language
supabase/          migrations, seed data and the payments Edge Function
worker/captions/   the live caption worker and Gemini test kit
```

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.
## Troubleshooting

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
# Taste-Ceylon
- **Page shows an old error after switching branches:** stop the dev server, delete `.next`, start
  it again.
- **`Cannot find native binding` from the caption worker:** `@livekit/rtc-node` ships a native
  file per operating system and CPU. Reinstall with `npm install` on the machine that runs the
  worker. Windows on ARM has no build: run the worker with an x64 Node.
- **Payment goes through but the booking does not appear:** the webhook is not receiving or
  handling the event. Check that the Dodo endpoint is subscribed to `payment.succeeded`, that the
  function is redeployed, and the `outcome` column of the `billing_events` table.
- **Captions say "not connected yet" on the deployed site:** the worker is not running, is not
  reachable at `CAPTION_WORKER_URL`, or is connected to a different LiveKit server than the app.
