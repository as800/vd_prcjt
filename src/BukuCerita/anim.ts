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
