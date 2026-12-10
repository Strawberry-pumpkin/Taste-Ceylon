<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md: Rasa

Instructions for any AI coding agent (Codex, Cursor, Copilot, Gemini, Claude and others) working
in this repository. Read the whole file before changing code. CLAUDE.md holds the same rules plus
Claude Code specifics; when you change a rule, change it in both files.

## How to work here
- Start from the phone layout. Every change must look right at 393 × 852 before you touch the
  desktop (`desk:`) styles.
- Small, focused changes: one screen or one component per change, with its tests.
- Reuse components in `components/ui` before writing new markup; extend them with props.
- Run the commands in "Definition of done" before you say a task is finished, and report the
  results honestly, including anything you could not run.
- Do not invent product rules (prices, fees, refund terms, languages). If something is missing,
  leave a `TODO(product):` comment and say so in your summary.
- Never commit secrets, `.env*` files or real customer data.

## Product
Rasa ("taste" in Sinhala) teaches Sri Lankan cooking: recipes, a photo dish scanner, and paid
live classes with Sri Lankan cooks whose speech is translated live into the learner's language.
Two roles: **learner** and **cook** (chef studio). The approved prototype is the source of truth
for look and behaviour: https://claude.ai/artifact/TSvqaXMothjQGBA8BE5b4D

## Stack and commands
- Next.js (App Router) + React + TypeScript (strict) + Tailwind CSS. Package manager: pnpm.
- `pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm typecheck` (tsc --noEmit)
- `pnpm test` (Vitest + Testing Library) · `pnpm test:e2e` (Playwright, phone + desktop projects)
- Server Components by default; add `"use client"` only for interactive leaves.
- Cache Components is on: anything that reads the session, `cookies()`, `params` or `searchParams` must
  render inside `<Suspense>` (see `components/auth/RequireSession.tsx`), never at a layout's top level.
  Locally, pick the mock user with a `mock_role` cookie or `MOCK_SESSION_ROLE` (learner, cook, moderator,
  support, admin).
- Live video is mock by default. For real video run `livekit-server --dev` and set `LIVEKIT_URL`,
  `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` and `NEXT_PUBLIC_VIDEO_ROOM=livekit` in `.env.local`
  (dev values: `ws://localhost:7880`, `devkey`, `secret`).
- No new dependency without a clear reason stated in the PR.

## Structure
```
app/[lang]/               hidden interface-language segment (see Content and language); the root
                          layout, not-found and every page live under it
app/[lang]/(learner)/     page.tsx (Home), recipes/, recipes/[slug]/, scan/, classes/,
                          classes/[id]/, checkout/, bookings/[id]/, live/[id]/, profile/
app/[lang]/(auth)/        login/, signup/, verify/, reset/, staff/login/   (no staff sign-up)
app/[lang]/(cook)/studio/ page.tsx, new/, live/[id]/, classes/[id]/edit/, earnings/, profile/
app/[lang]/about/  app/[lang]/legal/[slug]/  app/[lang]/admin/[section]/   (staff only, role-gated)
app/auth/callback, app/icons, manifest, apple-icon: route handlers and metadata, outside [lang]
messages/                 en.json (source) + one generated file per interface language
lib/i18n/                 config (languages), server (getMessages), client (useMessages), format
components/ui/            Button, Chip, Tag, Card, IconButton, Segmented, Stepper, Sheet, Toast
components/layout/        TopNav, TabBar, Header, Footer, PageShell
components/auth/          RequireSession (every sign-in and role check)
components/               DishCard, ClassCard, SpiceMeter, IngredientRow, StepRow, CaptionBar
lib/services/             interfaces + mock/ implementations (see Services)
lib/tokens.ts             token values for JS (charts, canvas); CSS reads app/globals.css
content/                  recipes, classes, policies (typed data, later from the API)
public/img/               dish photos, `<slug>.jpg`, square, min 1200 px
```

## Design tokens
Defined once as CSS variables in `app/globals.css` and mapped to Tailwind v4 utilities with `@theme`
in the same file (there is no `tailwind.config.ts`).
Never hard-code a hex value or pixel size in a component; add a token instead.

| Token | Value | Use |
|---|---|---|
| `--leaf` | #1F4A2A | Primary: main buttons, active nav, headers, links, logo |
| `--leaf-deep` | #15351E | Pressed primary, dark panels |
| `--leaf-done` | #2F6A37 | Ticked ingredients, finished steps, success |
| `--cinnamon` | #A24D1C | Accent: ONLY pay, book, join and scan actions (exceptions on About: the "West" region tag and Rasa's share in the fee bar) |
| `--sand` | #F6F2EA | Page background (light only, no dark theme) |
| `--card` | #FFFFFF | Cards, sheets, inputs |
| `--ink` | #17261B | Body and heading text |
| `--mute` | #5C6864 | Secondary text, inactive nav (≥ 4.8:1 on sand, card and chip) |
| `--line` | #E6DFD3 | Hairlines, card and input borders |
| `--chip` | #EFE9DF | Tags, segmented track, quiet fills |
| `--avatar` | #E7DDCD | Initials avatars |
| `--alert` | #C8402A | LIVE badge, leave call, errors |
| `--footer` | #142B19 | Footer band |
| `--live-bg` | #0D150F | Live class screen |
| `--tab-idle` | #66706B | Not used by the glass TabBar (idle items are `--ink` so they stay ≥ 4.5:1 over photos) |

Text on `--leaf`, `--cinnamon`, `--footer`: #FFFFFF; secondary #D3E6D1. Tints (`--amber` #C47417/#FCF1E2, `--blue` #2D4677/#E8EDF7, `--plum` #7A2F57/#F6E9F0, `--red-tint` #FCEDE9, `--turmeric` #DDAE45) are for admin priority and About accents only; always pair a colour with an icon and a word.

**Type.** Nunito (400/500/600/700) for all UI; Noto Sans Sinhala and Noto Sans Tamil (500/700)
for local script; load with `next/font`. Headings 700, labels and buttons 600, body 400.
| Role | Phone | Desktop (≥900) | Line height · tracking |
|---|---|---|---|
| display (home hero) | 30 | 54 | 1.1 · -0.035em |
| h1 (page title) | 30 | 40 | 1.1 · -0.03em |
| h2 (section) | 19 | 19 | 1.25 · -0.02em |
| body | 16 | 16 | 1.5 |
| small | 14 | 14 | 1.45 |
| caption / meta | 13 | 13 | 1.4 (minimum size anywhere) |
| tab label | 11 | n/a | 600 weight |

**Spacing** (4-pt): s1 4 · s2 8 · s3 12 · s4 16 · s5 24 · s6 32 · s7 48 · s8 56. Gutter 16 (phones); max 1200.
**Radius: squircle corners.** Every rounded corner (cards, photos, buttons, inputs, sheets, tags,
heroes, panels) uses `corner-shape: squircle` where supported (Chromium 139+). Safari and Firefox
ignore it and get plain round corners at the base sizes. Pills and circles always stay round.
| Token | Base | Squircle | Use |
|---|---|---|---|
| `--r-tag` | 6 | 10 | Tags, checkboxes |
| `--r-s` | 8 | 13 | Live badges, step timers, segmented thumb |
| `--r-1` | 10 | 16 | Inputs, small buttons, toasts, caption bar |
| `--r-btn` | 12 | 18 | 52 px buttons, segmented track, icon tiles |
| `--r-2` | 14 | 22 | Cards, dish and class photos, scan card |
| `--r-3` | 20 | 32 | Heroes, sheets, large media, map panel |
| `full` | 9999 / 50% | round | Chips, nav pill, avatars, round icon buttons, radios |
```css
/* app/globals.css */
:root { --r-tag:6px; --r-s:8px; --r-1:10px; --r-btn:12px; --r-2:14px; --r-3:20px; }
@supports (corner-shape: squircle) {
  :root { --r-tag:10px; --r-s:13px; --r-1:16px; --r-btn:18px; --r-2:22px; --r-3:32px; }
  *, *::before, *::after { corner-shape: squircle; }
  .rounded-full { corner-shape: round; }   /* pills and circles stay round */
}
```
**Elevation:** card `0 1px 2px rgb(20 40 24 / .04)`; floating nav
`0 10px 30px -12px rgb(20 40 24 / .25), 0 2px 6px rgb(20 40 24 / .05)`; tab bar `shadow-tab`
(lift + inner glass highlights); raised Scan button `shadow-scan`; no other shadows.
**Glass:** nav white/.82 + blur 18 saturate 1.4; tab bar white/.72 + blur 20 saturate 1.8 with a
1 px white/.7 rim (solid white/.96 under reduced transparency or without backdrop-filter). **Icons:** 1.6-stroke line, no emoji.
**Motion.** Use the View Transitions API (`document.startViewTransition`; in Next.js wrap
`router.push`), with an instant swap where unsupported. Animate transform and opacity only;
turn it all off under prefers-reduced-motion. Ease `cubic-bezier(.32,.72,0,1)`.
- Phones, push (open detail): new page slides in from the right (360 ms), old shifts 26% left;
  back reverses it. Tab switches and all desktop navigation: fade out 160 ms, rise 10 px in 300 ms.
- Photo morph: the tapped dish/class card photo and the detail page's main photo share
  `view-transition-name: hero` (440 ms); back morphs it home. One `hero` name at a time.
- Scroll: sticky headers turn sand 88% + blur 14 + hairline after 6 px; phone titles shrink
  30 → 21 px; Recipe shows a compact header (back, name, save) once its photo scrolls away; the
  desktop nav pill shrinks 64 → 56 px; the Home hero photo has 0.35× parallax.
- Scroll reveal (`components/layout/ScrollReveal.tsx`, mounted once in the root layout): mark a
  block `data-reveal`, or a list `data-reveal-group` (children stagger 70 ms). Content rises 24 px
  and fades in (700 ms) once, as it enters; anything on screen at load never hides. Mark wrappers,
  never elements with their own transform or anything `fixed`. Not on Live, Checkout, auth, admin
  or the scanner. Web Animations API only: no attributes or classes (hydration-safe).

**Breakpoints.** Mobile first. `desk` = min-width 900 px (phone → web layout); `wide` = 1250 px.
Design and test the phone layout at **393 × 852** (iPhone 15/16) and check 360 px wide.

```css
/* app/globals.css (Tailwind v4: no tailwind.config.ts). Raw values on :root, mapped with @theme. */
@theme inline { --color-leaf: var(--leaf); /* ...every colour token */ --radius-r2: var(--r-2); }
@theme { --breakpoint-desk: 900px; --breakpoint-wide: 1250px; --text-h1: 30px; /* ... */ }
```
Classes: colours `bg-leaf` `bg-leaf-deep` `text-leaf-done` `bg-cinnamon` `bg-sand` `bg-card` `text-ink`
`text-mute` `border-line` `bg-chip` `bg-avatar` `text-alert` `bg-footer` `bg-live-bg` `text-tab-idle`
`text-on-dark` `text-on-dark-mute`; tints `text-amber`/`bg-amber-tint`, `blue`/`blue-tint`,
`plum`/`plum-tint`, `bg-red-tint`, `bg-turmeric`. Fonts `font-sans` (Nunito, default) `font-si` `font-ta`.
Type `text-tab` `text-cap` `text-sm` `text-base` `text-h2` `text-h1 desk:text-h1-desk`
`text-display desk:text-display-desk`. Radius `rounded-tag` `rounded-badge` (= `--r-s`; Tailwind v4's
`rounded-s` is a logical start-side utility) `rounded-r1` `rounded-btn` `rounded-r2` `rounded-r3`
`rounded-full`. Elevation `shadow-card` `shadow-nav` `shadow-tab` `shadow-scan` (default Tailwind shadows are removed). Glass
`glass-nav` `glass-tab` `glass-header`. Motion `ease-standard`; durations in `--dur-*` variables.
Layout `max-w-content` `px-gutter`; spacing uses Tailwind's default 4-px scale (`p-4` = 16 px).

## Mobile layout rules (must match the prototype)
- Base styles are the phone design. Desktop changes go behind `desk:`; never the other way round.
- App shell: header (optional) / scrolling content / bottom **TabBar**. TabBar: a floating
  "liquid glass" pill (iOS 26 style), 62 px tall, 16 px from the screen sides and just above the
  home indicator (`--tabbar-gap`); 5 equal items Home, Recipes, Scan, Classes, Profile; 24 px
  icon over 11 px label in `--ink`. Active item: `--leaf` icon and label on a soft capsule
  (`--tab-active-bg`). Scan is the raised centre button: a 56 px `--cinnamon` circle with a white
  icon and white rim, rising out of the pill (`shadow-scan`); its label lines up with the others.
  Leave `--tabbar-space` clear below content and sticky bottom actions.
- Hide the TabBar on Live class, Checkout, Booking confirmed and all cook screens.
- Use `viewport-fit=cover` and safe-area insets. Photo heroes (Home, Recipe, Live) run under the
  status bar; overlay controls sit `env(safe-area-inset-top) + 8px` from the top.
- Sticky page header: 44 px round back button (outlined) + 19 px title, sand at 88% + blur 12.
- Bottom actions (Recipe "Learn it live", Class "Book & pay", Checkout "Pay") are sticky above the
  TabBar/safe area (`bottom: var(--tabbar-space)`), full width, 52 px, on a sand fade.
- Horizontal lists (popular dishes, chips, policy switcher) scroll with scroll-snap and no
  visible scrollbar; cards 200 px wide so the next one peeks.
- Grids: Recipes 2 columns on phones, `auto-fill minmax(220px,1fr)` on desktop.
- Sheets (caption language, filters): bottom sheet with grab handle, max 80% height, on phones;
  centred 480 px dialog on desktop.
- Tap targets ≥ 44 × 44; inputs 52 px tall with 16 px text (prevents iOS zoom).
- No horizontal page scroll at 360 px: `min-width: 0` on flex/grid children, wrap long values,
  truncate one-line meta with an ellipsis rather than wrapping a name.

## Desktop layout (desk)
- Floating pill **TopNav** (64 px, 16 px from top, max 1200, frosted) replaces the TabBar: logo,
  Home, Recipes, Live classes, My classes, About, then language chip, cinnamon "Scan a dish",
  avatar. Active link is a dark (`--ink`) pill. "Teach on Rasa" hides below 1250 px.
- Content starts 96 px from the top so it clears the nav. Footer on every page except Live.
- Two-column pages: Recipe (photo left, tabs right), Scan (viewfinder left, result right),
  Class (details left, sticky 400 px booking card right), Live (video left, 420 px side panel).

## Screens
| Screen | Route | Phone notes |
|---|---|---|
| Home | `/` | Photo hero (min 560) with greeting, title, search, frosted scan card; live banner; dish row; 3 classes |
| Recipes | `/recipes` | Search, category chips (incl. Saved), 2-col photo grid |
| Recipe | `/recipes/[slug]` | Square photo with back/save; meta; Ingredients·Method·Classes segmented; servings stepper scales amounts; tick rows; step timers |
| Scan | `/scan` | Square viewfinder, Take photo + Upload, 4 samples; result: name, match %, ingredients, allergen tags, alternatives |
| Classes | `/classes` | Day chips, class cards (16:9 photo, cook, rating, price, next slot) |
| Class | `/classes/[id]` | Cook card, dishes, time slots (radio cards), captions row → sheet, guests stepper, sticky total + Book & pay |
| Checkout | `/checkout` | Summary, 5% service fee, payment methods (radio rows), sticky Pay |
| Confirmed | `/bookings/[id]` | Check mark, ticket card, See my classes |
| Auth | `/login` `/signup` `/verify` `/reset` `/staff/login` | Photo banner over the form (phones); form left, photo panel right (desktop). Google/Apple + email, inline errors, live password rules, learn/teach choice, 6-digit code; staff add a two-step check. Booking and Profile ask to log in, then return the person to where they were |
| Live | `/live/[id]` | Dark; video 393:500 with LIVE/time/viewers pills, cook tile, captions (original Sinhala + translation); round controls; Transcript·Ingredients·Ask tabs |
| Profile | `/profile` | My classes (Join when live), saved recipes, settings, About, policies |
| About | `/about` | Full-bleed food photo + white Sri Lanka outline with city pins; one giant headline and 3 big figures (no paragraphs). Then 3 photo feature cards, 4 tinted step cards, 5 region tiles (side-scroll on phones), 4 sample cooks, $28 fee bar (85% to cook), language-chip band, FAQ + help card, contact, "Ready to cook?" band |
| Legal | `/legal/[slug]` | Policy chips on phones, sidebar on desktop; "last updated" date |
| Studio | `/studio` | Earnings hero, stats, next class + Go live, upcoming, Create a class |
| New class | `/studio/new` | One-column form; cook's spoken language; publish |
| Admin | `/admin/[section]` | Home (start-here card + task list), cases, new cooks, classes & recipes, refunds, live now, people, log. Phones: section chips, case list → full-screen case; desktop: grouped 248 px sidebar |

## Components
- **Button**: `primary` (leaf/white), `accent` (cinnamon/white: pay, book, join, scan only),
  `outline` (transparent, 1 px line). Heights 52 and 40 (`sm`). Icon + label, gap 8.
- **Chip** 38 px pill, outlined; selected = ink fill, white text. **Tag** 26 px, radius 6, chip fill.
- **Card** white, 1 px line, r2, card shadow. Dish cards have no border: photo r2 + text below.
- **SpiceMeter** three 6 px dots (cinnamon / line) + "Mild · Medium · Hot · Very hot".
- **IngredientRow / StepRow** checkbox 22 px r6 or 32 px number circle; done = leaf-done fill +
  struck-through muted text; tabular figures for amounts.
- **CaptionBar** black 66% + blur, r1; original 13 px muted (Sinhala font) over translation
  18 px/600 (24 px desktop). Set `dir="rtl"` for Arabic.
- **Toast** ink background, white text, bottom 100 px on phones, bottom-right on desktop.

## Content and language
- Sentence case everywhere; short labels; no emoji; prices in USD (`$28`, not `$28.00`).
- Always show the Sinhala name beside dish names, in the Sinhala font.
- All UI strings through the i18n layer; captions support at least en, fr, de, es, it, ja, zh,
  ko, ta, hi, ru, ar. The interface ships in the same 12 languages.
- i18n layer: add every string to `messages/en.json` (grouped by screen), then read it with
  `getMessages()` in Server Components or `useMessages()` in Client Components. Use `fill()` for
  `{placeholders}`, `plural()` for counts and `rich()` for `<b>` / `<link>` tags inside a sentence;
  never build sentences by joining strings. Server Actions use `getActionMessages()`.
- After changing `en.json`, run `npm run i18n:translate` (Gemini, needs `GEMINI_API_KEY`) or update
  the other files by hand; `npm run i18n:check` must pass. Missing keys fall back to English.
- URLs carry no language: `proxy.ts` rewrites `/recipes` to `/{lang}/recipes` from the `rasa.lang`
  cookie (else Accept-Language, else English). Links stay plain (`/recipes`); a shared `/fr/...`
  link sets the cookie and redirects. Use `revalidatePage()` (lib/i18n/revalidate.ts), not
  `revalidatePath()`, so every language's copy is refreshed.
- Two language settings: the header picker sets the interface language (cookie, page reloads);
  the caption language is separate (`useCaptionLanguage()`, Live screen) and defaults to it.
- Right-to-left (Arabic): use logical utilities (`ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`,
  `text-start`, `border-s`) instead of left/right, and flip direction icons with `rtl:-scale-x-100`.
- Policy text (`content/policies.ts`) stays English until a lawyer-reviewed translation exists;
  other languages show a note that the English text applies. Recipe and class content is not
  translated yet.
- Cooks are paid 85%; learners pay class price + 5% service fee; free cancellation ≥ 24 h before.
- Plans: Free (10 scans a month) and Pro ($20 a month: 50 scans a month, 20% off live
  classes). Pro is for learners only, billed monthly, no free trial; after cancelling it lasts until
  the end of the paid month, and a failed renewal ends it straight away. Scanning needs an account (no guest scans); Home, Recipes and About are public, but scanned dishes only show when signed in. All numbers live in `lib/pricing.ts` (and `plan_scan_limit`
  in the latest plan migration, `20261209000001_rename_plus_to_pro.sql`).
- Allergen tags on every recipe and scan result; AI results always say they can be wrong.

## Services (vendors not chosen yet)
Code only against interfaces in `lib/services/`; ship `mock/` versions so every screen works
offline. Never call a vendor SDK from a component.
- `DishRecognizer.identify(image) → { dishId, confidence, alternatives[] }`
- `LiveTranslation.subscribe(classId, lang, onCaption)`; `translateQuestion(text, to)`
- `VideoRoom.join(classId, role)`: only the cook publishes camera and mic; learners watch only (no mic or camera)
- `Payments` (Dodo Payments, REST via fetch, no SDK; `lib/services/dodo/`): `createProCheckout()` and
  `createPortalLink()`, reached through `POST /api/billing/checkout` and `/api/billing/portal` (app env:
  `DODO_PAYMENTS_API_KEY`, `DODO_PAYMENTS_ENVIRONMENT` (`test_mode` default), `DODO_PRO_PRODUCT_ID`).
  Only Dodo's webhook changes a plan: the Supabase Edge Function `supabase/functions/dodo-webhook`
  (Deno, deployed with `--no-verify-jwt`; secrets in Supabase, see the file header) calls
  `apply_billing_event()` from migration `20261209000002_billing.sql`.
  Class purchases: `createClassProduct()` (one Dodo product per class, price = class price + 5% fee,
  created on first purchase by `lib/class-purchase.ts`) and `createClassCheckout()`, reached through
  `POST /api/classes/checkout`. The same webhook adds the booking (`apply_class_payment()`, migration
  `20261210000001_class_purchases.sql`). Who may watch: admin, active Pro, or a paid booking.
- `Auth` (email + Google/Apple), `Storage` (scans deleted after 30 days, recordings after 7)
Secrets only in env vars (`.env.local`, never committed).

## Admin and moderation
- `/admin` is staff only (moderator, support, admin); the only public link is "Staff sign-in".
- Staff accounts are added by hand in the database; there is no staff sign-up page or invite flow.
  `/signup` only creates learner and cook accounts and must never grant a staff role.
- Each case: what happened, evidence, then ONE suggested action and its effect. Safe decisions are
  one click with an 8 s undo; suspend, reject and end-class ask to confirm.
- Automatic checks only hold content; a person decides (reason, notice, appeal, audit log). Staff
  see the minimum data: never card numbers.

## Accessibility
WCAG 2.1 AA: text contrast ≥ 4.5:1; real `<button>`/`<a>`/`<label>`; icon buttons get
`aria-label`; visible focus ring (3 px cinnamon, 2 px offset); sheets trap focus and close on
Esc; live captions in an `aria-live="polite"` region; images have real alt text.

## Do not
- Add a dark theme, gradients on UI chrome, coloured headline words or emoji icons.
- Use cinnamon for anything except pay/book/join/scan (only exceptions: the About "West" region tag and Rasa's share in the About fee bar).
- Use `100vh` on phones (use `100dvh`), fixed pixel widths, or hover-only interactions.
- Put text below 13 px, or let a layout scroll sideways at 360 px.
- Hard-code a border-radius, or use `rounded-full` on anything that is not a pill or circle.

## Definition of done
1. `pnpm lint && pnpm typecheck && pnpm test` pass; e2e passes on the `iphone-15` (393×852)
   and `desktop` (1440×900) Playwright projects.
2. Screenshots at 393×852 and 1440×900 match the prototype's spacing, type and colours.
3. Keyboard-only and screen-reader pass on the changed screens.
4. No hard-coded colours or sizes; new values were added as tokens first.