import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { createInput, KMAP } = createRequire(import.meta.url)("../input.js");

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
