# PROJECT: PARADOX

**A 3D puzzle game where time walks with you.** Walk right and it moves forward. Walk left and it goes back. Stand still, and the whole world waits.

![The lobby](docs/menu.jpg)

You are Subject 47. A floating eye called the Admin says you may leave once you finish a few tests. The Admin is polite, well spoken, and not always right.

The signs lie. The exits are mostly pictures of exits. A man named Gary will help you, and that is the first problem.

## What is inside

- **5 worlds, 15 levels, 28 puzzles**, each built on a different idea about time or trust
- **179 voiced lines**, most of them unhelpful
- **15 hidden notes** from whoever was here before you
- **21 achievements**, awarded with visible reluctance
- One menu button that you should not press

| | |
| --- | --- |
| ![The Welcome Center](docs/welcome-center.jpg) | ![The Impossible City](docs/impossible-city.jpg) |
| **The Welcome Center.** Your comfort is measured. | **The Impossible City.** The buildings commute. |
| ![The Department of Bad Decisions](docs/bad-decisions.jpg) | ![The Broken Timeline](docs/broken-timeline.jpg) |
| **The Department of Bad Decisions.** Meet Gary. | **The Broken Timeline.** Please excuse the explosion. |

The fifth world is called **The Truth**. There is no picture of it here.

## Play

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

| Key | What it does |
| --- | --- |
| `D` / `A` | Walk right, time forward / walk left, time back |
| `W` / `S` | Walk in depth, time frozen |
| `Space` / `Shift` | Jump / sprint |
| `E` | Use, talk |
| `R` / `H` | Restart the puzzle / ask for a hint |

A gamepad should work too.

## How time runs backwards

Reversing an animation is easy. Reversing a collapsing bridge is not.

The game keeps two physics worlds. One belongs to the timeline, and records every tick it simulates. The other belongs to you, and never stops. Rewinding reads the record instead of guessing backwards, so everything returns exactly to where it was. Change something in the past, and the old future is thrown away and simulated again.

More in the [development notes](docs/DEVELOPMENT.md) and the [test report](docs/TEST_REPORT.md). Both contain spoilers.

## Built with

TypeScript, Three.js, Rapier and Vite. Models and animation in Blender, voices by Kokoro, music and sound effects synthesised in Python.

Concept, direction and playtesting by [ZaydForge](https://github.com/ZaydForge). Code, art and writing made with Claude.
