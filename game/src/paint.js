// paint.js — everything the eye sees, drawn on one canvas.
//
// The dial is three concentric rings around a moon that waxes as moons
// settle: a thin crescent at the start, full by the time the breathing cue
// begins. The sky is a vertical gradient with a warm horizon that cools as
// the night deepens; the stars only come out once the room has dimmed. All
// glyphs are drawn paths — no font, no image, nothing to fetch.

import { GLYPHS } from './moonrings.js';

const TWO_PI = Math.PI * 2;

/** Off-screen canvas for the centre moon, so its shadow disc erases only
 * the moon itself and never the sky behind it. */
const moonCanvas = document.createElement('canvas');

/** Dial geometry for a viewport: centre, radii and band width. */
export function dialGeometry(w, h) {
  const outer = Math.min(w * 0.44, h * 0.28);
  const cx = w / 2;
  const cy = h * 0.57;
  return {
    cx,
    cy,
    outer,
    radii: [outer * 0.52, outer * 0.76, outer],
    band: outer * 0.2,
    glyphR: outer * 0.062,
  };
}

export function drawScene(ctx, view) {
  const { w, h, time } = view;
  const pal = view.palette;
  drawSky(ctx, view);
  drawStars(ctx, view, time);
  drawDial(ctx, view, time);
  drawVignette(ctx, w, h, pal.vignette);
  if (view.phase !== 'play') drawBreathCircle(ctx, view, time);
}

function drawSky(ctx, view) {
  const { w, h, palette } = view;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, palette.skyTop);
  g.addColorStop(0.62, palette.skyBottom);
  g.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // The warm horizon behind the dial, cooling as the night deepens.
  const horizon = ctx.createRadialGradient(
    w / 2, h * 0.62, 0,
    w / 2, h * 0.62, Math.max(w, h) * 0.55,
  );
  horizon.addColorStop(0, palette.horizon);
  horizon.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = palette.horizonAlpha;
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}

function drawStars(ctx, view, time) {
  const { w, h, palette, stars } = view;
  ctx.save();
  for (const s of stars) {
    const tw = 0.55 + 0.45 * Math.sin(time * s.twinkle + s.phase);
    ctx.globalAlpha = palette.starAlpha * tw;
    ctx.fillStyle = '#e8e6ff';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function drawDial(ctx, view, time) {
  const { rings, palette, phase, moonFullness } = view;
  const geo = dialGeometry(view.w, view.h);
  const fade = phase === 'play' ? 1 : 0.16;
  ctx.save();
  ctx.globalAlpha = fade;

  // The moon at the centre, waxing as moons settle.
  drawCentreMoon(ctx, geo, palette, moonFullness, time);

  // The top marker: the place every moon is travelling to.
  drawMarker(ctx, geo, palette);

  for (let i = 0; i < rings.length; i++) {
    drawRing(ctx, geo, rings[i], palette, time);
  }
  ctx.restore();
}

function drawCentreMoon(ctx, geo, palette, fullness, time) {
  const r = geo.outer * 0.34;
  const breathe = 1 + 0.02 * Math.sin(time * 0.5);
  const rr = r * breathe;
  // Paint the moon on its own canvas: a full disc, then the shadow disc
  // erased out of it, so the crescent is one moon, not two discs, and the
  // erasure never touches the sky behind it.
  const pad = rr * 1.7;
  const size = Math.ceil((rr + pad) * 2);
  if (moonCanvas.width !== size) {
    moonCanvas.width = size;
    moonCanvas.height = size;
  }
  const m = moonCanvas.getContext('2d');
  m.clearRect(0, 0, size, size);
  m.save();
  m.translate(size / 2, size / 2);
  m.shadowColor = palette.moonGold;
  m.shadowBlur = 26 + fullness * 22;
  m.fillStyle = palette.centreMoon;
  m.beginPath();
  m.arc(0, 0, rr, 0, TWO_PI);
  m.fill();
  m.shadowBlur = 0;
  m.globalCompositeOperation = 'destination-out';
  // The shadow slides away as the moon waxes: close at the start (a thin
  // crescent), gone by the end (a full moon).
  m.beginPath();
  m.arc(rr * (0.45 + 1.35 * fullness), -rr * 0.12, rr * 1.0, 0, TWO_PI);
  m.fill();
  m.restore();
  ctx.drawImage(moonCanvas, geo.cx - size / 2, geo.cy - size / 2);
}

function drawMarker(ctx, geo, palette) {
  const y = geo.cy - geo.outer - geo.band * 0.62;
  ctx.save();
  ctx.fillStyle = palette.marker;
  ctx.beginPath();
  ctx.moveTo(geo.cx, y - 9);
  ctx.lineTo(geo.cx + 7, y + 5);
  ctx.lineTo(geo.cx, y + 11);
  ctx.lineTo(geo.cx - 7, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRing(ctx, geo, ring, palette, time) {
  const r = geo.radii[ring.index];
  const band = geo.band;
  ctx.save();

  // Band and rim.
  ctx.fillStyle = palette.ringFill;
  ctx.strokeStyle = palette.ringStroke;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(geo.cx, geo.cy, r, 0, TWO_PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(geo.cx, geo.cy, r - band / 2, 0, TWO_PI);
  ctx.stroke();

  // A settled ring glows faintly gold.
  if (ring.glow > 0.05) {
    ctx.save();
    ctx.globalAlpha = ring.glow * 0.5;
    ctx.strokeStyle = palette.settledGlow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(geo.cx, geo.cy, r, 0, TWO_PI);
    ctx.stroke();
    ctx.restore();
  }

  // Glyphs around the band.
  for (let s = 0; s < 8; s++) {
    const glyph = ring.glyphs[s];
    const a = ring.angle + s * (TWO_PI / 8) - Math.PI / 2;
    const x = geo.cx + Math.cos(a) * r;
    const y = geo.cy + Math.sin(a) * r;
    const isMoon = glyph === 'moon';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    const size = geo.glyphR * (isMoon ? 1.25 : 1);
    ctx.fillStyle = isMoon ? palette.moonGold : palette.glyph;
    ctx.strokeStyle = isMoon ? palette.moonGold : palette.glyph;
    ctx.globalAlpha = isMoon ? 1 : 0.82;
    if (isMoon) {
      ctx.shadowColor = palette.moonGold;
      ctx.shadowBlur = 12;
    }
    drawGlyph(ctx, glyph, size, time);
    ctx.restore();
  }
  ctx.restore();
}

/** One glyph, drawn centred at the origin, about `size` across. */
export function drawGlyph(ctx, glyph, size, time) {
  const s = size;
  ctx.lineWidth = Math.max(1.4, s * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (glyph) {
    case 'moon': {
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.62, -Math.PI * 0.35, Math.PI * 0.85);
      ctx.arc(s * 0.32, -s * 0.18, s * 0.52, Math.PI * 0.75, -Math.PI * 0.45, true);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'star': {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? s * 0.7 : s * 0.3;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'cloud': {
      ctx.beginPath();
      ctx.arc(-s * 0.32, s * 0.1, s * 0.34, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(0, -s * 0.18, s * 0.42, Math.PI, 0);
      ctx.arc(s * 0.34, s * 0.08, s * 0.32, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'drop': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.72);
      ctx.bezierCurveTo(s * 0.52, -s * 0.05, s * 0.48, s * 0.5, 0, s * 0.58);
      ctx.bezierCurveTo(-s * 0.48, s * 0.5, -s * 0.52, -s * 0.05, 0, -s * 0.72);
      ctx.fill();
      break;
    }
    case 'leaf': {
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.68);
      ctx.quadraticCurveTo(s * 0.72, -s * 0.1, 0, s * 0.68);
      ctx.quadraticCurveTo(-s * 0.72, -s * 0.1, 0, -s * 0.68);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55);
      ctx.lineTo(0, s * 0.6);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.stroke();
      break;
    }
    case 'feather': {
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.05, s * 0.3, s * 0.62, 0.35, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, s * 0.62);
      ctx.lineTo(s * 0.32, -s * 0.55);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.stroke();
      break;
    }
    case 'shell': {
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(0, s * 0.5);
        ctx.lineTo(i * s * 0.26, -s * 0.55 + Math.abs(i) * s * 0.12);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, s * 0.5, s * 0.62, Math.PI, 0);
      ctx.stroke();
      break;
    }
    case 'spark':
    default: {
      const pulse = 0.8 + 0.2 * Math.sin(time * 2);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.7 * pulse);
      ctx.quadraticCurveTo(s * 0.16, -s * 0.16, s * 0.7 * pulse, 0);
      ctx.quadraticCurveTo(s * 0.16, s * 0.16, 0, s * 0.7 * pulse);
      ctx.quadraticCurveTo(-s * 0.16, s * 0.16, -s * 0.7 * pulse, 0);
      ctx.quadraticCurveTo(-s * 0.16, -s * 0.16, 0, -s * 0.7 * pulse);
      ctx.fill();
      break;
    }
  }
}

function drawBreathCircle(ctx, view, time) {
  const { w, h, breathRadius } = view;
  const cx = w / 2;
  const cy = h * 0.52;
  const base = Math.min(w, h) * 0.2;
  const r = base * (0.45 + 0.55 * breathRadius);
  ctx.save();
  // A faint halo ring that stays put while the soft disc breathes inside it.
  ctx.strokeStyle = 'rgba(244, 232, 192, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, base, 0, TWO_PI);
  ctx.stroke();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, 'rgba(244, 232, 192, 0.30)');
  g.addColorStop(0.7, 'rgba(214, 204, 238, 0.12)');
  g.addColorStop(1, 'rgba(214, 204, 238, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TWO_PI);
  ctx.fill();
  // A thin rim on the breathing disc itself, so its edge reads at a glance.
  ctx.strokeStyle = 'rgba(244, 232, 192, 0.32)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TWO_PI);
  ctx.stroke();
  ctx.restore();
}

function drawVignette(ctx, w, h, strength) {
  const g = ctx.createRadialGradient(
    w / 2, h / 2, Math.min(w, h) * 0.35,
    w / 2, h / 2, Math.max(w, h) * 0.75,
  );
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, `rgba(2, 3, 10, ${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// Keep the import honest: GLYPHS documents the set paint can draw.
export const PAINTABLE = GLYPHS;
