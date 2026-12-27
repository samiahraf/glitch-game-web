/* HACKED – glitch platformer. 320x180, 16px tiles, no assets. */
(() => {
'use strict';

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const W = 320, H = 180, TS = 16;

const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('show-touch');

function fit() {
  const spare = isTouch ? 240 : 40;
  const s = Math.max(1, Math.min(innerWidth / W, (innerHeight - spare) / H, 4));
  cv.style.width  = (W * s) + 'px';
  cv.style.height = (H * s) + 'px';
}
addEventListener('resize', fit); fit();

/* --- input (state lives in input.js so it can be unit-tested) --- */
const input = window.GlitchInput.createInput();
const keys = input.keys, pressed = input.pressed, setKey = input.setKey;
const KMAP = input.KMAP;
// Lowercase the source name: pressing a and releasing A (Shift or Caps
// Lock changed in between) must still release the same holder.
addEventListener('keydown', e => { const k = KMAP[e.key]; if(k){setKey(k,1,input.keySource(e.key));e.preventDefault()} });
addEventListener('keyup',   e => { const k = KMAP[e.key]; if(k){setKey(k,0,input.keySource(e.key));e.preventDefault()} });
// A keyup sent to another window never reaches us: without this, holding
// Right and alt-tabbing leaves the player running forever on return.
addEventListener('blur', () => input.clearAll());
document.addEventListener('visibilitychange', () => { if (document.hidden) input.clearAll(); });

// touch buttons + haptic
document.querySelectorAll('[data-key]').forEach(el => {
  const k = el.dataset.key;
  const on  = (e,src) => { e.preventDefault(); setKey(k,1,src); if(isTouch && navigator.vibrate) navigator.vibrate(12); };
  const off = (e,src) => { e.preventDefault(); setKey(k,0,src); };
  // Each finger is its own holder: two fingers on one button, lifting
  // one must not release the button while the other is still down.
  const touchOn  = e => { for(const t of e.changedTouches) on(e,input.touchSource(k,t.identifier)); };
  const touchOff = e => { for(const t of e.changedTouches) off(e,input.touchSource(k,t.identifier)); };
  el.addEventListener('touchstart', touchOn, {passive:false});
  el.addEventListener('touchend',   touchOff, {passive:false});
  el.addEventListener('touchcancel',touchOff, {passive:false});
  el.addEventListener('mousedown', e => on(e,input.buttonSource(k)));
  el.addEventListener('mouseup',   e => off(e,input.buttonSource(k)));
  el.addEventListener('mouseleave', e => off(e,input.buttonSource(k)));
});

/* --- audio (all procedural) --- */
let AC = null;
function audio() {
  if (!AC) try { AC = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){}
  return AC;
}
function beep(freq, dur, type, vol) {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type||'square'; o.frequency.value = freq||440;
  g.gain.value = vol||0.08;
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + (dur||0.08));
  o.connect(g).connect(c.destination);
  o.start(); o.stop(c.currentTime + (dur||0.08));
}
function vib(p){ if(isTouch && navigator.vibrate) navigator.vibrate(p); }

function sfx(name) {
  if (!audio()) return;
  switch(name) {
    case 'jump':   beep(680,.08); vib(10); break;
    case 'land':   beep(180,.05,'square',.05); break;
    case 'coin':   beep(900,.05); setTimeout(()=>beep(1300,.06),40); vib(15); break;
    case 'die':    beep(120,.2,'sawtooth',.08); setTimeout(()=>beep(60,.25,'sawtooth',.07),100); vib([50,30,50]); break;
    case 'glitch': for(let i=0;i<5;i++) setTimeout(()=>beep(200+Math.random()*1200,.04),i*30); vib([10,20,10]); break;
    case 'unlock': beep(523,.08,'square',.07); setTimeout(()=>beep(659,.08,'square',.07),80); setTimeout(()=>beep(784,.12,'square',.07),160); vib([20,40,20]); break;
    case 'overflow':beep(1500,.04); setTimeout(()=>beep(80,.15,'sawtooth',.07),50); vib([30,50,30,50,30]); break;
    case 'clip':   beep(2000,.03); setTimeout(()=>beep(300,.06),20); vib([15,25,15]); break;
    case 'check':  beep(700,.05); setTimeout(()=>beep(1000,.05),60); setTimeout(()=>beep(1400,.1),120); vib([10,30,10]); break;
    case 'win':    for(let i=0;i<6;i++) setTimeout(()=>beep([523,659,784,1047,1319,1568][i],.12,'square',.07),i*120); vib([30,50,30,50,100]); break;
  }
}

/*  tiles: . space  # wall  - floor  = block  ^ spike  P spawn  E exit
    c coin  o orb(overflow)  K key  L locked door  B corruption button
    I solid-when-corrupt  V solid-when-normal  W weak(clip)  F flicker
    S checkpoint  ? sign */

const LEVELS = [];

LEVELS.push({
  name: 'L1: FIRST CRACK',
  hint: 'walls have cracks. push and jump where they bleed pink.',
  map: [
    '....................................................',
    '....................................................',
    '....................................................',
    '....................................................',
    '..........c.c.c.....................................',
    '..........------....................................',
    '..?............W................c.c.c..............',
    '..P............W.........c..c..c.....c.....c.....E.',
    '###############W#####################################',
    '###############W#####################################',
    '###############W#####################################',
    '###############W#####################################',
    '#####################################################',
    '#####################################################',
    '#####################################################',
    '#####################################################'
  ],
  width: 53
});

LEVELS.push({
  name: 'L2: OVERFLOW',
  hint: 'inventory only holds 7. collect more. memory will spill.',
  map: [
    '......................................................',
    '......................................................',
    '......................................................',
    '......................o.....................o........',
    '......................-.....................-........',
    '..?........o....................o.....................',
    '...........--...................--....................',
    '..P........o.......o.......o.........o....o....o.L..E',
    '###########=========================================##',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################'
  ],
  width: 54
});

LEVELS.push({
  name: 'L3: GHOST JUMPS',
  hint: 'platforms blink. so do you. time it.',
  map: [
    '....................................................',
    '....................................................',
    '....................................................',
    '..?.................................................',
    '............c....c....c....c....c....c....c....c....',
    '..P......F...F...F...F...F...F...F...F...F...F.S..E.',
    '######........................................######',
    '######^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^.######',
    '######^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#######',
    '#####################################################',
    '#####################################################',
    '#####################################################',
    '#####################################################',
    '#####################################################',
    '#####################################################',
    '#####################################################'
  ],
  width: 53
});

LEVELS.push({
  name: 'L4: CORRUPTION',
  hint: 'press G mid-air. what is fake becomes solid.',
  map: [
    '......................................................',
    '......................................................',
    '......................................................',
    '..?...................................................',
    '..P....B.....c.....c.....c.....c.....c.....c.....S..E.',
    '######VVV.III.VVV.III.VVV.III.VVV.III.VVV.III.VVVV..##',
    '######^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^####',
    '######^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^####',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################',
    '######################################################'
  ],
  width: 54
});

LEVELS.push({
  name: 'L5: KERNEL PANIC',
  hint: 'every trick. one way out.',
  map: [
    '................................................................',
    '................................................................',
    '..?...........W.....................o..o..o..o..S...............',
    '..P...........W..o..o..o..o..o..VVV.III.VVV.III.VVV..L........E.',
    '##############W==================^^^^^^^^^^^^^^^^^^^^############',
    '##############W##################^^^^^^^^^^^^^^^^^^^^############',
    '#################################################################',
    '#################################################################',
    '#################################################################',
    '#################################################################',
    '#################################################################',
    '#################################################################',
    '#################################################################',
    '#################################################################',
    '#################################################################',
    '#################################################################'
  ],
  width: 65
});

const G = {
  level:0, player:null, cam:{x:0,y:0},
  tiles:null, width:0, height:0, entities:[],
  coins:0, inv:0, invTotal:0, hasKey:0,
  corrupt:0, corruptCool:0, checkpoint:null,
  paused:0, shake:0, glitchFx:0,
  message:null, msgTimer:0,
  win:0, t:0, bootDone:0, deaths:0, startedAt:0
};

function loadLevel(idx, fromCheckpoint) {
  const L = LEVELS[idx];
  G.level = idx;
  G.width = L.width;
  G.height = L.map.length;
  G.tiles = L.map.map(r => r.split(''));
  for (let r=0;r<G.tiles.length;r++)
    while (G.tiles[r].length < G.width) G.tiles[r].push('.');
  G.entities = [];
  G.inv = 0; G.invTotal = 0; G.hasKey = 0;
  G.corrupt = 0; G.corruptCool = 0; G.coins = 0;
  let spawn = {x:32, y:32};
  for (let y=0;y<G.height;y++) for (let x=0;x<G.width;x++) {
    const t = G.tiles[y][x];
    if (t==='P') { spawn={x:x*TS,y:y*TS}; G.tiles[y][x]='.'; }
    if (t==='c'||t==='o') G.entities.push({type:t==='c'?'coin':'orb',x:x*TS+4,y:y*TS+4,ox:x,oy:y,taken:0,t:0});
    if (t==='K') G.entities.push({type:'key',x:x*TS+2,y:y*TS+2,ox:x,oy:y,taken:0});
    if (t==='S') G.entities.push({type:'check',x:x*TS,y:y*TS,ox:x,oy:y,hit:0});
    if (t==='B') G.entities.push({type:'button',x:x*TS,y:y*TS,ox:x,oy:y});
    if (t==='?') G.entities.push({type:'sign',x:x*TS,y:y*TS,ox:x,oy:y,msg:L.hint});
  }
  if (fromCheckpoint && G.checkpoint && G.checkpoint.level===idx) {
    spawn = {x:G.checkpoint.x,y:G.checkpoint.y};
    G.invTotal = G.checkpoint.invTotal||0;
    G.inv = G.checkpoint.inv||0;
    G.hasKey = G.checkpoint.hasKey||0;
  }
  G.player = {
    x:spawn.x, y:spawn.y, w:10, h:14,
    vx:0, vy:0, onGround:0, coyote:0, jumpBuf:0,
    facing:1, anim:0, alive:1, deadTimer:0,
    crouch:0, pressedWallFrames:0, wallSide:0
  };
  G.cam.x = G.player.x - W/2; G.cam.y = G.player.y - H/2;
  showMsg(L.name, 120);
}

function nextLevel() {
  G.checkpoint = null;
  if (G.level+1 >= LEVELS.length) {
    G.win = 1;
    sfx('win');
    return;
  }
  loadLevel(G.level+1, false);
  sfx('unlock');
}

function showMsg(text, frames=120) {
  G.message = text; G.msgTimer = frames;
}

function tileAt(tx,ty) { return (tx<0||ty<0||tx>=G.width||ty>=G.height) ? '#' : G.tiles[ty][tx]; }
function isSolid(tx,ty) {
  const t = tileAt(tx,ty);
  if (t==='L') return !G.hasKey;
  if (t==='I') return !!G.corrupt;
  if (t==='V') return !G.corrupt;
  if (t==='F') return ((G.t + tx*7 + ty*11) & 31) < 10;
  if (t==='W') return true;
  return '#=-'.includes(t);
}
function isHazard(tx,ty){ return tileAt(tx,ty)==='^'; }
function isExit(tx,ty){ return tileAt(tx,ty)==='E'; }

/* --- physics --- */
function moveX(p, dx) {
  p.x += dx;
  const x1 = Math.floor(p.x/TS), x2 = Math.floor((p.x+p.w-1)/TS);
  const y1 = Math.floor(p.y/TS), y2 = Math.floor((p.y+p.h-1)/TS);
  for (let y=y1;y<=y2;y++){
    for (let x=x1;x<=x2;x++){
      if (isSolid(x,y)) {
        if (dx>0) { p.x = x*TS - p.w; p.vx=0; p.wallSide=1; return true; }
        if (dx<0) { p.x = (x+1)*TS;     p.vx=0; p.wallSide=-1; return true; }
      }
    }
  }
  return false;
}
function moveY(p, dy) {
  p.y += dy;
  const x1 = Math.floor(p.x/TS), x2 = Math.floor((p.x+p.w-1)/TS);
  const y1 = Math.floor(p.y/TS), y2 = Math.floor((p.y+p.h-1)/TS);
  for (let y=y1;y<=y2;y++){
    for (let x=x1;x<=x2;x++){
      if (isSolid(x,y)) {
        if (dy>0) { p.y = y*TS - p.h; p.vy=0; p.onGround=1; return true; }
        if (dy<0) { p.y = (y+1)*TS;   p.vy=0; return true; }
      }
    }
  }
  return false;
}

function tryCornerClip(p, dirX) {
  const x1 = Math.floor(p.x/TS), x2 = Math.floor((p.x+p.w-1)/TS);
  const y1 = Math.floor(p.y/TS), y2 = Math.floor((p.y+p.h-1)/TS);
  let weakX = -1;
  const tx = dirX>0 ? x2+1 : x1-1;
  for (let y=y1;y<=y2;y++) if (tileAt(tx,y)==='W') weakX = tx;
  if (weakX<0) return false;
  // check if the other side is open
  const destX = dirX>0 ? weakX+1 : weakX-1;
  for (let y=y1;y<=y2;y++) if ('#=-L'.includes(tileAt(destX,y))) return false;
  p.x = dirX>0 ? (weakX+1)*TS+1 : weakX*TS-p.w-1;
  G.glitchFx=16; G.shake=6; flashScreen();
  sfx('clip'); showMsg('CORNER CLIP',60);
  return true;
}

function flashScreen() {
  const el = document.getElementById('flash');
  el.classList.remove('flash-on'); void el.offsetWidth; el.classList.add('flash-on');
}

/* --- update --- */
function killPlayer() {
  if (!G.player.alive) return;
  G.player.alive = 0;
  G.player.deadTimer = 50;
  G.deaths++;
  sfx('die');
  G.shake = 8;
}

function respawn() {
  loadLevel(G.level, true);
}

function update() {
  if (G.paused || G.win) return;
  G.t++;

  if (pressed.pause)   { pressed.pause=0; G.paused=1; }
  if (pressed.respawn)  { pressed.respawn=0; respawn(); return; }

  if (G.glitchFx>0) G.glitchFx--;
  if (G.shake>0) G.shake--;
  if (G.msgTimer>0) G.msgTimer--;
  if (G.corruptCool>0) G.corruptCool--;

  const p = G.player;

  if (!p.alive) {
    input.clearPressed(); // no queued jump/glitch after respawn
    p.deadTimer--;
    if (p.deadTimer<=0) respawn();
    return;
  }

  // glitch toggle
  if (pressed.glitch) {
    pressed.glitch=0;
    if (G.corruptCool<=0) {
      G.corrupt ^= 1;
      G.corruptCool=12; G.glitchFx=18; G.shake=4; flashScreen();
      sfx('glitch');
      showMsg(G.corrupt?'CORRUPTION ON':'CORRUPTION OFF',50);
    }
  }

  const dir = (keys.right?1:0) - (keys.left?1:0);
  const accel = p.onGround ? 0.5 : 0.32;
  const fric  = p.onGround ? 0.5 : 0.12;
  if (dir) { p.vx += dir*accel; p.facing = dir; }
  else { if (p.vx>0) p.vx=Math.max(0,p.vx-fric); else if (p.vx<0) p.vx=Math.min(0,p.vx+fric); }
  const maxV = 1.8;
  if (p.vx>maxV) p.vx=maxV; if (p.vx<-maxV) p.vx=-maxV;

  p.crouch = keys.down && p.onGround ? 1 : 0;

  // jump buffer + coyote
  if (pressed.jump) { pressed.jump=0; p.jumpBuf=8; }
  if (p.onGround) p.coyote=8; else if (p.coyote>0) p.coyote--;
  if (p.jumpBuf>0) p.jumpBuf--;

  p.wallSide=0;
  const wasOnGround = p.onGround;
  p.onGround=0;
  moveX(p, p.vx);

  // weak wall detection (for corner-clip)
  let touchingWeak = false;
  if (dir) {
    const probeX = dir>0 ? Math.floor((p.x+p.w)/TS) : Math.floor((p.x-1)/TS);
    const py1 = Math.floor(p.y/TS), py2 = Math.floor((p.y+p.h-1)/TS);
    for (let y=py1;y<=py2;y++) if (tileAt(probeX,y)==='W') { touchingWeak=true; break; }
  }
  if (touchingWeak) p.pressedWallFrames++;
  else p.pressedWallFrames=0;

  // jump
  let didJump=0;
  if (p.jumpBuf>0 && p.coyote>0) {
    p.vy=-4.1; p.jumpBuf=0; p.coyote=0;
    sfx('jump'); didJump=1;
  }
  // corner-clip on jump or held long enough
  if (touchingWeak && p.pressedWallFrames>=2 && didJump)
    if (tryCornerClip(p,dir)) p.pressedWallFrames=0;
  if (touchingWeak && p.pressedWallFrames>=20)
    if (tryCornerClip(p,dir)) p.pressedWallFrames=0;

  p.vy += 0.22; // gravity
  if (p.vy>4.5) p.vy=4.5;
  if (!keys.jump && p.vy<-1.2) p.vy+=0.18; // variable jump height

  moveY(p, p.vy);
  if (p.onGround && !wasOnGround) sfx('land');

  if (p.y > G.height*TS+40 || p.x < -20 || p.x > G.width*TS+20) killPlayer();

  // tile collisions
  const px1=Math.floor(p.x/TS), px2=Math.floor((p.x+p.w-1)/TS);
  const py1=Math.floor(p.y/TS), py2=Math.floor((p.y+p.h-1)/TS);
  for (let y=py1;y<=py2;y++) for (let x=px1;x<=px2;x++) {
    if (isHazard(x,y)) killPlayer();
    if (isExit(x,y)) { sfx('win'); G.glitchFx=60; flashScreen(); nextLevel(); return; }
  }

  // pickups & triggers
  for (const e of G.entities) {
    if (e.taken) continue;
    const ew = (e.type==='check'||e.type==='button'||e.type==='sign') ? 16 : 8;
    const eh = e.type==='button' ? 8 : (e.type==='check'||e.type==='sign') ? 16 : 8;
    if (!(p.x<e.x+ew && p.x+p.w>e.x && p.y<e.y+eh && p.y+p.h>e.y)) continue;

    if (e.type==='coin') { e.taken=1; G.coins++; sfx('coin'); }
    else if (e.type==='orb') {
      e.taken=1; G.invTotal++;
      const prev = G.inv;
      G.inv = (G.inv+1) & 7; // 3-bit wrap
      if (prev===7 && G.inv===0 && G.invTotal>=8) {
        sfx('overflow'); flashScreen(); G.glitchFx=24; G.shake=6;
        showMsg('INVENTORY OVERFLOW! GATE OPENS',100); G.hasKey=1;
      } else sfx('coin');
    }
    else if (e.type==='key')    { e.taken=1; G.hasKey=1; sfx('unlock'); showMsg('KEY ACQUIRED',60); }
    else if (e.type==='check')  { if(!e.hit){e.hit=1; G.checkpoint={level:G.level,x:p.x,y:p.y,invTotal:G.invTotal,inv:G.inv,hasKey:G.hasKey}; sfx('check'); showMsg('CHECKPOINT',60);} }
    else if (e.type==='button') { if(G.corruptCool<=0){G.corrupt^=1; G.corruptCool=30; G.glitchFx=20; flashScreen(); sfx('glitch'); showMsg(G.corrupt?'CORRUPTION ON':'CORRUPTION OFF',50);} }
    else if (e.type==='sign')   { showMsg(e.msg,120); }
  }

  // camera lerp
  const tx = p.x-W/2, ty = p.y-H/2;
  G.cam.x += (tx-G.cam.x)*.18;
  G.cam.y += (ty-G.cam.y)*.18;
  G.cam.x = Math.max(0, Math.min(G.cam.x, G.width*TS-W));
  G.cam.y = Math.max(0, Math.min(G.cam.y, G.height*TS-H));
  p.anim++;
}

/* --- render --- */
function fillRect(x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(x|0,y|0,w|0,h|0); }
function px(x,y,c){ ctx.fillStyle=c; ctx.fillRect(x|0,y|0,1,1); }

function drawTile(t, sx, sy) {
  switch(t) {
    case '#': {
      fillRect(sx,sy,16,16,'#3a1a5e');
      fillRect(sx,sy,16,2,'#5a2a8e');
      fillRect(sx,sy+14,16,2,'#1a0a3e');
      fillRect(sx,sy+7,16,1,'#1a0a3e');
      fillRect(sx+7,sy,1,7,'#1a0a3e');
      fillRect(sx+3,sy+8,1,8,'#1a0a3e');
      break;
    }
    case '=': {
      fillRect(sx,sy,16,16,'#2a2a5e');
      fillRect(sx,sy,16,2,'#4a4a8e');
      fillRect(sx,sy+14,16,2,'#0a0a3e');
      break;
    }
    case '-': {
      fillRect(sx,sy,16,4,'#4a4a8e');
      fillRect(sx,sy+4,16,1,'#0a0a3e');
      break;
    }
    case 'W': {
      fillRect(sx,sy,16,16,'#3a1a5e');
      fillRect(sx,sy,16,2,'#5a2a8e');
      fillRect(sx,sy+14,16,2,'#1a0a3e');
      ctx.fillStyle='#ff4cff';
      ctx.fillRect(sx+3,sy+2,1,4); ctx.fillRect(sx+4,sy+5,1,3); ctx.fillRect(sx+5,sy+8,1,2);
      ctx.fillRect(sx+10,sy+1,1,3); ctx.fillRect(sx+11,sy+4,1,4); ctx.fillRect(sx+12,sy+8,1,5);
      ctx.fillRect(sx+7,sy+10,1,5);
      if ((G.t>>2)%8===0) fillRect(sx,sy,16,16,'#ff2bff22');
      break;
    }
    case 'L': {
      if (G.hasKey) {
        fillRect(sx+2,sy,12,1,'#3a1a4a');
        fillRect(sx+2,sy+15,12,1,'#3a1a4a');
        fillRect(sx+2,sy+1,1,14,'#3a1a4a');
        fillRect(sx+13,sy+1,1,14,'#3a1a4a');
        if ((G.t>>2)%4===0) px(sx+5+(G.t%6), sy+8, '#ff2bff44');
      } else {
        fillRect(sx+2,sy,12,16,'#7a3aff');
        fillRect(sx+2,sy,12,2,'#bda6ff');
        fillRect(sx+9,sy+8,2,3,'#ffd700');
      }
      break;
    }
    case 'E': {
      fillRect(sx+2,sy,12,16,'#0e3');
      fillRect(sx+2,sy,12,2,'#9fb');
      ctx.fillStyle='#000'; ctx.fillRect(sx+8,sy+8,2,3);
      const a = 0.4 + 0.3*Math.sin(G.t*0.2);
      ctx.fillStyle = 'rgba(0,255,128,'+a+')';
      ctx.fillRect(sx-2,sy-2,20,20);
      break;
    }
    case '^': {
      ctx.fillStyle='#aaa';
      for (let i=0;i<4;i++){
        const x0 = sx+i*4;
        ctx.beginPath();
        ctx.moveTo(x0, sy+16);
        ctx.lineTo(x0+2, sy+8);
        ctx.lineTo(x0+4, sy+16);
        ctx.fill();
      }
      ctx.fillStyle='#fff';
      ctx.fillRect(sx+1,sy+14,1,1);
      ctx.fillRect(sx+5,sy+14,1,1);
      ctx.fillRect(sx+9,sy+14,1,1);
      ctx.fillRect(sx+13,sy+14,1,1);
      break;
    }
    case 'I': {
      if (G.corrupt) {
        fillRect(sx,sy,16,16,'#ff2bff');
        fillRect(sx,sy,16,2,'#ffaaff');
        fillRect(sx,sy+14,16,2,'#aa00aa');
        for (let i=0;i<16;i+=2) px(sx+i, sy+1, '#fff');
        for (let i=1;i<16;i+=4) px(sx+i, sy+8, '#fff');
      } else {
        ctx.strokeStyle='#ff2bff22';
        ctx.fillStyle='#ff2bff10';
        ctx.fillRect(sx,sy,16,16);
        if ((G.t>>3)%4===0) {
          px(sx+(G.t%16), sy+ ((G.t>>1)%16), '#ff2bff44');
        }
        for (let i=0;i<16;i+=4){ px(sx+i, sy, '#ff2bff44'); px(sx+i, sy+15, '#ff2bff44'); px(sx, sy+i, '#ff2bff44'); px(sx+15, sy+i, '#ff2bff44'); }
      }
      break;
    }
    case 'V': {
      if (!G.corrupt) {
        fillRect(sx,sy,16,16,'#2af0ff');
        fillRect(sx,sy,16,2,'#aaffff');
        fillRect(sx,sy+14,16,2,'#0088aa');
        for (let i=0;i<16;i+=2) px(sx+i, sy+1, '#fff');
        for (let i=1;i<16;i+=4) px(sx+i, sy+8, '#000');
      } else {
        ctx.fillStyle='#2af0ff10';
        ctx.fillRect(sx,sy,16,16);
        for (let i=0;i<16;i+=4){ px(sx+i, sy, '#2af0ff44'); px(sx+i, sy+15, '#2af0ff44'); px(sx, sy+i, '#2af0ff44'); px(sx+15, sy+i, '#2af0ff44'); }
      }
      break;
    }
    case 'F': {
      const wx = Math.floor((sx + (G.cam.x|0))/TS);
      const wy = Math.floor((sy + (G.cam.y|0))/TS);
      const phase = (G.t + wx*7 + wy*11) % 32;
      const solid = phase < 10;
      if (solid) {
        fillRect(sx,sy,16,4,'#a6ff2a');
        fillRect(sx,sy+4,16,1,'#1a3300');
      } else {
        const a = Math.max(0, 1 - phase/8);
        ctx.fillStyle = 'rgba(166,255,42,'+(a*0.4)+')';
        ctx.fillRect(sx,sy,16,4);
      }
      break;
    }
  }
}

function drawBg() {
  const bgs = ['#160028','#001a22','#1a0014','#000','#100020'];
  const bg = bgs[G.level%bgs.length];
  fillRect(0,0,W,H,bg);
  ctx.fillStyle = '#ff2bff22';
  for (let i=0;i<24;i++){
    const x = ((i*73 - G.cam.x*0.2) % W + W) % W;
    const y = (i*41) % H;
    ctx.fillRect(x|0,y|0,1,1);
  }
  ctx.fillStyle = '#2af0ff22';
  for (let i=0;i<18;i++){
    const x = ((i*109 - G.cam.x*0.4) % W + W) % W;
    const y = (i*53 + 23) % H;
    ctx.fillRect(x|0,y|0,1,1);
  }
  if (G.corrupt) {
    ctx.fillStyle = '#ff2bff22';
    for (let x=0;x<W;x+=8) ctx.fillRect(x,0,1,H);
    for (let y=0;y<H;y+=8) ctx.fillRect(0,y,W,1);
  }
}

function drawTiles() {
  const cx = G.cam.x|0, cy = G.cam.y|0;
  const x0 = Math.max(0, Math.floor(cx/TS));
  const y0 = Math.max(0, Math.floor(cy/TS));
  const x1 = Math.min(G.width-1, Math.ceil((cx+W)/TS));
  const y1 = Math.min(G.height-1, Math.ceil((cy+H)/TS));
  for (let y=y0;y<=y1;y++){
    for (let x=x0;x<=x1;x++){
      const t = G.tiles[y][x];
      if (t==='.'||t==='P'||t==='c'||t==='o'||t==='K'||t==='S'||t==='B'||t==='?') continue;
      drawTile(t, x*TS - cx, y*TS - cy);
    }
  }
}

function drawEntities() {
  const cx = G.cam.x|0, cy = G.cam.y|0;
  for (const e of G.entities) {
    if (e.taken) continue;
    const sx = e.x - cx, sy = e.y - cy;
    if (sx<-32||sx>W+32||sy<-32||sy>H+32) continue;
    if (e.type==='coin') {
      const f = (G.t>>3)%4;
      const w = [6,4,2,4][f];
      ctx.fillStyle='#ffd700';
      ctx.fillRect(sx + (8-w)/2 -1, sy, w, 8);
      ctx.fillStyle='#fff8a0'; ctx.fillRect(sx+3,sy+1,1,2);
    } else if (e.type==='orb') {
      const a = 0.6+0.4*Math.sin(G.t*0.18 + e.ox);
      ctx.fillStyle = 'rgba(255,43,255,'+a+')';
      ctx.fillRect(sx-1,sy-1,10,10);
      ctx.fillStyle='#ff8aff'; ctx.fillRect(sx+1,sy+1,6,6);
      ctx.fillStyle='#fff'; ctx.fillRect(sx+2,sy+2,2,2);
    } else if (e.type==='key') {
      ctx.fillStyle='#ffd700';
      ctx.fillRect(sx+1,sy,3,3); ctx.fillRect(sx,sy+1,5,1);
      ctx.fillRect(sx+2,sy+3,1,5); ctx.fillRect(sx+3,sy+6,2,1); ctx.fillRect(sx+3,sy+8,2,1);
    } else if (e.type==='check') {
      const c = e.hit ? '#0e3' : '#888';
      ctx.fillStyle=c; ctx.fillRect(sx+6,sy,2,16);
      ctx.fillRect(sx+8,sy+1,8,5);
      if ((G.t>>4)&1) ctx.fillRect(sx+5,sy-1,4,1);
    } else if (e.type==='button') {
      const c = G.corrupt ? '#ff2bff' : '#a6ff2a';
      ctx.fillStyle=c; ctx.fillRect(sx+2,sy+4,12,4); ctx.fillRect(sx+4,sy+2,8,2);
      ctx.fillStyle='#fff'; ctx.fillRect(sx+7,sy+4,2,1);
    } else if (e.type==='sign') {
      ctx.fillStyle='#a96'; ctx.fillRect(sx+7,sy+8,2,8);
      ctx.fillStyle='#cd9'; ctx.fillRect(sx+2,sy+2,12,8);
      ctx.fillStyle='#000'; ctx.fillRect(sx+5,sy+4,2,2); ctx.fillRect(sx+9,sy+4,2,2);
      ctx.fillRect(sx+6,sy+7,4,1);
    }
  }
}

function drawPlayer() {
  const p = G.player;
  if (!p) return;
  const cx = G.cam.x|0, cy = G.cam.y|0;
  const sx = (p.x - cx)|0, sy = (p.y - cy)|0;
  if (!p.alive) {
    // explosion bits
    for (let i=0;i<10;i++){
      const a = i*0.6 + (50-p.deadTimer)*0.1;
      const r = (50 - p.deadTimer)*0.6;
      const px_ = sx + 5 + Math.cos(a)*r;
      const py_ = sy + 7 + Math.sin(a)*r;
      ctx.fillStyle = i%2 ? '#ff2bff' : '#2af0ff';
      ctx.fillRect(px_|0, py_|0, 2, 2);
    }
    return;
  }
  // body
  const flick = (G.glitchFx>0 && (G.t&1)) ? 4 : 0;
  ctx.save();
  ctx.translate(flick, 0);
  // outline
  ctx.fillStyle = '#000';
  ctx.fillRect(sx-1, sy-1, 12, 16);
  // body
  ctx.fillStyle = '#ff2a6d';
  ctx.fillRect(sx, sy+2, 10, 12);
  // head
  ctx.fillStyle = '#ffd6e0';
  ctx.fillRect(sx+1, sy, 8, 4);
  // eyes
  ctx.fillStyle = '#000';
  if (p.facing>=0) { ctx.fillRect(sx+5, sy+1, 2, 2); }
  else { ctx.fillRect(sx+3, sy+1, 2, 2); }
  // belt
  ctx.fillStyle = '#fff';
  ctx.fillRect(sx+1, sy+8, 8, 1);
  // legs (simple anim)
  const af = (Math.abs(p.vx)>0.1 && p.onGround) ? ((p.anim>>2)&1) : 0;
  ctx.fillStyle = '#1a0033';
  if (af) { ctx.fillRect(sx+1, sy+12, 3, 2); ctx.fillRect(sx+6, sy+12, 3, 2); }
  else { ctx.fillRect(sx+2, sy+12, 3, 2); ctx.fillRect(sx+5, sy+12, 3, 2); }
  ctx.restore();

  // ghost trail when glitchFx
  if (G.glitchFx>0) {
    ctx.fillStyle = '#ff2bff66'; ctx.fillRect(sx-3, sy+2, 10, 12);
    ctx.fillStyle = '#2af0ff66'; ctx.fillRect(sx+3, sy+2, 10, 12);
  }
}

// 3x5 mini font
const FONT = {
  '0':'111 101 101 101 111','1':'010 110 010 010 111','2':'111 001 111 100 111',
  '3':'111 001 111 001 111','4':'101 101 111 001 001','5':'111 100 111 001 111',
  '6':'111 100 111 101 111','7':'111 001 010 010 010','8':'111 101 111 101 111',
  '9':'111 101 111 001 111',
  'A':'111 101 111 101 101','B':'110 101 110 101 110','C':'111 100 100 100 111',
  'D':'110 101 101 101 110','E':'111 100 111 100 111','F':'111 100 111 100 100',
  'G':'111 100 101 101 111','H':'101 101 111 101 101','I':'111 010 010 010 111',
  'J':'001 001 001 101 111','K':'101 110 100 110 101','L':'100 100 100 100 111',
  'M':'101 111 111 101 101','N':'101 111 111 111 101','O':'111 101 101 101 111',
  'P':'111 101 111 100 100','Q':'111 101 101 111 011','R':'111 101 110 101 101',
  'S':'111 100 111 001 111','T':'111 010 010 010 010','U':'101 101 101 101 111',
  'V':'101 101 101 101 010','W':'101 101 111 111 101','X':'101 101 010 101 101',
  'Y':'101 101 010 010 010','Z':'111 001 010 100 111',
  ':':'000 010 000 010 000','/':'001 001 010 100 100','-':'000 000 111 000 000',
  '!':'010 010 010 000 010','?':'111 001 010 000 010','.':'000 000 000 000 010',
  ',':'000 000 000 010 100','(':'010 100 100 100 010',')':'010 001 001 001 010',
  '%':'101 001 010 100 101','+':'000 010 111 010 000','*':'000 101 010 101 000',
  ' ':'000 000 000 000 000',
  '<':'001 010 100 010 001','>':'100 010 001 010 100',
  '#':'010 111 010 111 010','=':'000 111 000 111 000',
  '\'':'010 010 000 000 000', '_':'000 000 000 000 111',
  '|':'010 010 010 010 010', '[':'110 100 100 100 110', ']':'011 001 001 001 011',
};
function text(str, x, y, color='#fff') {
  str = str.toUpperCase();
  ctx.fillStyle = color;
  let cx = x;
  for (const ch of str) {
    const def = FONT[ch] || FONT[' '];
    const rows = def.split(' ');
    for (let r=0;r<5;r++){
      for (let c=0;c<3;c++){
        if (rows[r][c]==='1') ctx.fillRect(cx+c, y+r, 1,1);
      }
    }
    cx += 4;
  }
}
function textW(str){ return str.length*4; }

function drawHud() {
  fillRect(0,0,W,12,'#000a');
  text('LV'+(G.level+1)+' '+LEVELS[G.level].name.split(':')[1].trim(), 2, 4, '#fff');
  text('$'+pad(G.coins,3), W-90, 4, '#ffd700');
  text('INV', W-60, 4, '#ff8aff');
  for (let i=0;i<7;i++){
    const filled = i < G.inv;
    fillRect(W-44 + i*3, 5, 2, 5, filled?'#ff2bff':'#330044');
  }
  text('D'+pad(G.deaths,2), W-16, 4, '#888');

  if (G.msgTimer>0 && G.message) {
    const w = textW(G.message)+8;
    const x = (W-w)/2 |0;
    fillRect(x, H-22, w, 11, '#000c');
    fillRect(x, H-22, w, 1, '#ff2bff');
    fillRect(x, H-12, w, 1, '#2af0ff');
    text(G.message, x+4, H-19, '#fff');
  }

  if (G.corrupt) {
    text('GLITCH', 2, H-8, ((G.t>>2)&1)?'#ff2bff':'#2af0ff');
  }
}
function pad(n, len) { let s = ''+n; while (s.length<len) s='0'+s; return s; }

function drawGlitchOverlay() {
  if (G.glitchFx<=0 && !G.corrupt) return;
  const lines = G.corrupt ? 6 : 12;
  for (let i=0;i<lines;i++){
    const y = (Math.random()*H)|0;
    const h = 1 + (Math.random()*3)|0;
    const dx = ((Math.random()-0.5)*8)|0;
    try {
      const img = ctx.getImageData(0, y, W, h);
      ctx.putImageData(img, dx, y);
    } catch(e){}
  }
  if (G.glitchFx>0) {
    ctx.fillStyle = 'rgba(255,43,255,0.08)';
    ctx.fillRect(0,0,W,H);
  }
}

function drawWin() {
  fillRect(0,0,W,H,'#000');
  const t = G.t;
  text('SYSTEM ESCAPED', (W-textW('SYSTEM ESCAPED'))/2, 50, ((t>>2)&1)?'#ff2bff':'#2af0ff');
  text('YOU BROKE THE GAME', (W-textW('YOU BROKE THE GAME'))/2, 70, '#fff');
  text('DEATHS: '+G.deaths, (W-textW('DEATHS: '+G.deaths))/2, 90, '#888');
  const s = ((Date.now()-G.startedAt)/1000)|0;
  const m = (s/60)|0, ss = s%60;
  const tstr = 'TIME: '+m+'M '+pad(ss,2)+'S';
  text(tstr, (W-textW(tstr))/2, 100, '#888');
  text('THANK YOU FOR PLAYING', (W-textW('THANK YOU FOR PLAYING'))/2, 130, '#0e3');
  text('PRESS R OR TAP TO RESTART', (W-textW('PRESS R OR TAP TO RESTART'))/2, 145, '#888');
  if (pressed.respawn || pressed.jump) {
    pressed.respawn=0; pressed.jump=0;
    G.win=0; G.deaths=0; G.startedAt=Date.now(); loadLevel(0,false);
  } else {
    input.clearPressed(); // glitch/pause pressed here do not carry over
  }
}

function drawPause() {
  ctx.fillStyle='rgba(0,0,0,0.7)'; ctx.fillRect(0,0,W,H);
  text('PAUSED', (W-textW('PAUSED'))/2, 60, '#fff');
  text('PRESS P TO RESUME', (W-textW('PRESS P TO RESUME'))/2, 80, '#888');
  text('PRESS R TO RESPAWN', (W-textW('PRESS R TO RESPAWN'))/2, 92, '#888');
  if (isTouch) {
    text('J = JUMP  G = GLITCH', 60, 115, '#fff');
    text('D-PAD TO MOVE', 60, 125, '#fff');
  } else {
    text('MOVE: WASD/ARROWS', 60, 112, '#fff');
    text('JUMP: SPACE/Z', 60, 120, '#fff');
    text('GLITCH: G  PAUSE: P', 60, 128, '#fff');
  }
  if (pressed.pause) { pressed.pause=0; G.paused=0; }
  if (pressed.respawn) { pressed.respawn=0; G.paused=0; respawn(); }
  input.clearPressed(); // jump/glitch pressed while paused do not queue
}

function render() {
  ctx.save();
  if (G.shake>0) {
    const sx = (Math.random()-0.5)*G.shake|0;
    const sy = (Math.random()-0.5)*G.shake|0;
    ctx.translate(sx,sy);
  }
  drawBg();
  drawTiles();
  drawEntities();
  drawPlayer();
  drawGlitchOverlay();
  ctx.restore();
  drawHud();
  if (G.win) drawWin();
  else if (G.paused) drawPause();
}

/* --- loop --- */
let last = 0, acc = 0;
const STEP = 1000/60;
function loop(ts) {
  if (!last) last = ts;
  acc += ts - last; last = ts;
  if (acc>200) acc = 200;
  while (acc >= STEP) {
    update();
    acc -= STEP;
  }
  render();
  requestAnimationFrame(loop);
}

const bootEl = document.getElementById('boot');
document.getElementById('startBtn').addEventListener('click', () => {
  bootEl.style.display = 'none';
  G.startedAt = Date.now();
  audio();
  loadLevel(0, false);
  G.bootDone = 1;
  requestAnimationFrame(loop);
});

addEventListener('keydown', ()=>{}, {once:true});

})();
