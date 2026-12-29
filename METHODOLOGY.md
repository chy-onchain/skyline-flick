# Methodology — Skyline Flick

*Category 3 (Event Mini Game), Cloud9 x JetBrains: Sky's The Limit.*

## The booth problem

An event booth game has about three seconds to explain itself to someone
standing in a queue, must finish before the line gets restless, and must
reset itself for the next stranger without a staffer touching it. Most
aim trainers fail at least one of those: they need instructions, they run
open-endedly, or they end on a dead screen.

Skyline Flick is designed backwards from those constraints:

- **Zero-tutorial onboarding.** There is one button ("TAP TO PLAY") and one
  verb (click the glowing orbs). Everything else is taught in play: each
  of the four phases opens with a banner that names the skill and the one
  rule that just changed.
- **A fixed 75-second arc.** Long enough to feel like a real run with a
  climax, short enough to keep a queue moving — well under the
  three-minute booth guideline.
- **Self-resetting.** The score screen returns to an animated attract
  screen after 30 idle seconds. The leaderboard persists locally, so the
  booth keeps its rivalry alive with no Wi-Fi and no backend.

## Four phases, four real gamer skills

Instead of one mechanic that merely speeds up, the run is a tour of the
aim skills competitive players actually train:

1. **Flick (0–20s)** — static targets, pure reaction and flick accuracy.
2. **Track (20–40s)** — moving targets; the player must lead their clicks.
3. **Discipline (40–60s)** — red spiked decoys mixed in. The skill flips
   from "click fast" to "do not click" — trigger discipline, the thing
   that separates calm players from panicked ones. Decoys are distinguished
   by shape *and* color *and* an ✕ mark, so the rule reads instantly and
   does not rely on color vision alone.
4. **Finale (60–75s)** — smaller, faster orbs with decoys still live:
   speed under pressure, where earlier habits get stress-tested.

## Scoring that teaches

The score formula makes the right behavior the winning behavior:

- Clicking early in an orb's lifetime earns a speed bonus; the draining
  gold ring around each orb makes that tradeoff visible at a glance.
- Dead-center clicks earn a precision bonus, so spraying is suboptimal.
- Streaks raise a multiplier (up to ×4), rewarding consistency.
- A clean miss is a small penalty (−25) that keeps the streak, while a
  decoy is a large one (−150) that breaks it — exactly the risk profile
  of real trigger discipline.

The end screen turns the run into a scouting report on yourself:
accuracy, average reaction time in milliseconds, orbs hit, best streak,
and a rank from Rookie to Sky Ace. That report is what makes a second run
— and beating the name above you on the local leaderboard — irresistible.

## Booth reliability

The whole game is dependency-free vanilla JavaScript and Canvas
(~40 KB), with procedural scenery and WebAudio-synthesized sound: no
assets to fail, no network to drop, nothing to install. It runs from
`file://`, pauses itself when the tab loses visibility, offers fullscreen
and mute controls, supports mouse and touch, and respects
`prefers-reduced-motion`. An explicit state machine
(`attract → playing → paused → ended → attract`) keeps the reset behavior
predictable across hundreds of back-to-back players.

All names, artwork, and audio are original and generated in code.
