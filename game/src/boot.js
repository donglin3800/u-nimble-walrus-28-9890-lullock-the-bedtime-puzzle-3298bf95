// boot.js — the entry point. It builds the night, listens, and runs the loop.
//
// One session, three acts:
//   play    — turn the rings, settle the moons, watch the night deepen
//   breath  — four slow breaths once every moon is home
//   done    — "Sleep well.", with a soft way back in
//
// Pointer drag turns the ring under the finger; arrow keys nudge the
// selected ring (click a ring, or press 1 / 2 / 3, to select it). The wheel
// never hurries: the rings ease, capped slow, however hard you drag.

import { createRings, updateRings, settledCount, allSettled, turnRing, mulberry32 } from './moonrings.js';
import { dimFor, paletteFor, makeStars } from './nightfall.js';
import { createLullaby } from './lullaby.js';
import { createBreath, breathPhase } from './breathing.js';
import { drawScene, dialGeometry } from './paint.js';
import { readShot, applyShot } from './shots.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const hintEl = document.getElementById('hint');
const moonsEl = document.getElementById('moons');
const breathEl = document.getElementById('breath');
const breathWordEl = document.getElementById('breath-word');
const breathCountEl = document.getElementById('breath-count');
const goodnightEl = document.getElementById('goodnight');
const soundBtn = document.getElementById('sound-btn');
const againBtn = document.getElementById('again-btn');

const shot = readShot();
const seed = shot ? shot.seed : (Date.now() % 2147483647);

const state = {
  rings: createRings(seed),
  stars: makeStars(seed, 90, mulberry32(seed + 101)),
  phase: 'play', // 'play' | 'breath' | 'done'
  elapsed: 0, // seconds since the session began
  selected: 0, // which ring the arrow keys turn
  breath: createBreath(),
  lullaby: createLullaby(),
  lastBreathWord: '',
  lastBreathCount: '',
  lastSwellUp: null,
};

if (shot) applyShot(state, shot);
syncMoonDots();
syncPhaseDom();

/**
 * Make the words match the phase the session starts in. A screenshot shot
 * can open mid-session (two moons home, or already breathing), and the
 * frame loop only changes the words when the phase changes — so the opening
 * state has to be set once, here, before the first frame.
 */
function syncPhaseDom() {
  if (state.phase === 'play') {
    hintEl.textContent = hintFor();
    hintEl.classList.remove('hidden');
    breathEl.classList.add('hidden');
    goodnightEl.classList.add('hidden');
    againBtn.classList.add('hidden');
  } else if (state.phase === 'breath') {
    hintEl.classList.add('hidden');
    breathEl.classList.remove('hidden');
    goodnightEl.classList.add('hidden');
    againBtn.classList.add('hidden');
  } else {
    hintEl.classList.add('hidden');
    breathEl.classList.add('hidden');
    goodnightEl.classList.remove('hidden');
    againBtn.classList.remove('hidden');
  }
}

function syncMoonDots() {
  const dots = moonsEl.querySelectorAll('.moon-dot');
  dots.forEach((dot, i) => {
    dot.classList.toggle('lit', state.rings[i].settled);
  });
}

function hintFor() {
  const n = settledCount(state.rings);
  if (n === 0) return 'Drag a ring, slowly. Bring its moon to the top.';
  if (n === 1) return 'One moon resting. The night is deepening.';
  if (n === 2) return 'Two moons resting. Almost dark now.';
  return 'All three moons home. Breathe with the light.';
}

/** Resize the canvas to the window, keeping the drawing crisp. */
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

let viewSize = fitCanvas();
window.addEventListener('resize', () => {
  viewSize = fitCanvas();
});

/** Which ring, if any, is under this point on the dial. */
function ringAt(x, y) {
  const geo = dialGeometry(viewSize.w, viewSize.h);
  const dx = x - geo.cx;
  const dy = y - geo.cy;
  const dist = Math.hypot(dx, dy);
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dist - geo.radii[i]) <= geo.band * 0.75) return i;
  }
  return -1;
}

// ---- pointer: drag a ring, slowly, however far the hand moves ----
let drag = null;

canvas.addEventListener('pointerdown', (event) => {
  state.lullaby.wake();
  if (state.phase !== 'play') return;
  const ringIndex = ringAt(event.clientX, event.clientY);
  if (ringIndex === -1) return;
  state.selected = ringIndex;
  const geo = dialGeometry(viewSize.w, viewSize.h);
  drag = {
    ring: ringIndex,
    lastAngle: Math.atan2(event.clientY - geo.cy, event.clientX - geo.cx),
  };
  canvas.classList.add('dragging');
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const geo = dialGeometry(viewSize.w, viewSize.h);
  const angle = Math.atan2(event.clientY - geo.cy, event.clientX - geo.cx);
  let delta = angle - drag.lastAngle;
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  // Cap each move's turn, so a fast flick still turns the ring gently.
  delta = Math.max(-0.12, Math.min(0.12, delta));
  drag.lastAngle = angle;
  turnRing(state.rings[drag.ring], delta);
});

function endDrag() {
  drag = null;
  canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// ---- keyboard: 1/2/3 selects a ring, arrows turn it, gently ----
window.addEventListener('keydown', (event) => {
  state.lullaby.wake();
  if (state.phase !== 'play') return;
  if (event.key >= '1' && event.key <= '3') {
    state.selected = Number(event.key) - 1;
    return;
  }
  if (event.key === 'ArrowLeft') {
    turnRing(state.rings[state.selected], -0.09);
    event.preventDefault();
  } else if (event.key === 'ArrowRight') {
    turnRing(state.rings[state.selected], 0.09);
    event.preventDefault();
  }
});

// ---- buttons ----
soundBtn.addEventListener('click', () => {
  state.lullaby.wake();
  const on = !state.lullaby.on;
  state.lullaby.setOn(on);
  soundBtn.textContent = on ? 'sound on' : 'sound off';
  soundBtn.setAttribute('aria-pressed', String(on));
});

againBtn.addEventListener('click', () => {
  state.rings = createRings((Date.now() % 2147483647) || 7);
  state.phase = 'play';
  state.elapsed = 0;
  state.breath = createBreath();
  state.lastBreathWord = '';
  state.lastBreathCount = '';
  goodnightEl.classList.add('hidden');
  breathEl.classList.add('hidden');
  againBtn.classList.add('hidden');
  hintEl.classList.remove('hidden');
  hintEl.textContent = hintFor();
  syncMoonDots();
});

// ---- the loop ----
let lastNow = performance.now() / 1000;

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, Math.max(0, now - lastNow));
  lastNow = now;
  state.elapsed += dt;

  if (state.phase === 'play') {
    const settled = updateRings(state.rings, dt);
    for (const ring of settled) {
      state.lullaby.chime();
      syncMoonDots();
      hintEl.textContent = hintFor();
    }
    if (allSettled(state.rings)) {
      state.phase = 'breath';
      state.breath.start(now);
      hintEl.classList.add('hidden');
      breathEl.classList.remove('hidden');
    }
  }

  const breathing = state.phase !== 'play';
  const dim = dimFor(settledCount(state.rings), 3, state.elapsed, breathing);
  state.lullaby.setQuiet(dim);

  let breathRadius = 0.35;
  if (state.phase === 'breath') {
    const phase = breathPhase(state.breath.elapsed(now));
    breathRadius = phase.radius;
    if (phase.word !== state.lastBreathWord || phase.count !== state.lastBreathCount) {
      breathWordEl.textContent = phase.word;
      breathCountEl.textContent = phase.count;
      const up = phase.word === 'breathe in';
      if (up !== state.lastSwellUp) {
        state.lullaby.swell(up);
        state.lastSwellUp = up;
      }
      state.lastBreathWord = phase.word;
      state.lastBreathCount = phase.count;
    }
    if (state.breath.done(now)) {
      state.phase = 'done';
      breathEl.classList.add('hidden');
      goodnightEl.classList.remove('hidden');
      againBtn.classList.remove('hidden');
    }
  }

  drawScene(ctx, {
    w: viewSize.w,
    h: viewSize.h,
    time: now,
    rings: state.rings,
    stars: state.stars,
    palette: paletteFor(dim),
    phase: state.phase,
    moonFullness: settledCount(state.rings) / 3,
    breathRadius,
  });

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
