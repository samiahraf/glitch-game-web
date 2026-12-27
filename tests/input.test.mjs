import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const { createInput, KMAP, keySource, touchSource, buttonSource } = createRequire(import.meta.url)("../input.js");

test("holding a key sets it once; pressed only fires on the first frame", () => {
  const input = createInput();
  input.setKey("jump", 1);
  assert.equal(input.keys.jump, 1);
  assert.equal(input.pressed.jump, 1);
  input.pressed.jump = 0; // game consumes it
  input.setKey("jump", 1); // key repeat while held
  assert.equal(input.pressed.jump, 0);
  input.setKey("jump", 0);
  input.setKey("jump", 1);
  assert.equal(input.pressed.jump, 1);
});

test("clearAll releases held keys (window blur / tab hidden)", () => {
  const input = createInput();
  input.setKey("right", 1);
  input.setKey("jump", 1);
  input.clearAll();
  assert.deepEqual({ ...input.keys }, {
    left: 0, right: 0, up: 0, down: 0, jump: 0, glitch: 0, pause: 0, respawn: 0,
  });
  assert.deepEqual({ ...input.pressed }, { jump: 0, glitch: 0, respawn: 0, pause: 0 });
  // and the key works again afterwards
  input.setKey("right", 1);
  assert.equal(input.keys.right, 1);
});

test("unknown keys are ignored and every mapped key is a real key", () => {
  const input = createInput();
  input.setKey("nope", 1);
  assert.equal("nope" in input.keys, false);
  for (const target of Object.values(KMAP)) assert.ok(target in input.keys, target);
});

test("letting go of one of two keys for the same action keeps it held", () => {
  const input = createInput();
  input.setKey("left", 1, "key:a");
  input.setKey("left", 1, "key:ArrowLeft");
  input.setKey("left", 0, "key:a"); // A released, ArrowLeft still down
  assert.equal(input.keys.left, 1);
  input.setKey("left", 0, "key:ArrowLeft");
  assert.equal(input.keys.left, 0);
});

test("a touch button overlapping the keyboard does not cancel it", () => {
  const input = createInput();
  input.setKey("jump", 1, "key: ");
  input.pressed.jump = 0; // game consumes it
  input.setKey("jump", 1, "button:jump");
  assert.equal(input.pressed.jump, 0); // already held, no second press
  input.setKey("jump", 0, "button:jump");
  assert.equal(input.keys.jump, 1);
  input.setKey("jump", 0, "key: ");
  assert.equal(input.keys.jump, 0);
  // and a fresh press fires again
  input.setKey("jump", 1, "button:jump");
  assert.equal(input.pressed.jump, 1);
});

test("clearAll forgets every holder, not just the flags", () => {
  const input = createInput();
  input.setKey("right", 1, "key:d");
  input.setKey("right", 1, "key:ArrowRight");
  input.clearAll();
  input.setKey("right", 0, "key:d"); // stale keyup after blur
  assert.equal(input.keys.right, 0);
  input.setKey("right", 1, "key:d");
  assert.equal(input.keys.right, 1);
});

test("two fingers on the same touch button hold it independently", () => {
  const input = createInput();
  input.setKey("left", 1, "button:left:1"); // first finger
  input.setKey("left", 1, "button:left:2"); // second finger, same button
  input.setKey("left", 0, "button:left:1"); // first finger lifts
  assert.equal(input.keys.left, 1);
  input.setKey("left", 0, "button:left:2");
  assert.equal(input.keys.left, 0);
});

test("holder names: a/A agree, each finger and the mouse are separate", () => {
  assert.equal(keySource("a"), keySource("A"));
  assert.notEqual(touchSource("left", 1), touchSource("left", 2));
  assert.notEqual(touchSource("left", 1), buttonSource("left"));
  // and the names behave: press a, release A, the holder is gone
  const input = createInput();
  input.setKey("left", 1, keySource("a"));
  input.setKey("left", 0, keySource("A"));
  assert.equal(input.keys.left, 0);
});

test("game.js uses the tested holder-name helpers", () => {
  const game = readFileSync(new URL("../game.js", import.meta.url), "utf8");
  assert.equal((game.match(/input\.keySource\(e\.key\)/g) || []).length, 2);
  assert.equal((game.match(/input\.touchSource\(k,t\.identifier\)/g) || []).length, 2);
  assert.equal((game.match(/input\.buttonSource\(k\)/g) || []).length, 3);
});

test("clearPressed drops queued presses but keeps held keys held", () => {
  const input = createInput();
  input.setKey("jump", 1, "key: ");
  input.setKey("glitch", 1, "key:g");
  input.setKey("right", 1, "key:d");
  input.clearPressed(); // pressed while paused/dead: must not fire later
  assert.deepEqual({ ...input.pressed }, { jump: 0, glitch: 0, respawn: 0, pause: 0 });
  assert.equal(input.keys.jump, 1); // still physically held
  assert.equal(input.keys.right, 1);
  // a fresh press after release still fires
  input.setKey("jump", 0, "key: ");
  input.setKey("jump", 1, "key: ");
  assert.equal(input.pressed.jump, 1);
});

test("game.js clears queued presses while paused, dead and on the win screen", () => {
  const game = readFileSync(new URL("../game.js", import.meta.url), "utf8");
  assert.equal((game.match(/input\.clearPressed\(\)/g) || []).length, 3);
});
