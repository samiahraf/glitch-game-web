/* Keyboard/touch input state for HACKED.
   Kept separate from game.js so it can be unit-tested in Node.
   In the browser it exposes window.GlitchInput; in Node, module.exports. */
(function (root) {
  'use strict';

  var KMAP = {
    ArrowLeft: 'left', a: 'left', A: 'left',
    ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', W: 'up',
    ArrowDown: 'down', s: 'down', S: 'down',
    ' ': 'jump', z: 'jump', Z: 'jump',
    g: 'glitch', G: 'glitch',
    p: 'pause', P: 'pause', Escape: 'pause',
    r: 'respawn', R: 'respawn'
  };

  function createInput() {
    var keys = { left: 0, right: 0, up: 0, down: 0, jump: 0, glitch: 0, pause: 0, respawn: 0 };
    var pressed = { jump: 0, glitch: 0, respawn: 0, pause: 0 };

    /* Two physical keys can mean the same action (A and ArrowLeft both
       move left, and a touch button can overlap the keyboard). Track
       who is holding each action, so letting go of one key does not
       stop the player while the other is still held. Callers pass a
       source name; the default keeps plain setKey(k, v) working. */
    var holders = {};
    for (var h in keys) holders[h] = {};

    function setKey(k, v, source) {
      if (!(k in keys)) return;
      var who = source || 'default';
      if (v) {
        if (!keys[k] && k in pressed) pressed[k] = 1;
        holders[k][who] = 1;
      } else {
        delete holders[k][who];
      }
      keys[k] = Object.keys(holders[k]).length ? 1 : 0;
    }

    /* When the window loses focus the matching keyup never arrives, so a
       held key would stay "down" forever and the player would keep
       running on return. Clear everything instead. */
    function clearAll() {
      for (var k in keys) { keys[k] = 0; holders[k] = {}; }
      for (var p in pressed) pressed[p] = 0;
    }

    /* Drop one-frame presses without releasing held keys. A jump or
       glitch pressed while paused, dead or on the win screen must not
       sit in the queue and fire the moment play resumes. */
    function clearPressed() {
      for (var p in pressed) pressed[p] = 0;
    }

    return { keys: keys, pressed: pressed, setKey: setKey, clearAll: clearAll,
             clearPressed: clearPressed, KMAP: KMAP,
             keySource: keySource, touchSource: touchSource, buttonSource: buttonSource };
  }

  /* Holder names live here so they can be unit-tested: pressing a and
     releasing A (Shift or Caps Lock flipped mid-press) must name the
     same holder, and each finger on a touch button is its own holder. */
  function keySource(key) { return 'key:' + String(key).toLowerCase(); }
  function touchSource(action, identifier) { return 'button:' + action + ':' + identifier; }
  function buttonSource(action) { return 'button:' + action; }

  var api = { createInput: createInput, KMAP: KMAP,
              keySource: keySource, touchSource: touchSource, buttonSource: buttonSource };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GlitchInput = api;
})(typeof window !== 'undefined' ? window : globalThis);
