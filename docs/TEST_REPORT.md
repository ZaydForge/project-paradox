# Test report

Date: 27 December 2026, version 1.1. Commands: `npm test`, `npm run test:browser`, `npx tsx tests/bench.ts`.

## What was tested

1. **Engine and puzzles (Node).** The real simulation, driven through player input only. Every level has a scripted solution. Seven rushing or wandering bots then try each puzzle without knowing it.
2. **Browser playthrough (production build, Chrome).** Real key presses for the controls, then all 15 levels to the credits through the shipped game loop, then refresh, world changes, four quality levels, three window sizes.

3. **Hidden notes.** A route to each of the 15 notes, by player input.
4. **Menu and ending.** Every stage of the "Do not press" button, every clickable object in the lobby, and the ending in real time, checked line by line. Screenshots were read by eye.

## Not tested

- **Frame rate on a graphics card.** The test machine has none, so 60 FPS is a target and not a measurement. Turn on Settings, Graphics, Performance display to see yours. Known costs: about 0.2 ms of simulation per step at worst average, 60 to 175 draw calls, up to about 330 thousand triangles (World 3).
- **Human playtesting.** The bots prove that every puzzle can be solved. They cannot judge difficulty, pacing or comedy.
- **Sound by ear.** Files load and play without errors. Nobody has listened to the mix.
- Key remapping, and play sessions longer than a full run.
- Firefox, Safari and a physical gamepad.

## Differences from the specification

- Textures are WebP. They download small but are not GPU-compressed (KTX2). The whole set is 18 textures at 512 pixels.
- Distant detail is handled by distance culling, instancing and fog, with no separate low-polygon models.
- Lighting is real time. Ambient occlusion is baked: in Blender for models, at load for level geometry.
- The player uses a custom capsule mover on Rapier's contact queries. Rapier's own character controller stuck on flat floor.
- Low-polygon props are coloured per vertex and so have no UV maps. Level geometry uses world-space UVs.

## Reading the shortcut hunt

NOTE lines are puzzles that a bot got through by chance: the first door (leaning is the solution), picking the safe bridge at random, pressing the button, walking the crusher. None skips a puzzle's rule.

## Version 1.1

- Decorative columns no longer pass through a room below them (1.3). The browser run now checks every step of the playthrough against scenery.
- Notes can be taken in any part of their level (the one in 4.3 was switched off by its checkpoint).
- The level list hides the final screen, and Back returns to it.
- New lobby menu, new "Do not press" sequence, new ending text, voice and scene.
- The character no longer walks on the spot during the ending.
- The memory check now waits for loading to finish and covers five rounds, including the menu.

## Problems found and fixed

- Player stuck on flat floor (replaced the controller).
- Momentum lost when jumping off the moving train.
- Hidden walls blocking side rooms in three levels.
- A shy door that opened when touched.
- Crate catching on the lift's upper edge.
- One texture leaked per level load.
- Model pivots broken by standard compression (custom optimiser).

## Engine and puzzle results

```
— Timeline engine
PASS  reverse restores every recorded tick exactly  420 ticks, 10 rigid bodies
PASS  replay after rewind matches the original
PASS  standing still freezes the world
PASS  depth movement freezes the world
PASS  two identical runs give identical worlds
PASS  pushed cyan crate is un-pushed by rewinding  28.99 → 24.60
PASS  amber crate keeps its place  28.97
PASS  rewinding past an event erases it
PASS  jump height  1.88 m
PASS  player lands and rests
PASS  no sliding after stop  walk 4.84 m/s, stop in 0.12 m
PASS  reset returns to checkpoint

— Intended solutions
PASS  w1l1 Orientation  15.2 s, 0 deaths
PASS  w1l2 Standard Procedure  20.7 s, 0 deaths
PASS  w1l3 Exit Interview  15.3 s, 0 deaths
PASS  w2l1 Rush Hour  28.4 s, 0 deaths
PASS  w2l2 The First Temporal Bank  39.9 s, 0 deaths
PASS  w2l3 Weather Advisory  31.2 s, 0 deaths
PASS  w3l1 Please Take a Number  20.4 s, 0 deaths
PASS  w3l2 Compliance Training  37.9 s, 0 deaths
PASS  w3l3 Performance Review  18.5 s, 0 deaths
PASS  w4l1 Desynchronised  34.4 s, 0 deaths
PASS  w4l2 Group Project  35.0 s, 0 deaths
PASS  w4l3 Dropped Frames  41.2 s, 0 deaths
PASS  w5l1 The Observation Deck  65.8 s, 0 deaths
PASS  w5l2 The Right Way  25.4 s, 0 deaths
PASS  w5l3 The Final Test  16.0 s, 0 deaths

— Hidden notes
PASS  note in w1l1
PASS  note in w1l2
PASS  note in w1l3
PASS  note in w2l1
PASS  note in w2l2
PASS  note in w2l3
PASS  note in w3l1
PASS  note in w3l2
PASS  note in w3l3
PASS  note in w4l1
PASS  note in w4l2
PASS  note in w4l3
PASS  note in w5l1
PASS  note in w5l2
PASS  note in w5l3

— Shortcut hunt: bots that rush, hop and wander must not finish
NOTE  w1l1  z0/bot1@8s z0/bot3@8s z0/bot6@49s
PASS  w1l2  
NOTE  w1l3  z0/bot2@15s z0/bot3@17s z0/bot4@7s z1/bot4@9s z1/bot6@37s
PASS  w2l1  
PASS  w2l2  
PASS  w2l3  
PASS  w3l1  
NOTE  w3l2  z1/bot2@19s
NOTE  w3l3  z1/bot6@18s
PASS  w4l1  
PASS  w4l2  
PASS  w4l3  
NOTE  w5l1  z0/bot2@33s z0/bot3@9s z0/bot4@12s
PASS  w5l2  
PASS  w5l3  

All checks passed
```

## Browser results

```
PASS  boots to the menu
PASS  keyboard D: walks right, time advances  x 0.0 to 1.8, tick 24
PASS  released keys: time frozen
PASS  keyboard A: time reverses
PASS  keyboard W: moves in depth, time stays
PASS  keyboard Space: jumps
PASS  Escape pauses
PASS  resume works
PASS  R restarts the puzzle
PASS  plays w1l1  15 s, 76 geometries, 39 textures, heap 34 MB
PASS  plays w1l2  21 s, 79 geometries, 42 textures, heap 37 MB
PASS  plays w1l3  15 s, 76 geometries, 41 textures, heap 39 MB
PASS  plays w2l1  28 s, 83 geometries, 43 textures, heap 29 MB
PASS  plays w2l2  40 s, 92 geometries, 49 textures, heap 44 MB
PASS  plays w2l3  31 s, 90 geometries, 43 textures, heap 37 MB
PASS  plays w3l1  20 s, 78 geometries, 56 textures, heap 42 MB
PASS  plays w3l2  38 s, 82 geometries, 48 textures, heap 42 MB
PASS  plays w3l3  18 s, 81 geometries, 51 textures, heap 46 MB
PASS  plays w4l1  34 s, 75 geometries, 46 textures, heap 37 MB
PASS  plays w4l2  35 s, 90 geometries, 52 textures, heap 71 MB
PASS  plays w4l3  41 s, 165 geometries, 47 textures, heap 57 MB
PASS  plays w5l1  66 s, 106 geometries, 55 textures, heap 63 MB
PASS  plays w5l2  25 s, 108 geometries, 48 textures, heap 52 MB
PASS  plays w5l3  16 s, 72 geometries, 48 textures, heap 42 MB
PASS  no scenery stands in the player's way  every step of the playthrough checked
PASS  ending: nine lines, nine moments, in step  4.4 7.8 6.9 7.0 6.5 5.9 9.6 7.0 s
PASS  ending plays through to the final screen
PASS  level list hides the final screen
PASS  Back returns to the final screen
PASS  choosing a level leaves the final screen
PASS  save holds all fifteen levels  achievements: first, safe, button, fake, deathless, lean, bank, momentum, wall, gary, shy, trophy, echo, left, still
PASS  save survives a refresh
PASS  no GPU memory growth across world changes  77/47  77/47  77/47  77/47  77/47 (geometries/textures, five rounds)
PASS  renders on low  63 draw calls
PASS  renders on medium  116 draw calls
PASS  renders on high  133 draw calls
PASS  renders on ultra  129 draw calls
PASS  viewport 1920x1080
PASS  viewport 1280x800
PASS  viewport 900x1100
PASS  no console errors or warnings
PASS  no failed asset requests

All browser checks passed
```
