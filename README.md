# HACKED — a glitch platformer

I made this for the HACKED GAMES challenge. The idea was simple: a platformer you can only finish by using the glitches on purpose, not by avoiding them.

A pixel‑style web platformer built for the **HACKED GAMES** challenge. The game is *only* completable by intentionally exploiting glitches. Five short levels, each centred on one glitch concept, culminating in a combo finale.

> Built with vanilla HTML5 / Canvas / JavaScript. No dependencies, no build step. Total size < 50 KB.

---

## Play

Open `index.html` in any modern browser, or host the folder on a static web host (Netlify, GitHub Pages, itch.io HTML5 upload, etc.). On first launch click **[ BOOT ]** (this also unlocks the WebAudio context).

### Controls

| Action       | Keyboard          | Touch / iPad           |
|--------------|-------------------|-------------------------|
| Move         | `← → / A D / WASD` | On‑screen D‑pad        |
| Jump         | `Space` / `Z`      | `A` button (pink)      |
| Action       | `X`                | `B` button (cyan)      |
| **Glitch**   | `G`                | `GLCH` button (green)  |
| Pause        | `P` / `Esc`        | `II` button (top‑right)|
| Respawn      | `R`                | (open pause, then `R`) |

The touch D‑pad and action cluster auto‑appear on coarse‑pointer devices (phones, tablets, iPads). Every glitch mechanic works on both input methods — the corner‑clip uses *direction + jump*, corruption is a single tap of `GLCH`, and overflow / flicker rely on movement and jumping only.

Internal resolution is 320 × 180, scaled up with nearest‑neighbour to your viewport. CRT scanlines and chromatic split are baked in for authenticity.

---

## Glitch mechanics

Each level introduces and *requires* one glitch. Without the listed exploit, progression is **literally impossible** — the level’s geometry leaves no legitimate path.

### L1 — FIRST CRACK · Corner‑Clip
- **What:** Pink, cracked wall tiles (`W`) can be phased through one tile horizontally.
- **Trigger:** Walk into the wall (hold direction for ≥ 2 frames) and press *Jump*. Engine teleports you one tile through if the destination is empty.
- **Hint in‑game:** *"walls have cracks. push and jump where they bleed pink."*
- **Why it’s required:** A single‑tile weak‑wall column completely seals off the right side of the level.

### L2 — OVERFLOW · 3‑bit inventory wrap
- **What:** Pink orbs (`o`) fill a 7‑slot byte‑inventory shown in the HUD. The 8th orb wraps the counter back to 0 and trips a hidden flag that opens the locked door (`L`).
- **Trigger:** Collect ≥ 8 orbs. The counter visibly fills, then *snaps* to empty with a glitch flash and the message **INVENTORY OVERFLOW! GATE OPENS**.
- **Hint:** *"inventory only holds 7. collect more. memory will spill."*
- **Why it’s required:** No physical key exists. The only way to set the door’s `hasKey` flag is the integer overflow.

### L3 — GHOST JUMPS · Flicker‑platform timing
- **What:** Lime platforms (`F`) only exist for 10 of every 32 frames, with a per‑tile phase offset, leaving an afterimage in between.
- **Trigger:** Jump precisely so that you land during a platform’s solid window. Combined with the engine’s 8‑frame coyote time you can chain jumps from a platform that has already vanished beneath you (the actual exploit).
- **Hint:** *"platforms blink. so do you. time it."*
- **Why it’s required:** A spike pit spans the entire level — only the flicker platforms cross it.

### L4 — CORRUPTION · Visual‑corruption toggle
- **What:** The `GLCH` key (or the green `B` floor button) flips the world into a "corrupted" state. Cyan tiles (`V`, "real") become passable; magenta tiles (`I`, "fake") become solid. Toggle off and the relationship reverses.
- **Trigger:** Press *Glitch* mid‑air to land on a tile that previously didn’t exist.
- **Hint:** *"press G mid‑air. what is fake becomes solid."*
- **Why it’s required:** The path across the spike pit alternates `VVV . III . VVV . III` — no single corruption state covers every gap, so you must flip in flight.

### L5 — KERNEL PANIC · Combo
- **What:** Corner‑clip a weak wall, then collect enough orbs to overflow the inventory and remotely unlock the exit door, then alternate the corruption toggle to cross the final spike pit.
- **Hint:** *"every trick. one way out."*
- **Why it’s required:** All three doors / barriers stack — clipping alone, overflow alone, or corruption alone each leave you stuck.

---

## Other systems

- **Checkpoints (`S`):** Touching a glowing flag stores your position, inventory, and key state. Dying or pressing `R` respawns you there.
- **Hint signs (`?`):** Walk into one to surface the level’s glitch hint.
- **Glitch FX:** RGB‑split scan‑shifts, screen‑flash, frame stutter, and audio bit‑crunch fire on every successful exploit so the player gets immediate, juicy feedback.
- **Procedural audio:** All SFX are generated live from `OscillatorNode`s — no audio files, no loading.
- **Save state:** None across reloads. Each session starts at L1; checkpoints persist within a session only.

---

## Known limitations

- The browser must allow autoplay audio after a user gesture; the BOOT button satisfies this on every platform we tested.
- WebAudio is muted when the tab is backgrounded on iOS Safari — sounds cut out until refocus, but gameplay is unaffected.
- Corner‑clip is intentionally *generous*: it accepts any direction press of ≥ 2 frames, which is forgiving on mobile but may feel "automatic" on keyboard. This is by design (touch parity).
- The flicker platforms’ phase is deterministic per‑tile, so once a player learns one rhythm the rest of the row matches. This trades a little surprise for fairness across input methods.
- 60 fps fixed‑step physics with a 200 ms accumulator clamp — extreme tab freezes will not "fast‑forward" the simulation.

---

## File layout

```
index.html      shell, canvas, touch UI, CRT/scanline/glitch CSS
game.js         engine + 5 levels (~900 LOC, single IIFE)
README.md       this file
```

To deploy, just upload these three files to any static host. Total payload is well under 50 MB (under 50 KB, in fact).

---

## Code of conduct / fair play

All code, art, audio, and design in this submission are original to this project. No third‑party assets, code, or AI‑generated music were used. Pixel art is drawn in code at run time; audio is synthesised from primitives.
