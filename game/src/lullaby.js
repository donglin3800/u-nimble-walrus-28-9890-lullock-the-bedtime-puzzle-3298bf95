// lullaby.js — sound the game makes itself: no audio files, no network.
// A soft pad hums underneath everything (two low sines through a low-pass
// filter, barely there), a single chime marks a moon settling, and the whole
// thing gets quieter as the night deepens. Sound only ever starts after the
// player's first touch or keypress, as browsers require, and it starts off.

export function createLullaby() {
  const lull = {
    ctx: null,
    master: null,
    padGain: null,
    on: false,
    ready: false,

    /** Build the audio graph on the first gesture. Safe to call repeatedly. */
    wake() {
      if (lull.ready) {
        if (lull.ctx.state === 'suspended') lull.ctx.resume();
        return;
      }
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);

        // The pad: a low fifth, two sines and a slow-breathing third voice.
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        const padGain = ctx.createGain();
        padGain.gain.value = 0.5;
        padGain.connect(filter);
        filter.connect(master);
        for (const [freq, gain] of [[130.81, 0.5], [196.0, 0.32], [261.63, 0.12]]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.value = gain;
          osc.connect(g);
          g.connect(padGain);
          osc.start();
        }
        // One oscillator swells and ebbs on a slow breath of its own.
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.07;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.18;
        lfo.connect(lfoGain);
        lfoGain.connect(padGain.gain);
        lfo.start();

        lull.ctx = ctx;
        lull.master = master;
        lull.padGain = padGain;
        lull.ready = true;
        if (lull.on) lull.master.gain.setTargetAtTime(0.12, ctx.currentTime, 1.5);
      } catch {
        // Silence is a fine fallback for a bedtime game.
        lull.ready = false;
      }
    },

    setOn(on) {
      lull.on = on;
      if (!lull.ready) {
        if (on) lull.wake();
        return;
      }
      const target = on ? 0.12 : 0;
      lull.master.gain.setTargetAtTime(target, lull.ctx.currentTime, 1.2);
    },

    /** The night deepens: the pad sinks from a whisper to almost nothing. */
    setQuiet(dim) {
      if (!lull.ready || !lull.on) return;
      const level = 0.12 * (1 - dim * 0.85);
      lull.master.gain.setTargetAtTime(level, lull.ctx.currentTime, 2.0);
    },

    /** One soft chime when a moon settles: a high sine that fades away. */
    chime() {
      if (!lull.ready || !lull.on) return;
      const t = lull.ctx.currentTime;
      const osc = lull.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 523.25;
      const g = lull.ctx.createGain();
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      osc.connect(g);
      g.connect(lull.master);
      osc.start(t);
      osc.stop(t + 3.4);
    },

    /** A low swell that rises with the breath and falls as it leaves. */
    swell(up) {
      if (!lull.ready || !lull.on) return;
      const t = lull.ctx.currentTime;
      const osc = lull.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = up ? 220 : 196;
      const g = lull.ctx.createGain();
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.07, t + 2.0);
      g.gain.linearRampToValueAtTime(0.0, t + 4.0);
      osc.connect(g);
      g.connect(lull.master);
      osc.start(t);
      osc.stop(t + 4.1);
    },
  };
  return lull;
}
