# Caption test kit

Is Gemini Live Translate good enough for a Sinhala or Tamil cooking class?

## 1. Prepare
- `.env.local` in the project root needs a line `GEMINI_API_KEY=your-key`.
- On the free tier Google can use your audio and people may review it. Use consenting
  speakers and say nothing personal.
- Check the wording in `reading-scripts.md`, then record each clip as **16-bit PCM WAV** into
  `worker/captions/samples/` (git-ignored). Use the file names in the scripts.

## 2. Run (PowerShell, from the project root)
Check a recording without sending it anywhere:

```powershell
node worker/captions/spike.mts worker/captions/samples/clean.wav --dry-run
```

Translate it. Repeat for each clip, and for each language you will demo (`--to fr`, `--to ja`):

```powershell
node --env-file=.env.local worker/captions/spike.mts worker/captions/samples/clean.wav --to en
```

Try dish-name hints on the numbers clip, and compare with a run without them:

```powershell
node --env-file=.env.local worker/captions/spike.mts worker/captions/samples/numbers.wav --to en --vocab-file worker/captions/test-kit/vocab-si.txt
```

Try a source-language hint:

```powershell
node --env-file=.env.local worker/captions/spike.mts worker/captions/samples/numbers.wav --to en --hint si-LK
```

Long class, with reconnecting:

```powershell
node --env-file=.env.local worker/captions/spike.mts worker/captions/samples/clean.wav --to en --minutes 25 --resume
```

The model may reject `--vocab-file`, `--hint` or `--resume`. That is a result too: note it.

## 3. Score
Each run saves to `worker/captions/out/<time>-<clip>-<language>/`.

- Make a copy of `score-sheet.csv` for each run, for example `score-numbers-en.csv`, and keep
  only the rows for that clip.
- **heard correctly**: compare `original.txt` with "what was said" (needs a Sinhala or Tamil reader).
- **meaning correct**: compare `translation.txt` with "expected English" (needs a reader of the
  caption language).
- **critical error**: Y if anything under "must be right" is wrong or missing.
- Copy the delay and connection figures from `summary.json` into `runs.csv`.

## 4. Pass marks
Suggested, not a product rule: agree them with the team before testing.

| Check | Pass |
|---|---|
| Critical errors | None |
| Meaning correct | At least 9 in 10 lines |
| Original transcript | Accepted by a native speaker |
| First caption | Within about 5 seconds |
| 25-minute run | No dropped audio, no failed resumes |

In a spreadsheet, with one clip per sheet: share of correct meanings is
`=COUNTIF(G:G,"Y")/(COUNTA(B:B)-1)` and critical errors are `=COUNTIF(H:H,"Y")`.

If `original.txt` is wrong, speech recognition is the weak point. If it is right and the
translation is wrong, translation is.
