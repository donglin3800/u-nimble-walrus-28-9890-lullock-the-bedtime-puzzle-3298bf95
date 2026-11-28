// nightfall.js — the slow dimming. One number, 0 to 1, drives the whole
// night: the sky darkens, the horizon glow cools, the stars come out, the
// words soften. It moves only with the puzzle — a settled moon deepens it —
// plus a whisper of time, so the room never jumps from bright to dark.
//
// dim 0    dusk, warm horizon, few stars, everything readable
// dim 0.5  late evening, the moon high, stars out
// dim 1    deep night, near-black sky, the dial a faint ring of light

/** Blend two hex colours by t (0 = a, 1 = b). */
function mix(hexA, hexB, t) {
  const pa = [1, 3, 5].map((i) => parseInt(hexA.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(hexB.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

export function dimFor(settled, total, elapsedSeconds, breathing) {
  const byPuzzle = (settled / total) * 0.72;
  const byTime = Math.min(0.13, elapsedSeconds / 600);
  const base = Math.min(1, 0.12 + byPuzzle + byTime);
  return breathing ? Math.min(1, base + 0.15) : base;
}

/** Every colour the painter needs, for one dim level. */
export function paletteFor(dim) {
  return {
    skyTop: mix('#39447a', '#070a1c', dim),
    skyBottom: mix('#232a52', '#04050e', dim),
    horizon: mix('#c98f5a', '#3a3f6e', dim),
    horizonAlpha: 0.5 * (1 - dim * 0.8),
    ringStroke: `rgba(232, 228, 255, ${0.62 - dim * 0.3})`,
    ringFill: `rgba(20, 24, 50, ${0.28 + dim * 0.22})`,
    glyph: `rgba(233, 230, 245, ${0.92 - dim * 0.3})`,
    moonGold: '#f4e8c0',
    settledGlow: `rgba(244, 232, 192, ${0.5})`,
    marker: `rgba(244, 232, 192, ${0.9 - dim * 0.25})`,
    starAlpha: 0.15 + dim * 0.75,
    centreMoon: mix('#efe3b8', '#c9c2a0', dim),
    vignette: 0.25 + dim * 0.45,
  };
}

/** Seeded star field: fixed points, so the night never rearranges itself. */
export function makeStars(seed, count, rand) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.85,
      r: 0.6 + rand() * 1.5,
      twinkle: 0.5 + rand() * 2.5,
      phase: rand() * Math.PI * 2,
    });
  }
  return stars;
}
