# Rasa live classes: project summary and scope

Written 2 December 2026. Covers the live video, Gemini captions and recording work.

## 1. The project
Rasa teaches Sri Lankan cooking through recipes, a photo dish scanner, and paid live classes. Cooks speak Sinhala or Tamil, and learners get live captions in their own language. There are two roles, learner and cook (the "chef studio"), plus staff admin screens.

- **Stack:** Next.js 16 with the App Router, React 19, TypeScript, and Tailwind v4. Cache Components is on, so anything that reads the session or route params must sit inside `<Suspense>`.
- **Backend:** teammates built the home, recipes, scan, profile, auth, studio and admin screens on **Supabase** (auth, profiles, classes, bookings, storage). Firebase is used only for scan history.
- **Rules:** `CLAUDE.md` and `AGENTS.md` hold the design tokens and conventions. Don't add dependencies without stating a reason, don't invent product rules (leave `TODO(product)`), and commit only when asked.

## 2. Scope
Live video, Gemini transcription and translation, and recording with replay. A teammate owns payments and bookings; this work only reads the `bookings` table.

## 3. Decisions made
| Topic | Decision |
|---|---|
| Captions | `gemini-3.5-live-translate-preview`, because the transcribe-only live model does not list Sinhala or Tamil |
| Learners | Watch only, with no mic or camera (written into both rules files). The privacy policy line saying learners can turn them on is now outdated; it was left unchanged on purpose |
| Video | LiveKit: LiveKit Cloud now, a Google Cloud VM later |
| Data | Supabase for bookings and class state, not Firestore |
| Recordings | Google Cloud Storage, deleted after 7 days |
| Caption worker | A server process that listens to the cook's audio, so the Gemini key stays secret |
| Payments | Not part of this scope |

## 4. Gemini test results
- **Cost:** about $0.037 per minute per caption language, around $2.10 per language per class hour. Output audio is billed even through silence.
- **Quality:** on the recorded numbers script, the amounts, times and "don't" instructions were all right, and 15 versus 50 minutes was right too.
- **Failures:** "tuna" became potatoes, and both allergy warnings were lost, so it failed the suggested pass marks. Treat captions as unreliable for allergens and keep allergens in recipe tags.
- **Delay:** the first caption came in about 3 to 4 seconds. English chunks don't line up with the Sinhala beside them, so the two caption tracks stay separate.
- **Setup:** the SDK needs `apiVersion: "v1beta"` or it gets a 404. The key is the newer 53-character format and works.
- **Untested:** kitchen noise, mixed English words, Tamil, hints (`--hint` and `--vocab-file` were accepted but not compared), and long 25-minute runs.

## 5. What is built
**Step 0, test kit:** `worker/captions/spike.mts` streams a WAV to Gemini, and `worker/captions/test-kit/` has reading scripts, a score sheet and a vocabulary list. Recordings and outputs are git-ignored.

**Screens (from the screen-guide PDF):** the learner live page with a caption language sheet, transcript, ingredients and "Ask the chef" tabs, and the cook teaching page. Captions, questions and ingredients run on **mock data** for now.

**Step 1, real video:**
- `lib/actions/live.ts`: the join token and End class server actions.
- `lib/livekit/`: the settings and permissions (learners cannot publish; the cook can publish camera and mic only).
- `lib/services/livekit/video-room.ts`: the browser side, with waiting, ended and reconnect states, a "Tap to hear" button, and a screen wake lock.
- Tested end to end in two browser windows. The browser pane blocks cameras, so a synthetic camera and tone were used.

**Step 2, class state and access:**
- `supabase/migrations/20261202000001_set_class_live.sql`
- `lib/live-class.ts`
- `lib/services/supabase/entitlements.ts` and `lib/services/supabase/live-sessions.ts`
- **Untested:** the Supabase parts, because no Supabase project was connected.

## 6. Environment quirks
- **The PC is Windows ARM64.** Packages were installed with x64 Node at `C:\Users\kavin\tools\node-x64`, so builds and the dev server must use it:
  ```powershell
  $env:PATH = "C:\Users\kavin\tools\node-x64;$env:PATH"; npm.cmd run dev
  ```
- **No ARM64 build exists** for `@livekit/rtc-node`, which the caption worker needs, so it must run under x64 Node.
- **Docker and Redis aren't installed**, so recording can't be tested locally.
- **Dev server cache:** it sometimes goes stale after file changes. Restart it, or delete `.next\dev`.
- **Local video server:** `C:\Users\kavin\tools\livekit-1.13.11\livekit-server.exe --dev`, checked against its checksum.
- **Test sign-in:** use the `mock_role` cookie. Open the cook at `localhost` and the learner at `127.0.0.1` so the cookies stay separate.

## 7. Git state
- **Branch:** `live-class`, where the feature branch was merged as `c1a6053`. The step 2 files are uncommitted.
- **Feature branch:** `feat/live-class-screens` holds the step 1 commit `e546b8d`.
- **Leftover:** `stash@{0}` is an old stash that is no longer needed.
- **Package manager:** the repo uses `package-lock.json` (npm), although the rules files say pnpm.

## 8. Switching to LiveKit Cloud
1. Create a free project at LiveKit Cloud.
2. In `.env.local`, set `LIVEKIT_URL=wss://<project>.livekit.cloud` plus the new `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`, and keep `NEXT_PUBLIC_VIDEO_ROOM=livekit`.
3. Never paste the secret into chat or commit it. No code changes are needed, and moving to a VM later changes the same three values.

**Free plan limits:** 5,000 participant minutes a month, about 60 recording minutes, and 100 concurrent participants. These are hard caps.

**VM later:** a Google Cloud VM costs roughly $0.16 an hour (4 CPUs) to $0.32 an hour (8 CPUs) in Mumbai according to a third-party table, so confirm on Google's pricing page. It needs two hostnames on your domain pointing at the VM's static IP, with Cloudflare set to "DNS only".

## 9. What is left
1. **Recording:** start a recording of the cook on Go live, save it to a Google Cloud Storage bucket with a 7-day delete rule, and add a webhook route (`app/api/livekit/webhook/route.ts`) that saves the file and clears `is_live` when the cook disconnects.
2. **Replay:** play the recording back on `/live/[id]` after the class, behind the booking check.
3. **Caption worker:** a service that takes the cook's audio, sends it to Gemini, and publishes captions to learners. Test it with two caption languages first, and add the allergen-word hints.
4. **Questions and raise hand:** deliver learner questions to the cook, translated.
5. **Later:** a Go live button in the studio, a deploy to the VM, and the privacy policy line.

### Open product questions
- When may a cook go live?
- The live ingredient list in `content/classes.ts` differs from the ambul thiyal recipe.
- What does raise hand show the cook?
- What should the wording be for recordings and consent?
