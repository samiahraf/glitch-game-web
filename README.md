# HACKED — a glitch platformer

I made this for the HACKED GAMES challenge. The idea was simple: a platformer you can only finish by using the glitches on purpose, not by avoiding them.

Five short levels, each built around one glitch, and a final level that combines them. Without the intended exploit, a level has no legitimate path through it.

Vanilla HTML5, Canvas and JavaScript. No dependencies, no build step, and under 50 KB in total.

## Play

Open `index.html` in any modern browser, or host the folder on a static web host (Netlify, GitHub Pages, itch.io HTML5 upload, etc.). On first launch, click **[ BOOT ]**; that also unlocks the WebAudio context.

### Controls

| Action       | Keyboard          | Touch / iPad           |
|--------------|-------------------|-------------------------|
| Move         | `← → / A D / WASD` | On‑screen D‑pad        |
| Jump         | `Space` / `Z`      | `A` button (pink)      |
| Action       | `X`                | `B` button (cyan)      |
| **Glitch**   | `G`                | `GLCH` button (green)  |
| Pause        | `P` / `Esc`        | `II` button (top‑right)|
| Respawn      | `R`                | (open pause, then `R`) |

The touch D-pad and action cluster appear automatically on coarse-pointer devices (phones, tablets, iPads). Every glitch works on both input methods: the corner-clip uses direction + jump, corruption is a single tap of `GLCH`, and overflow and flicker only need movement and jumping.

The game renders internally at 320 × 180 and scales up with nearest-neighbour to your viewport, with CRT scanlines and a chromatic split over the top.

## The glitches

Each level introduces one glitch and then requires it.

### L1 — FIRST CRACK · Corner-Clip

Pink, cracked wall tiles (`W`) can be phased through, one tile horizontally. Walk into the wall, hold the direction for at least 2 frames, and press Jump; if the tile on the other side is empty, the engine teleports you through. You need it because a single-tile weak-wall column seals off the right side of the level completely.

In-game hint: *"walls have cracks. push and jump where they bleed pink."*

### L2 — OVERFLOW · 3-bit inventory wrap

Pink orbs (`o`) fill a 7-slot byte-inventory in the HUD. Collect an 8th and the counter wraps back to 0, which trips a hidden flag and opens the locked door (`L`). There is no physical key anywhere in the level; overflowing the counter is the only way to set the door's `hasKey` flag. When it happens the counter snaps to empty with a glitch flash and the message **INVENTORY OVERFLOW! GATE OPENS**.

Hint: *"inventory only holds 7. collect more. memory will spill."*

### L3 — GHOST JUMPS · Flicker-platform timing

Lime platforms (`F`) exist for only 10 of every 32 frames, each tile offset in phase, with an afterimage in between. You have to land during a platform's solid window. The engine also has 8 frames of coyote time, so you can chain a jump from a platform that has already vanished under you. That part is the actual exploit, and you need it: a spike pit spans the whole level and only these platforms cross it.

Hint: *"platforms blink. so do you. time it."*

### L4 — CORRUPTION · Visual-corruption toggle

The `GLCH` key (or the green `B` floor button) flips the world into a "corrupted" state. Cyan tiles (`V`, "real") become passable and magenta tiles (`I`, "fake") become solid; toggle off and it reverses. Press Glitch mid-air and you can land on a tile that was not solid a moment before. The crossing over the spike pit runs `VVV . III . VVV . III`, so no single state covers every gap and you have to flip in flight.

Hint: *"press G mid‑air. what is fake becomes solid."*

### L5 — KERNEL PANIC · Combo

Everything at once: corner-clip a weak wall, collect enough orbs to overflow the inventory and unlock the exit door remotely, then alternate the corruption toggle to cross the final spike pit. Any one trick on its own leaves you stuck.

Hint: *"every trick. one way out."*

## Other systems

- Checkpoints (`S`): touch a glowing flag and it stores your position, inventory and key state. Dying, or pressing `R`, respawns you there.
- Hint signs (`?`): walk into one to see that level's glitch hint.
- Glitch effects: RGB-split scan-shifts, a screen flash, frame stutter and audio bit-crunch fire on every successful exploit, so you get immediate feedback that it worked.
- Audio is procedural. All sound effects are generated live from `OscillatorNode`s; there are no audio files and nothing to load.
- There is no save state across reloads. Each session starts at L1, and checkpoints only persist within a session.
- Alt-tab or switch apps while holding a key and the game lets go of every held key. The player stops instead of still running when you come back. Press the key again to move.
- Two keys can mean the same move (A and the left arrow, say). If you let go of one while still holding the other, you keep moving instead of stopping dead.
- If Caps Lock or Shift flips while you are holding a key, the key will not stay stuck when you let go. Two fingers on one touch button count separately too, so lifting one finger keeps the button held until the other lifts.
- Press jump or glitch while the game is paused, while you are dead, or on the win screen, and the game forgets it. Nothing fires by itself when play resumes.

## Known limitations

- The browser must allow autoplay audio after a user gesture; the BOOT button satisfies this on every platform we tested.
- WebAudio is muted when the tab is backgrounded on iOS Safari. The sound cuts out until you refocus, but gameplay is unaffected.
- Corner-clip is deliberately generous: it accepts any direction press of at least 2 frames. That is forgiving on mobile but can feel automatic on a keyboard. It is by design, for touch parity.
- The flicker platforms' phase is deterministic per tile, so once you learn one rhythm the rest of the row matches. A little surprise is traded for fairness across input methods.
- Physics runs at a fixed 60 fps step with a 200 ms accumulator clamp, so extreme tab freezes will not fast-forward the simulation.

## File layout

```
index.html      shell, canvas, touch UI, CRT/scanline/glitch CSS
input.js        keyboard/touch input state (unit-tested, no DOM needed)
game.js         engine + 5 levels (~900 LOC, single IIFE)
tests/          Node tests for the input state
README.md       this file
```

To deploy it, upload `index.html`, `input.js` and `game.js` to any static host. The whole thing is under 50 KB.

The input state has tests: `node --test tests/input.test.mjs`, on Node 18 or newer. Nothing to install first. They also check the holder names, so pressing `a` and releasing `A` still lets go.

## Code of conduct / fair play

All code, art, audio, and design in this submission are original to this project. No third-party assets, code, or AI-generated music were used. Pixel art is drawn in code at run time; audio is synthesised from primitives.
