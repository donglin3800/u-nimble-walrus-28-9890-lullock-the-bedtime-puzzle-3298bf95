// breathing.js — the closing cue. Four slow breaths, then sleep.
// In for four seconds, hold for one, out for four, hold for one: ten seconds
// a breath, forty seconds all told. Nothing to win here either — the cue
// simply runs, and the words change with it: breathe in, hold, breathe out.
//
// The phase is a pure function of elapsed time, so a screenshot can sit at
// any point of a breath and show exactly what a player would see.

export const BREATHS = 4;
export const IN_SECONDS = 4;
export const HOLD_SECONDS = 1;
export const OUT_SECONDS = 4;
export const CYCLE_SECONDS = IN_SECONDS + HOLD_SECONDS + OUT_SECONDS + HOLD_SECONDS;

export const BREATH_WORDS = ['one', 'two', 'three', 'four'];

export function createBreath() {
  return {
    startedAt: null, // performance seconds; null until the cue begins
    start(nowSeconds) {
      if (this.startedAt === null) this.startedAt = nowSeconds;
    },
    /** Seconds since the cue began, or 0 before it starts. */
    elapsed(nowSeconds) {
      return this.startedAt === null ? 0 : nowSeconds - this.startedAt;
    },
    /** True once the fourth breath has fully run out. */
    done(nowSeconds) {
      return this.elapsed(nowSeconds) >= BREATHS * CYCLE_SECONDS;
    },
  };
}

/**
 * Where one breath is: its word, its count, and how full the circle is.
 * radius 0 is empty lungs, 1 is full. Holds keep the radius where it is.
 */
export function breathPhase(elapsedSeconds) {
  const total = BREATHS * CYCLE_SECONDS;
  if (elapsedSeconds >= total) {
    return { word: 'sleep well', count: 'four', radius: 0.35, finished: true, breath: BREATHS };
  }
  const breath = Math.floor(elapsedSeconds / CYCLE_SECONDS);
  const t = elapsedSeconds - breath * CYCLE_SECONDS;
  if (t < IN_SECONDS) {
    const k = t / IN_SECONDS;
    return { word: 'breathe in', count: BREATH_WORDS[breath], radius: 0.35 + 0.65 * easeInOut(k), finished: false, breath };
  }
  if (t < IN_SECONDS + HOLD_SECONDS) {
    return { word: 'hold', count: BREATH_WORDS[breath], radius: 1, finished: false, breath };
  }
  if (t < IN_SECONDS + HOLD_SECONDS + OUT_SECONDS) {
    const k = (t - IN_SECONDS - HOLD_SECONDS) / OUT_SECONDS;
    return { word: 'breathe out', count: BREATH_WORDS[breath], radius: 1 - 0.65 * easeInOut(k), finished: false, breath };
  }
  return { word: 'rest', count: BREATH_WORDS[breath], radius: 0.35, finished: false, breath };
}

function easeInOut(k) {
  return k * k * (3 - 2 * k);
}
