import { rand } from "../buku/anim";

export type Pt = { readonly x: number; readonly y: number };

export const quadAt = (a: Pt, c: Pt, b: Pt, t: number): Pt => {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
};

export const sampleQuad = (a: Pt, c: Pt, b: Pt, n = 12): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => quadAt(a, c, b, i / n));

const fmt = (q: Pt) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`;

/**
 * A filled shape around a centre line, width(t) wide (t from 0 at the first point to 1 at
 * the last), with rounded ends. Used for necks, legs, trunks and palm fronds.
 */
export const tapered = (pts: readonly Pt[], width: (t: number) => number): string => {
  const n = pts.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dx = (b.x - a.x) / len;
    const dy = (b.y - a.y) / len;
    const w = width(i / (n - 1)) / 2;
    left.push({ x: pts[i].x - dy * w, y: pts[i].y + dx * w });
    right.push({ x: pts[i].x + dy * w, y: pts[i].y - dx * w });
  }
  const we = (width(1) / 2).toFixed(1);
  const ws = (width(0) / 2).toFixed(1);
  let d = `M ${fmt(left[0])}`;
  for (let i = 1; i < n; i++) d += ` L ${fmt(left[i])}`;
  d += ` A ${we} ${we} 0 0 0 ${fmt(right[n - 1])}`;
  for (let i = n - 2; i >= 0; i--) d += ` L ${fmt(right[i])}`;
  d += ` A ${ws} ${ws} 0 0 0 ${fmt(left[0])} Z`;
  return d;
};

/** A wavy water line from x0 to x1 around height y, closed down to `bottom`. */
export const waterPath = (
  x0: number,
  x1: number,
  y: number,
  amp: number,
  wavelength: number,
  phase: number,
  bottom: number,
) => {
  let d = `M ${x0} ${bottom} L ${x0} ${(y + amp * Math.sin(phase + (x0 / wavelength) * 2 * Math.PI)).toFixed(1)}`;
  for (let x = x0 + 16; x <= x1 + 16; x += 16) {
    const yy = y + amp * Math.sin(phase + (x / wavelength) * 2 * Math.PI) + 0.35 * amp * Math.sin(phase * 1.7 + x / 37);
    d += ` L ${x} ${yy.toFixed(1)}`;
  }
  return `${d} L ${x1 + 16} ${bottom} Z`;
};

/**
 * Particles thrown out of a moving point: each was emitted at a past frame from where the
 * emitter was then, flies with its own velocity, falls, and fades. Deterministic.
 */
export const particles = (opts: {
  readonly f: number;
  /** Emitter position at a frame. */
  readonly at: (frame: number) => Pt;
  /** Frames during which particles are emitted. */
  readonly from: number;
  readonly to: number;
  readonly perFrame?: number;
  readonly life: number;
  /** Base velocity (px/frame) and random spread. */
  readonly vx: number;
  readonly vy: number;
  readonly spread: number;
  readonly gravity: number;
  readonly seed?: number;
}) => {
  const { f, at, from, to, life, vx, vy, spread, gravity, seed = 0 } = opts;
  const per = opts.perFrame ?? 1;
  const out: { x: number; y: number; age: number; i: number }[] = [];
  const first = Math.max(from, Math.ceil(f - life));
  const last = Math.min(to, Math.floor(f));
  for (let te = first; te <= last; te++) {
    for (let j = 0; j < per; j++) {
      const i = te * 7 + j;
      const age = f - te;
      const p = at(te);
      const rx = (rand(seed + i * 1.37) * 2 - 1) * spread;
      const ry = (rand(seed + i * 2.71) * 2 - 1) * spread;
      out.push({
        x: p.x + (vx + rx) * age,
        y: p.y + (vy + ry) * age + 0.5 * gravity * age * age,
        age: age / life,
        i,
      });
    }
  }
  return out;
};
