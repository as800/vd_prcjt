// 3D pose model for a push-up, projected to 2D for SVG drawing.
// Units are roughly centimetres. Axes: x = toward the head, y = up,
// z = sideways (+z is the side nearer the camera).

export type Vec3 = readonly [number, number, number];
export type VariantId = "chest" | "triceps" | "biceps" | "forearm";

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec3) => Math.sqrt(dot(a, a));
const norm = (a: Vec3): Vec3 => mul(a, 1 / (len(a) || 1));
const mirror = (a: Vec3): Vec3 => [a[0], a[1], -a[2]];

// Body proportions
const ANKLE_Y = 12;
const ANKLE_Z = 8;
const SHIN = 44;
const THIGH = 44;
const TORSO = 50;
const BODY = SHIN + THIGH + TORSO;
const HIP_Z = 9;
const SHOULDER_Z = 18;
export const UPPER_ARM = 29;
export const FOREARM = 27;
const REF_SHOULDER_X = BODY * Math.cos((22 * Math.PI) / 180);

type VariantConfig = {
  // Wrist position, x relative to the shoulder at a reference plank angle
  readonly handX: number;
  readonly handZ: number;
  readonly wristY: number;
  // Finger direction of the near hand on the floor (x, z)
  readonly fingers: readonly [number, number];
  // Where the near elbow points
  readonly pole: Vec3;
  // Shoulder height at the bottom of the rep
  readonly bottomShoulderY: number;
  readonly fingertip: boolean;
};

export const VARIANTS: Record<VariantId, VariantConfig> = {
  // Wide push-up: hands ~1.5x shoulder width, elbows flare ~45 degrees
  chest: {
    handX: 2,
    handZ: 31,
    wristY: 3,
    fingers: [1, 0.35],
    pole: [-0.45, 0.35, 0.82],
    bottomShoulderY: 29,
    fingertip: false,
  },
  // Diamond push-up: hands together under the chest, elbows tucked back
  triceps: {
    handX: -9,
    handZ: 5,
    wristY: 3,
    fingers: [0.75, -0.66],
    pole: [-0.92, 0.3, 0.25],
    bottomShoulderY: 30,
    fingertip: false,
  },
  // Reverse-grip push-up: fingers point to the feet, hands by the lower ribs
  biceps: {
    handX: -24,
    handZ: 17,
    wristY: 3,
    fingers: [-1, 0.12],
    pole: [-0.96, 0.25, 0.1],
    bottomShoulderY: 30,
    fingertip: false,
  },
  // Fingertip push-up: shoulder-width hands, palms lifted onto the fingertips
  forearm: {
    handX: 0,
    handZ: 19,
    wristY: 10,
    fingers: [1, 0.1],
    pole: [-0.62, 0.35, 0.7],
    bottomShoulderY: 36,
    fingertip: true,
  },
};

const shoulderAt = (theta: number, side: 1 | -1): Vec3 => [
  BODY * Math.cos(theta),
  ANKLE_Y + BODY * Math.sin(theta),
  SHOULDER_Z * side,
];

const wristFor = (cfg: VariantConfig, side: 1 | -1): Vec3 => [
  REF_SHOULDER_X + cfg.handX,
  cfg.wristY,
  cfg.handZ * side,
];

// Highest plank angle at which the arms are almost fully straight
const solveTopTheta = (cfg: VariantConfig) => {
  const reach = 0.975 * (UPPER_ARM + FOREARM);
  const w = wristFor(cfg, 1);
  let lo = 0.02;
  let hi = 0.8;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (len(sub(shoulderAt(mid, 1), w)) > reach) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return lo;
};

const solveElbow = (s: Vec3, w: Vec3, pole: Vec3): Vec3 => {
  const d = sub(w, s);
  const dir = norm(d);
  const dist = Math.min(len(d), (UPPER_ARM + FOREARM) * 0.999);
  const along =
    (UPPER_ARM * UPPER_ARM - FOREARM * FOREARM + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, UPPER_ARM * UPPER_ARM - along * along));
  const perp = norm(sub(pole, mul(dir, dot(pole, dir))));
  return add(s, add(mul(dir, along), mul(perp, h)));
};

export type Side = {
  readonly ankle: Vec3;
  readonly toe: Vec3;
  readonly heel: Vec3;
  readonly knee: Vec3;
  readonly hip: Vec3;
  readonly shoulder: Vec3;
  readonly elbow: Vec3;
  readonly wrist: Vec3;
  // Hand: polyline(s) from the wrist
  readonly palmEnd: Vec3;
  readonly fingerTips: readonly Vec3[];
  readonly thumbTip: Vec3;
};

export type Pose = {
  readonly near: Side;
  readonly far: Side;
  readonly hipMid: Vec3;
  readonly shoulderMid: Vec3;
  readonly neck: Vec3;
  readonly head: Vec3;
  readonly bodyDir: Vec3;
  readonly bodyUp: Vec3;
};

const topThetaCache = new Map<VariantId, number>();

export const computePose = (variant: VariantId, progress: number): Pose => {
  const cfg = VARIANTS[variant];
  let top = topThetaCache.get(variant);
  if (top === undefined) {
    top = solveTopTheta(cfg);
    topThetaCache.set(variant, top);
  }
  const bottom = Math.asin((cfg.bottomShoulderY - ANKLE_Y) / BODY);
  const theta = top + (bottom - top) * progress;
  const u: Vec3 = [Math.cos(theta), Math.sin(theta), 0];
  const up: Vec3 = [-Math.sin(theta), Math.cos(theta), 0];

  const makeSide = (side: 1 | -1): Side => {
    const ankle: Vec3 = [0, ANKLE_Y, ANKLE_Z * side];
    const toe: Vec3 = [-5, 0.5, ANKLE_Z * side];
    const heel: Vec3 = [-7, ANKLE_Y + 3, ANKLE_Z * side];
    const knee = add(ankle, add(mul(u, SHIN), [0, 0, 0.5 * side]));
    const hip: Vec3 = [
      ankle[0] + u[0] * (SHIN + THIGH),
      ankle[1] + u[1] * (SHIN + THIGH),
      HIP_Z * side,
    ];
    const shoulder = shoulderAt(theta, side);
    const wrist = wristFor(cfg, side);
    const pole = side === 1 ? cfg.pole : mirror(cfg.pole);
    const elbow = solveElbow(shoulder, wrist, pole);
    const f = norm([cfg.fingers[0], 0, cfg.fingers[1] * side]);
    // Unit vector across the hand, toward the thumb (body midline side)
    const across = norm([-f[2], 0, f[0]]);
    const thumbSide = dot(across, [0, 0, -side]) > 0 ? across : mul(across, -1);
    let palmEnd: Vec3;
    let fingerTips: Vec3[];
    let thumbTip: Vec3;
    if (cfg.fingertip) {
      palmEnd = [wrist[0] + f[0] * 7, 7, wrist[2] + f[2] * 7];
      fingerTips = [-2.6, 0, 2.6].map(
        (o): Vec3 => [
          wrist[0] + f[0] * 12 + thumbSide[0] * o,
          0.6,
          wrist[2] + f[2] * 12 + thumbSide[2] * o,
        ],
      );
      thumbTip = [
        wrist[0] + f[0] * 6 + thumbSide[0] * 5.5,
        0.6,
        wrist[2] + f[2] * 6 + thumbSide[2] * 5.5,
      ];
    } else {
      palmEnd = [wrist[0] + f[0] * 9, 1.6, wrist[2] + f[2] * 9];
      fingerTips = [[wrist[0] + f[0] * 16, 1.2, wrist[2] + f[2] * 16]];
      thumbTip = [
        wrist[0] + f[0] * 6 + thumbSide[0] * 6,
        1.4,
        wrist[2] + f[2] * 6 + thumbSide[2] * 6,
      ];
    }
    return {
      ankle,
      toe,
      heel,
      knee,
      hip,
      shoulder,
      elbow,
      wrist,
      palmEnd,
      fingerTips,
      thumbTip,
    };
  };

  const near = makeSide(1);
  const far = makeSide(-1);
  const hipMid = mul(add(near.hip, far.hip), 0.5);
  const shoulderMid = mul(add(near.shoulder, far.shoulder), 0.5);
  const neck = add(shoulderMid, add(mul(u, 9), mul(up, 2)));
  const head = add(shoulderMid, add(mul(u, 21), mul(up, 4)));
  return { near, far, hipMid, shoulderMid, neck, head, bodyDir: u, bodyUp: up };
};

// Orthographic camera
export type Camera = {
  readonly yaw: number;
  readonly pitch: number;
  readonly scale: number;
  readonly ox: number;
  readonly oy: number;
};

export type P2 = {
  readonly x: number;
  readonly y: number;
  readonly depth: number;
};

export const project = (p: Vec3, cam: Camera): P2 => {
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const x1 = p[0] * cy - p[2] * sy;
  const z1 = p[0] * sy + p[2] * cy;
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const y2 = p[1] * cp - z1 * sp;
  const z2 = z1 * cp + p[1] * sp;
  return { x: cam.ox + x1 * cam.scale, y: cam.oy - y2 * cam.scale, depth: z2 };
};

export const onFloor = (p: Vec3): Vec3 => [p[0], 0, p[2]];
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 =>
  add(a, mul(sub(b, a), t));
export const offset3 = add;
export const scale3 = mul;
