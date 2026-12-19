import { Easing, interpolate } from "remotion";

/** Sine wave in [-1, 1] with the given period in frames. */
export const wave = (f: number, period: number, phase = 0) =>
  Math.sin((2 * Math.PI * f) / period + phase);

/** Deterministic pseudo-random number in [0, 1). */
export const rand = (seed: number) => {
  const r = Math.sin(seed * 12.9898 + 4.1414) * 43758.5453;
  return r - Math.floor(r);
};

const mod = (a: number, m: number) => ((a % m) + m) % m;

/** Vertical eye scale: 1 open, briefly closed every few seconds. */
export const blink = (f: number, seed = 0) => {
  const period = 100 + Math.floor(rand(seed + 1) * 50);
  const p = mod(f + Math.floor(rand(seed) * 90), period);
  if (p < 2) return 0.12;
  if (p < 4) return 0.55;
  return 1;
};

/** 0 → 1 between frames a and b, eased, clamped. */
export const ramp = (
  f: number,
  a: number,
  b: number,
  easing: (t: number) => number = Easing.inOut(Easing.cubic),
) =>
  interpolate(f, [a, b], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** Repeating 0 → 1 saw for a looping motion (frames). */
export const loop01 = (f: number, period: number, offset = 0) =>
  mod(f + offset, period) / period;

/** Rotate a point around the origin (degrees, SVG orientation). */
export const rot = (x: number, y: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return {
    x: x * Math.cos(a) - y * Math.sin(a),
    y: x * Math.sin(a) + y * Math.cos(a),
  };
};

/** Point on a cubic Bézier curve. */
export const bezier = (
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
) => {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    y: a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  };
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Smooth organic wobble in about [-1, 1]: several slow sines that never quite repeat. */
export const noise = (f: number, seed = 0) =>
  0.5 * Math.sin(f * 0.031 + seed * 1.7) +
  0.3 * Math.sin(f * 0.0173 + seed * 3.1 + 1) +
  0.2 * Math.sin(f * 0.067 + seed * 5.3 + 2);

/** Where the eyes look: holds still, then darts quickly to a new spot (x, y in [-1, 1]). */
export const saccade = (f: number, seed = 0) => {
  const period = 55 + Math.floor(rand(seed + 3) * 45);
  const g = f + seed * 17;
  const i = Math.floor(g / period);
  const u = g - i * period;
  const at = (n: number) => ({
    x: rand(seed * 7.3 + n * 1.91) * 2 - 1,
    y: (rand(seed * 3.7 + n * 2.33) * 2 - 1) * 0.6,
  });
  const a = at(i - 1);
  const b = at(i);
  const t = clamp01(u / 4);
  const e = t * t * (3 - 2 * t);
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e };
};

/**
 * One hop of a hopping cycle with anticipation and squash & stretch.
 * y: lift (negative = up), sy: vertical scale, v: vertical speed (+ rising),
 * land: 0..1 bump while landing (for ears and cheeks to flop).
 */
export const hopCycle = (f: number, period: number, height: number) => {
  const u = loop01(f, period);
  const CROUCH = 0.16;
  const LAND = 0.84;
  if (u < CROUCH) {
    const k = u / CROUCH;
    return { y: 0, sy: 1 - 0.13 * Math.sin(Math.PI * k * 0.9), v: 0, land: 0 };
  }
  if (u < LAND) {
    const k = (u - CROUCH) / (LAND - CROUCH);
    return {
      y: -height * 4 * k * (1 - k),
      sy: 1 + 0.11 * Math.abs(1 - 2 * k) ** 1.5,
      v: 1 - 2 * k,
      land: 0,
    };
  }
  const k = (u - LAND) / (1 - LAND);
  return { y: 0, sy: 1 - 0.15 * Math.sin(Math.PI * k), v: 0, land: Math.sin(Math.PI * k) };
};

/** Springy pop from 0 to 1 starting at frame `start`, with a little overshoot. */
export const pop = (f: number, start: number, stiffness = 140, damping = 11) => {
  const t = (f - start) / 30;
  if (t <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

/** Distance walked with a surge on every step (not a constant slide). */
export const walkDist = (f: number, speed: number, stepRate: number) =>
  speed * (f - (0.35 * Math.sin(2 * stepRate * f)) / (2 * stepRate));
