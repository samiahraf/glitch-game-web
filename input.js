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

    function setKey(k, v) {
      if (!(k in keys)) return;
      if (v && !keys[k] && k in pressed) pressed[k] = 1;
      keys[k] = v ? 1 : 0;
    }

    /* When the window loses focus the matching keyup never arrives, so a
       held key would stay "down" forever and the player would keep
       running on return. Clear everything instead. */
    function clearAll() {
      for (var k in keys) keys[k] = 0;
      for (var p in pressed) pressed[p] = 0;
    }

    return { keys: keys, pressed: pressed, setKey: setKey, clearAll: clearAll, KMAP: KMAP };
  }

  var api = { createInput: createInput, KMAP: KMAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GlitchInput = api;
})(typeof window !== 'undefined' ? window : globalThis);
