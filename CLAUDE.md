# ivywolf-app — build notes for Claude Code

## What this is
The Ivy Wolf creator platform: voice in → cards → threads → boards. Mobile-first (Expo), Supabase behind it,
Claude for extraction, Deepgram for transcription. Scaffolded from gamesfield-app (auth, credits ledger,
adapter layer, feed tables, MCP server skeleton). Everything the creator sees is new.

## The one-line
The object is for thinking. The platform is for what you thought.

## Vocabulary (do not invent synonyms)
- **Recording** — one audio file from any source (phone, note taker, Mini, DJI import, reference clip).
- **Segment** — a span of a recording with one type: idea | action | entity | loose_end | reference | request | junk | retracted | filler.
- **Card** — one idea from one recording: title, gist, play_from_ms, confidence, energy. The atom.
- **Thread** — cards clustered across recordings. Lifecycle: sparked → developing → ready → shipped. The hero.
- **Board** — a thread rendered through a format + the creator's style pack. Beats, hooks, caption, actions.
- **Life** — the catch-all: actions (to-dos), people/places, loose ends. Also where Ivy speaks.
- **Rising** — private pilot feed of shared cards/formats/boards, ranked by remix velocity.

## Rules that shape every screen
1. No blank state — the first thing on screen is a thread, a board, or, before the first card exists, a single record prompt. Never an empty list.
2. Ivy speaks only from the graph — every sentence cites a recording + timestamp; never first; one turn, then an object; ≤10 s.
3. Visuals over text — cards, boards, even to-dos carry a frame. Cache common ones; generate only novel ones.
4. Integrations are verbs on a board (tools as footnotes). Home shows a verb only when a thread has earned it.
5. Three interaction models — scroll (Notes, Life, Rising), pan (Threads canvas), swipe (Boards filmstrip).
6. Open at the edges, owned in the middle — any mic in, any tool out via MCP; the graph is never exposed to a competitor's app.

## Pipeline invariants (CA1 — R&D core activity)
- Classify **per segment**, never per recording. Mixed content is the normal case.
- "wait, no, scrap that" → the retracted span is type `retracted` and never becomes a card.
- Explicit markers ("one second", "back to the idea") are strong segment boundaries.
- The wake word ("hey Ivy") is stripped and logged as `trigger=wake_word`.
- Duplicate ideas across recordings → propose a merge, never silently dedupe (CA2).
- No speech → `junk` (reason: no_speech). Recordings < 3 s → `junk` (reason: too_short). Never summarise junk.
- Confidence on every card. Below 0.6 the card is shown greyed with "Ivy isn't sure".
- Descriptions of people are rendered neutrally on cards ("the original performer").
- Entity names are canonicalised against the creator's people list (transcripts drift: Arabella → "Abela").
- A `request` segment is addressed to Ivy. Life-type requests route to the phone (Reminders); idea-type requests draft a board.

## Nav (Figma F1, 27 Dec 2026 — supersedes handover v3.2)
Tabs: Home · Explore · Profile — three white 48 pt squares, centred (components/Nav.tsx). The old Home · Explore · ⊕ · Mini
bar is archived in components/archive/NavV4.tsx.
Home's header: the striped IVY logo, then + (Add to Ivy: Talk first, then Image · Video · Connect · File · Ivy Mini) and the
chat bubble (Messages, coming). Ivy's face leads the folder row and opens My things.
Recording starts from + → Talk. Explore, Profile and the goal map are rooms; later verbs appear only when she has earned them.

## Stack
Expo (iOS first, web via RN Web later) · Next.js for marketing, admin, MCP server · Supabase (Postgres, storage, RLS) ·
Clerk · Vercel · Deepgram (nova, diarize, utterances) · Claude (structured output) · image gen via Higgsfield adapter.

## Repo layout
apps/mobile (Expo) · apps/web (Next.js) · packages/schema (zod types shared) · packages/pipeline · supabase/ · docs/

## Working agreements
- Weekly commit cadence aligned to ClickUp "Software platform" list; docs/ mirrored to the R&D Drive folder.
- Never store raw audio outside Supabase storage. Never send other creators' data to any adapter.
- Prompts live in packages/pipeline/prompts as versioned markdown. Shipping is a ratchet: a prompt version may ship if, on the
  eval set in packages/pipeline/eval, it fails no check that the current shipping version passes (both scored with the same
  scorer, expected.json and transcripts). A check that gives different results on repeated runs of the same version is
  scored by pass rate over 3 runs of each version; the candidate ships only if its pass rate on every such check is ≥ the
  shipping version's. Checks that don't vary stay single-run. `PROMPT_VERSION` in packages/pipeline/classify.ts records
  which version ships and what it was ratcheted over (method: docs/rnd/eval-method-repeat-runs.md).
- Run `supabase config diff` before `supabase config push` — push applies even when you answer "n" at its prompt.
- Production web (Vercel `ivywolf-api`) deploys only from main or from a branch rebased on main. Merging to main deploys
  production by itself (Git integration). Before any `vercel deploy --prod`, diff against what production runs (its
  commit: `vercel api /v13/deployments/<url>` → meta.githubCommitSha, or the commit a CLI deploy was made from) and
  confirm the branch contains it, so nothing on production is dropped.
- Third-party auth (Clerk) is set via the Management API (`/v1/projects/{ref}/config/auth/third-party-auth`), not config.toml — config push does not sync it.

## Branches and builds
- TestFlight builds come only from main, up to date with origin/main, with a clean working tree. The one exception is a
  preview build from a feature branch when Tim asks for one; its build notes (the EAS build message) read
  "PREVIEW: <branch>". TestFlight's "What to Test" can't be set from EAS on our plan (Enterprise only).
- Cut builds only with `npm run build:testflight` (main) or `npm run build:preview` (a feature branch, when asked); never
  call `eas build` or `eas submit` directly. Both run `scripts/build-ios.sh`: `scripts/prebuild-check.sh` first (branch,
  clean tree, matches its remote, typecheck and tests), then `eas build --wait`, then `eas submit --latest` as a
  separate step. Any step that fails stops the script, non-zero, with a message saying what did and didn't happen
  (no `--auto-submit`: it exits 0 when its submission is refused).
- Add `-- --local` to either (`npm run build:preview -- --local`) to build on this Mac with `eas build --local`
  instead of EAS's cloud — same pre-build checks, then the .ipa it makes is submitted with `eas submit --path`. Use
  it when the Expo plan's cloud builds have run out; don't upgrade the plan without Tim. It needs Xcode, CocoaPods
  and fastlane; signing credentials come from EAS (`eas credentials`), never pasted.
- Run the build scripts directly; never pipe them through `tail`, `head` or anything else, which hides their exit
  code (a refused build then reads as exit 0). To keep a log, redirect to a file instead.
- In a worktree, run `npm ci` after any lock file change or branch switch, before building: a stale `node_modules`
  can fail the prebuild tests even when the code and lock file are right (a leftover Gesture Handler 3.3.0 against
  the locked 2.32.0 did, before build 16).
- After every build, add its number, branch (or "PREVIEW: <branch>") and commit to docs/polish-checklist.md → Builds.
  TestFlight can't show the preview label, so that list is how builds are told apart.
- Push every commit to its branch straight away.
- Start every new branch or worktree from a freshly pulled main.
- When a feature is done, open a PR against main and tell Tim it's ready to merge. Don't start a build from another
  branch while a finished PR is still open.
- Before every build, run docs/polish-checklist.md and report anything missing. Add a line to it each time a polish PR
  merges.
- Simulator: quitting and relaunching the app, or rebuilding and installing the dev app over the existing one
  (`expo run:ios`), needs no asking. Ask before anything that wipes the simulator (erase, uninstall, clearing app data)
  or signs out.
