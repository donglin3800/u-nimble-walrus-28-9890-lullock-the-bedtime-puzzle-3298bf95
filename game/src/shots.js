// shots.js — the maker's screenshots, as states of the game itself.
//
// ?shot=start  the first turn: dusk sky, thin crescent, no moon settled
// ?shot=dusk   late in the session: two moons settled, the night deep down
// ?shot=breath the closing cue: the dial faded, the breathing circle full
//
// A seed keeps the deal the same every time (?seed=7 is the house seed for
// the screenshots). Without ?shot the game simply starts fresh, as a player
// would find it. These presets only set state — they never draw anything
// the game cannot draw on its own.

import { CYCLE_SECONDS } from './breathing.js';

const TWO_PI = Math.PI * 2;
const SLOT = TWO_PI / 8;

export function readShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || '7') || 7;
  return { name: shot, seed };
}

/**
 * Put the rings, the clock and the phase where the named shot needs them.
 * `state` is the live game state; this mutates it before the first frame.
 */
export function applyShot(state, shot) {
  const { rings } = state;
  if (shot.name === 'start') {
    // Fresh deal, nothing settled, the clock at zero.
    state.elapsed = 0;
    state.phase = 'play';
    return;
  }
  if (shot.name === 'dusk') {
    // Two moons already resting at the top, the third still travelling.
    for (let i = 0; i < 2; i++) {
      const ring = rings[i];
      ring.settled = true;
      ring.glow = 1;
      ring.angle = -ring.moonSlot * SLOT;
      ring.target = ring.angle;
    }
    const third = rings[2];
    third.angle = -third.moonSlot * SLOT + 1.1;
    third.target = third.angle;
    state.elapsed = 150;
    state.phase = 'play';
    return;
  }
  if (shot.name === 'breath') {
    // All three moons home, the cue two breaths in, breathing out.
    for (const ring of rings) {
      ring.settled = true;
      ring.glow = 1;
      ring.angle = -ring.moonSlot * SLOT;
      ring.target = ring.angle;
    }
    state.elapsed = 320;
    state.phase = 'breath';
    // Early in breath two's out-breath: a full, soft circle. (A screenshot's
    // virtual clock runs a couple of seconds past the preset, so the preset
    // sits early in the out-breath to land there on capture.)
    const at = CYCLE_SECONDS + 4 + 1 + 0.5;
    state.breath.startedAt = -at;
    return;
  }
  // An unknown ?shot is ignored: the game starts fresh.
}
