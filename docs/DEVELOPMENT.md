# Development notes

A third-person 3D puzzle-platformer. Walking right moves time forward. Walking left takes it back. Standing still, or walking in depth, freezes it.

Five worlds, 15 levels, 28 puzzles, 15 hidden notes, 21 achievements, 179 voiced lines.

## Run it

Needs Node.js 20 or newer.

```
npm install
npm run dev        # development server, http://localhost:5173
npm run build      # type-check and production build into dist/
npm run preview    # serve dist/ at http://localhost:4173
```

Opening `dist/index.html` by double-click will not work: browsers block modules and WebAssembly on `file://`. Use `npm run preview` or any static server.

## Deploy

Upload the contents of `dist/` to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages, nginx). All paths are relative, so a subfolder works. Enable gzip or brotli for `.js` (physics.js is 4.3 MB raw, 1.7 MB compressed). No server code and no special headers are needed. If a host refuses `.glb` files, use `npm run build:hosted`, which wraps the models in JSON.

## Controls

| Key | Action |
| --- | --- |
| D / A | Right and forward in time / left and backward |
| W / S | Depth, time frozen |
| Space, Shift | Jump, sprint |
| E | Use, talk |
| R | Restart the current puzzle |
| H | Hint |
| Mouse, wheel | Look, zoom |
| Esc | Pause |

Arrow keys and gamepads also work. Keys can be remapped in Settings.

## Test

```
npm test                 # engine checks, a solution for every level, shortcut hunt (about 1 min)
npm run build && npm run test:browser   # full playthrough in Chrome (about 4 min)
npx tsx tests/bench.ts   # simulation cost per level
```

## Structure

```
src/sim/       The simulation. No rendering, no DOM: runs in Node for tests.
  sim.ts         Timeline, history, two physics worlds, fixed step
  player.ts      Character controller
src/levels/    builder.ts is the level vocabulary; w1..w5.ts are the levels
src/render/    Stage (renderer, sky, light), level view, characters, particles, post
src/audio/     Web Audio engine
src/ui/        Menus, HUD, subtitles, settings
src/data/      Dialogue, achievements, sound offsets
src/menu.ts    The lobby and its button
src/ending.ts  The ending, nine moments timed to nine lines
src/game.ts    Ties it together
assets/blend/  Blender source files
assets/raw/    Unoptimised Blender exports
assets/voice/  Individual voice lines
public/        Optimised models, textures and audio that ship
tools/         Blender, audio and texture pipeline (Python, Node)
tests/         Bot, solutions, engine tests, browser playthrough
```

## How reverse time works

There are two physics worlds.

- `past` belongs to the timeline. It is stepped only when the timeline needs a tick that has never been computed, and every tick is recorded.
- `now` is where the player lives. It runs every fixed step (60 Hz). Timeline objects appear in it as kinematic bodies posed from the record.

Rewinding reads history, so it cannot drift after a collision. Going forward again replays the same record until something changes it (a lever, a pushed crate, a plate). At that tick the old future is discarded and simulation resumes from the recorded state. Rendering interpolates between steps.

Player actions are events on the timeline: rewind past one and it is undone. Colours say which clock an object obeys: cyan the timeline, magenta the timeline reversed, green depth, amber none.

## Rebuild the assets

```
pip install bpy kokoro-onnx soundfile numpy scipy pillow     # ffmpeg is also required
npm run assets    # Blender models, animations, textures
KOKORO=/path/to/model npm run audio    # voices, music, effects
```

The Kokoro model files (`kokoro-v1.0.onnx`, `voices-v1.0.bin`) come from the kokoro-onnx GitHub releases and are not included.

## Credits

Three.js, Rapier, postprocessing, N8AO (open source). Voices: Kokoro. Fonts: Bricolage Grotesque, DM Mono (Open Font License). Models, textures, music, sound effects, levels and writing were made for this game.
