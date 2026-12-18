// Pure, time-based logic for the looping bounce game.
//
// Everything here is a function of absolute time t (seconds). The world is a
// vertical climb that repeats every LOOP seconds: after one loop the ball has
// climbed exactly LOOP_RISE pixels and the level layout repeats, while the
// camera follows the ball. On screen, t and t + LOOP therefore look identical,
// so the first and the last frame join into a seamless loop.

export const W = 1080;
export const H = 1920;
export const LOOP = 10; // seconds
export const R = 46; // ball radius
export const G = 3400; // gravity, px/s^2
export const LEVEL = 260; // vertical distance between levels
export const LEVELS_PER_LOOP = 12;
export const LOOP_RISE = LEVEL * LEVELS_PER_LOOP;
export const CAMERA_ANCHOR = 1130; // screen y the ball hovers around
export const PLATFORM_THICKNESS = 30;

export type PlatformKind = "normal" | "spring";

export type PlatformDef = {
  level: number;
  x: number; // center
  w: number;
  kind: PlatformKind;
  color: string;
};

// One loop of the level. Levels 5 and 6 are left empty: the spring launches
// the ball through them along a line of gems.
export const PLATFORMS: PlatformDef[] = [
  { level: 0, x: 300, w: 200, kind: "normal", color: "#3cf2c8" },
  { level: 1, x: 780, w: 220, kind: "normal", color: "#4fd3ff" },
  { level: 2, x: 300, w: 220, kind: "normal", color: "#7d8bff" },
  { level: 3, x: 780, w: 210, kind: "normal", color: "#b67dff" },
  { level: 4, x: 280, w: 200, kind: "spring", color: "#ff5fa8" },
  { level: 7, x: 800, w: 240, kind: "normal", color: "#ffb347" },
  { level: 8, x: 270, w: 210, kind: "normal", color: "#ffe066" },
  { level: 9, x: 800, w: 200, kind: "normal", color: "#9dff6b" },
  { level: 10, x: 260, w: 210, kind: "normal", color: "#3cf2c8" },
  { level: 11, x: 780, w: 220, kind: "normal", color: "#4fd3ff" },
];

type HopDef = {
  to: number; // level landed on
  x: number; // x of the landing point
  T: number; // duration, seconds
  gems?: number[]; // fractions of the hop where a gem sits on the path
};

const START = { level: 0, x: 300 };

// Durations add up to exactly LOOP and the last hop lands on level 12, which
// is level 0 of the next loop, at the same x as START.
const SPRING_T = 1.3;
const SETTLE_T = 0.5;
const HOP_T = (LOOP - SPRING_T - SETTLE_T) / 9;
const HOPS: HopDef[] = [
  { to: 1, x: 780, T: HOP_T, gems: [0.5] },
  { to: 2, x: 300, T: HOP_T },
  { to: 3, x: 780, T: HOP_T, gems: [0.5] },
  { to: 4, x: 280, T: HOP_T },
  { to: 7, x: 820, T: SPRING_T, gems: [0.2, 0.34, 0.48, 0.62] },
  { to: 7, x: 800, T: SETTLE_T },
  { to: 8, x: 270, T: HOP_T, gems: [0.5] },
  { to: 9, x: 790, T: HOP_T },
  { to: 10, x: 260, T: HOP_T, gems: [0.5] },
  { to: 11, x: 780, T: HOP_T },
  { to: 12, x: 300, T: HOP_T, gems: [0.5] },
];

export const platformTop = (level: number) => -level * LEVEL;

type Segment = {
  t0: number;
  T: number;
  x0: number;
  y0: number; // ball bottom at take-off (world)
  x1: number;
  y1: number;
  vx: number;
  vy0: number;
  toLevel: number;
  gems: number[];
};

const SEGMENTS: Segment[] = (() => {
  const segs: Segment[] = [];
  let t0 = 0;
  let x0 = START.x;
  let y0 = platformTop(START.level);
  for (const hop of HOPS) {
    const y1 = platformTop(hop.to);
    const vx = (hop.x - x0) / hop.T;
    const vy0 = (y1 - y0) / hop.T - 0.5 * G * hop.T;
    segs.push({
      t0,
      T: hop.T,
      x0,
      y0,
      x1: hop.x,
      y1,
      vx,
      vy0,
      toLevel: hop.to,
      gems: hop.gems ?? [],
    });
    t0 += hop.T;
    x0 = hop.x;
    y0 = y1;
  }
  return segs;
})();

export const TOTAL_HOP_TIME = SEGMENTS.reduce((a, s) => a + s.T, 0);

export type BallState = {
  x: number;
  y: number; // center, world
  vx: number;
  vy: number;
};

const mod = (a: number, n: number) => ((a % n) + n) % n;

export const ballAt = (t: number): BallState => {
  const m = Math.floor(t / LOOP);
  const tau = t - m * LOOP;
  let seg = SEGMENTS[SEGMENTS.length - 1];
  for (const s of SEGMENTS) {
    if (tau < s.t0 + s.T) {
      seg = s;
      break;
    }
  }
  const s = tau - seg.t0;
  const x = seg.x0 + seg.vx * s;
  const yb = seg.y0 + seg.vy0 * s + 0.5 * G * s * s - m * LOOP_RISE;
  return { x, y: yb - R, vx: seg.vx, vy: seg.vy0 + G * s };
};

// Camera: a Gaussian-smoothed average of the ball's height. Smoothing a
// function that shifts by -LOOP_RISE every loop gives a camera that shifts
// the same way, so the picture on screen repeats exactly.
const CAM_SIGMA = 0.55;
const CAM_SAMPLES = 33;
export const cameraY = (t: number) => {
  let sum = 0;
  let wsum = 0;
  for (let i = 0; i < CAM_SAMPLES; i++) {
    const u = -2.5 + (5 * i) / (CAM_SAMPLES - 1); // in sigmas
    const w = Math.exp(-0.5 * u * u);
    sum += w * ballAt(t + u * CAM_SIGMA).y;
    wsum += w;
  }
  return sum / wsum;
};

export const toScreenY = (worldY: number, camY: number) =>
  worldY - camY + CAMERA_ANCHOR;

export type Landing = {
  t: number; // absolute time
  x: number;
  y: number; // world y of the platform top
  level: number; // absolute level (includes loop offset)
  kind: PlatformKind;
  color: string;
  index: number; // position within the loop: same for every loop
};

const platformForLevel = (level: number) =>
  PLATFORMS.find((p) => p.level === mod(level, LEVELS_PER_LOOP))!;

// Every landing in loops m = mFrom..mTo.
export const landingsBetween = (mFrom: number, mTo: number): Landing[] => {
  const out: Landing[] = [];
  for (let m = mFrom; m <= mTo; m++) {
    SEGMENTS.forEach((s, index) => {
      const level = s.toLevel + m * LEVELS_PER_LOOP;
      const p = platformForLevel(level);
      out.push({
        t: m * LOOP + s.t0 + s.T,
        x: s.x1,
        y: platformTop(level),
        level,
        kind: p.kind,
        color: p.color,
        index,
      });
    });
  }
  return out;
};

export type Gem = {
  t: number; // absolute time the ball collects it
  x: number;
  y: number; // world
  index: number; // position within the loop: same for every loop
  key: string;
};

export const gemsBetween = (mFrom: number, mTo: number): Gem[] => {
  const out: Gem[] = [];
  for (let m = mFrom; m <= mTo; m++) {
    let index = 0;
    for (const s of SEGMENTS) {
      for (const f of s.gems) {
        const t = m * LOOP + s.t0 + f * s.T;
        const b = ballAt(t);
        out.push({ t, x: b.x, y: b.y, index, key: `${m}-${index}` });
        index++;
      }
    }
  }
  return out;
};

export type PlatformInstance = PlatformDef & {
  absLevel: number;
  y: number; // world y of the top
};

export const platformsBetween = (
  mFrom: number,
  mTo: number,
): PlatformInstance[] => {
  const out: PlatformInstance[] = [];
  for (let m = mFrom; m <= mTo; m++) {
    for (const p of PLATFORMS) {
      const absLevel = p.level + m * LEVELS_PER_LOOP;
      out.push({ ...p, absLevel, y: platformTop(absLevel) });
    }
  }
  return out;
};

// Small deterministic PRNG for stars and particles.
export const rand = (seed: number) => {
  let a = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35) >>> 0;
  a ^= a >>> 16;
  return (a >>> 0) / 4294967296;
};

export const loopIndexRange = (t: number) => {
  const m = Math.floor(t / LOOP);
  return [m - 1, m + 1] as const;
};
