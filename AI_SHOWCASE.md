# Best AI-Powered Workflow Story — Skyline Flick

> **Status: draft.** This write-up describes the AI-assisted workflow used
> to build Skyline Flick. Sections marked **TODO** will be completed with
> concrete evidence (commands, screenshots, timings) as each JetBrains tool
> is used in the build, before the final submission. Nothing in this file
> claims a step that has not happened yet.

## The setup

Skyline Flick is a dependency-free browser game (vanilla JS + Canvas,
~40 KB) built for Category 3 of the Cloud9 x JetBrains hackathon. The
project was developed with an AI coding agent as the primary pair
programmer, with the repository prepared for JetBrains tooling from the
first commit:

- `.junie/guidelines.md` — project conventions, architecture notes, and
  test commands written for the Junie AI coding agent, so any Junie session
  starts with the booth constraints (offline, no dependencies, original
  assets) already in context.
- `.idea/` — a minimal WebStorm/IntelliJ module definition so the project
  opens cleanly in a JetBrains IDE with the right source roots.
- `METHODOLOGY.md` and this file — the design rationale kept next to the
  code, so AI sessions reason from the judging criteria, not from vibes.

## How AI accelerated the build

1. **Brief → design in one pass.** Starting from the category requirements
   (under 3 minutes, no tutorial, booth reset, local leaderboard), the
   agent proposed the four-phase structure — Flick, Track, Discipline,
   Finale — mapping each phase to a real competitive-gaming skill, plus a
   scoring formula where the winning behavior is the skilled behavior.
2. **Whole-game generation with constraints.** The scenery (dusk gradient,
   procedural clouds, lit skyline), orb/decoy rendering, particles,
   WebAudio sound synthesis, leaderboard persistence, and the attract /
   pause / auto-reset state machine were generated as one coherent,
   dependency-free codebase — no asset pipeline, nothing to break offline
   at a booth.
3. **Self-review against the rubric.** The agent checked the result
   against the five judging criteria (implementation, design, impact,
   idea quality, presentation) and the category's "what judges look for"
   (complete loop, clean reset, sustained-use responsiveness), then
   tightened details like the decoy's shape+color+✕ redundancy for
   color-vision safety and the draining lifetime ring that makes the
   speed bonus legible.

## JetBrains tooling in the workflow

- **Junie CLI** is the intended in-repo agent: the guidelines file encodes
  the non-negotiables (no dependencies, no external assets, original IP,
  `node --check` before commit) so Junie tasks — tuning phase difficulty,
  adding tests, polishing copy — stay inside the booth constraints.
  **TODO:** record the actual Junie sessions used (task prompts, diffs
  accepted, time saved) once the CLI is authenticated with the hackathon's
  JetBrains license codes.
- **WebStorm** is the intended IDE for manual polish: live-editing the
  Canvas rendering, inspecting `localStorage` leaderboard state, and
  profiling the frame loop. **TODO:** add screenshots / notes from the
  first WebStorm session with the All Products Pack license.
- **AI Ultimate / Junie credits** from the hackathon registration are
  earmarked for the final tuning pass: difficulty-curve balancing across
  the four phases and a code-review sweep before submission.
  **TODO:** summarize what that pass changed, with before/after numbers.

## What the human still owned

Choosing the category with the best expected value, rejecting generic
aim-trainer clones in favor of the trigger-discipline twist, and the final
call on scope: a small game finished to a high polish beats a large game
finished halfway — especially when judges play it for 75 seconds.
