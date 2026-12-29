# Skyline Flick

**A 75-second booth aim challenge.** Flick, track, hold your fire, then go
faster — four phases over a dusk skyline, mouse or touch only, no tutorial
needed. Built for the *Cloud9 x JetBrains: Sky's The Limit* hackathon,
Category 3 (Event Mini Game). All names, artwork, and sounds are original and
generated in code; there are no external assets.

![No build step, no dependencies](https://img.shields.io/badge/dependencies-none-brightgreen)

## Play it

Open `index.html` in any modern browser — it runs offline straight from
`file://`. Or serve it statically:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## How it plays

One run is 75 seconds, split into four phases that teach the game while it
is being played. A banner announces each phase and its one new rule:

| Phase | Time | Skill tested | What changes |
|---|---|---|---|
| **Flick** | 0–20s | Flick aim | Glowing sky orbs appear; click them fast |
| **Track** | 20–40s | Tracking | Orbs move; lead your clicks |
| **Discipline** | 40–60s | Trigger discipline | Red spiked decoys appear — clicking one costs 150 points and breaks your streak |
| **Finale** | 60–75s | Speed under pressure | Smaller, faster orbs, decoys still live |

Scoring rewards the skills a competitive player actually trains:

- **Speed:** up to +100 bonus for clicking an orb early in its lifetime
  (the gold ring around each orb drains as it is about to expire).
- **Precision:** up to +40 bonus for dead-center clicks.
- **Consistency:** every 5-hit streak raises your multiplier, up to ×4.
- **Restraint:** a clean miss costs 25; a decoy costs 150 and resets the streak.

The score screen reports accuracy, average reaction time in milliseconds,
orbs hit, and best streak, then awards a rank from **Rookie** to **Sky Ace**.

## Booth-ready by design

- **Attract mode** — animated skyline, floating orbs, and a pulsing
  "TAP TO PLAY" button pull people in from the queue.
- **Local leaderboard** — top 10 scores with 3-letter initials, stored in
  `localStorage`. Works with no Wi-Fi and survives restarts; a second
  monitor can simply show the same page.
- **Clean reset** — after 30 idle seconds on the score screen the game
  returns itself to the attract screen, ready for the next player.
- **Reliable for hours** — zero dependencies, zero network requests, no
  build step. Pause-on-tab-hidden, a fullscreen toggle, and a mute button
  are built in.
- **Accessible input** — mouse and touch, large targets, keyboard
  shortcuts (Space to start/resume, P/Esc to pause), and
  `prefers-reduced-motion` support that calms particles, shake, and drift.
- **Synthesized sound** — every effect is generated with the WebAudio API;
  no audio files to load or license.

## Architecture

```
skyline-flick/
├── index.html          # screens, HUD, leaderboard markup
├── css/style.css       # booth-first styling, system fonts only
├── js/game.js          # the whole game: scenery, orbs, scoring, audio
├── METHODOLOGY.md      # design write-up for judges
├── AI_SHOWCASE.md      # AI + JetBrains workflow story (bonus prize)
└── .junie/ .idea/      # JetBrains tooling configuration
```

The game renders on a single `<canvas>` with a `requestAnimationFrame`
loop. The dusk sky, drifting procedural clouds, twinkling stars, and the
lit skyline silhouette are all drawn in code each frame — the entire game
is about 40 KB of text. Game state is a small explicit machine
(`attract → playing → paused → ended → attract`), which is what makes the
booth reset and pause behavior predictable.

## Development

No tooling required: edit, refresh. A quick syntax check:

```bash
node --check js/game.js
```

The project is set up for JetBrains IDEs (WebStorm) and the Junie AI coding
agent — see `.junie/guidelines.md` and `AI_SHOWCASE.md`.

## License

[MIT](LICENSE)
