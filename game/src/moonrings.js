// moonrings.js — the puzzle itself: three slow rings, one moon each.
//
// A ring holds eight sleepy glyphs around its band. The player turns a ring
// (drag, or arrow keys on the selected ring) until its crescent moon rests at
// the top of the dial. When the moon is close enough it settles on its own
// with a soft snap — never a snap the player has to fight for. There is no
// wrong move: any turn is fine, and a settled ring simply stays put, glowing
// faintly, while the night deepens around it.

export const GLYPHS = ['moon', 'star', 'cloud', 'drop', 'leaf', 'feather', 'shell', 'spark'];

const TWO_PI = Math.PI * 2;
const SLOT = TWO_PI / 8;

// How close (radians) a moon must be to the top before it settles itself.
const SETTLE_WINDOW = 0.16;
// The slowest the rings are ever allowed to turn: about 40 degrees a second.
const MAX_TURN = 0.7;

/** A tiny seeded generator so a screenshot seed always deals the same night. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deal three rings: same eight glyphs, a different order on each ring. */
export function createRings(seed) {
  const rand = mulberry32(seed);
  const rings = [];
  for (let r = 0; r < 3; r++) {
    const order = [...GLYPHS];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    // Start every moon a good turn away from the top, never on it.
    const moonSlot = order.indexOf('moon');
    const startGap = (1.6 + rand() * 2.4) * (rand() < 0.5 ? 1 : -1);
    const angle = -moonSlot * SLOT + startGap;
    rings.push({
      index: r,
      glyphs: order,
      moonSlot,
      angle,
      target: angle,
      settled: false,
      glow: 0,
    });
  }
  return rings;
}

/** The angle of a ring's moon, measured from the top of the dial. */
export function moonOffset(ring) {
  let off = (ring.angle + ring.moonSlot * SLOT) % TWO_PI;
  if (off > Math.PI) off -= TWO_PI;
  if (off < -Math.PI) off += TWO_PI;
  return off;
}

/** Nudge a ring's target angle. Dragging and keys both go through here. */
export function turnRing(ring, delta) {
  if (ring.settled) return;
  ring.target += delta;
}

/**
 * Ease every ring toward its target, capped at a gentle pace, and settle any
 * moon that has drifted close to the top. Returns the rings that settled
 * during this step, so the caller can chime and dim for each one.
 */
export function updateRings(rings, dt) {
  const settledNow = [];
  for (const ring of rings) {
    if (ring.settled) {
      ring.glow = Math.min(1, ring.glow + dt * 0.5);
      continue;
    }
    const diff = ring.target - ring.angle;
    const step = Math.max(-MAX_TURN * dt, Math.min(MAX_TURN * dt, diff * 3.2 * dt));
    ring.angle += step;
    if (Math.abs(moonOffset(ring)) < SETTLE_WINDOW && Math.abs(diff) < 0.05) {
      ring.settled = true;
      ring.target = ring.angle = -ring.moonSlot * SLOT;
      ring.glow = 0.4;
      settledNow.push(ring);
    }
  }
  return settledNow;
}

export function settledCount(rings) {
  return rings.filter((r) => r.settled).length;
}

export function allSettled(rings) {
  return rings.every((r) => r.settled);
}
