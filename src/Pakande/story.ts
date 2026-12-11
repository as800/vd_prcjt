import * as THREE from "three";
import type { KidPose } from "./Kid";
import type { NenekPose } from "./Nenek";
import { DOOR_X, JAR_POS, LADDER_BOTTOM, LADDER_TOP, TORCH_POS, TREE_POS, housePoint } from "./World";
import type { EnvState } from "./World";
import { CUE, clamp01, inOut, linear, mouth, onTwos, outQuint, ramp, track } from "./timeline";
import { noise1 } from "./felt3d";

type V = [number, number, number];

const yawTo = (from: { x: number; z: number }, to: { x: number; z: number }) => Math.atan2(to.x - from.x, to.z - from.z);

/** Shortest-way blend between two angles. */
const lerpAngle = (a: number, b: number, t: number) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

/* ------------------------------------------------------------------ places */

const RADIUS = 1.3;
const OMEGA = 0.035;
/** Start angle, chosen so the children stop in a good spot for the camera. */
const PHASE0 = 2.49;
/** Baco's spot facing the banyan trunk, counting. */
export const COUNT_SPOT = new THREE.Vector3(3.45, 0, -2.6);
const BECCE_HIDE = new THREE.Vector3(JAR_POS.x - 0.05, 0, JAR_POS.z - 0.55);
const ANCU_HIDE = housePoint(0.1, 0, 0.35);
const LB = housePoint(LADDER_BOTTOM.x, 0, LADDER_BOTTOM.z + 0.15);
const LT = housePoint(LADDER_TOP.x, LADDER_TOP.y, LADDER_TOP.z);
const INSIDE = housePoint(DOOR_X, LADDER_TOP.y, 0.6);
const HOUSE_WINDOW = housePoint(-0.75, 2.4, 1.3);

/** Nenek's spots: behind the trunk, peeking, beside Baco, in the yard. */
const N_HIDE = new THREE.Vector3(4.42, 0, -4.35);
const N_PEEK = new THREE.Vector3(4.7, 0, -4.25);
const N_ROUND = new THREE.Vector3(5.25, 0, -3.1);
const N_NEXT = new THREE.Vector3(4.75, 0, -2.55);

/** Glowing eyes peeking round the trunk, before she shows herself. */
export const peekEyes = (frame: number) => {
  const amount = ramp(frame, CUE.eyes, CUE.eyes + 16) * (1 - ramp(frame, CUE.emerge + 4, CUE.emerge + 16));
  // blink twice
  const b = frame - CUE.eyes;
  const blink = (b > 34 && b < 38) || (b > 44 && b < 48) ? 0.1 : 1;
  return { pos: new THREE.Vector3(4.67, 2.0, -3.4), amount, blink };
};
const N_YARD = new THREE.Vector3(2.4, 0, -1.4);

/** Time on the play circle: slows to a stop when mother calls. */
const circleTime = (f: number) => {
  const a = CUE.d01;
  if (f < a) return f;
  const t = Math.min(f - a, 30);
  return a + t - (t * t) / 60;
};

const circlePos = (k: number, f: number): V => {
  const th = PHASE0 + (k * Math.PI * 2) / 3 + OMEGA * circleTime(f);
  return [TORCH_POS.x + Math.cos(th) * RADIUS, 0, TORCH_POS.z + Math.sin(th) * RADIUS * 0.9];
};

/** Follow a path of [frame, x, z] keys; returns position, facing and how fast. */
const walk = (f: number, keys: readonly (readonly [number, number, number])[]) => {
  const [x, z] = track(f, keys, linear);
  const [x2, z2] = track(f + 2, keys, linear);
  const speed = Math.hypot(x2 - x, z2 - z) / 2;
  return { x, z, speed, dir: speed > 0.002 ? Math.atan2(x2 - x, z2 - z) : null };
};

const base = (frame: number): Omit<KidPose, "pos" | "rotY"> => ({
  phase: 0,
  run: 0,
  cover: 0,
  cheer: 0,
  crouch: 0,
  scared: 0,
  headYaw: 0,
  headPitch: 0,
  mouth: 0,
  lift: 0,
  visible: true,
  frame,
});

/** Climb the ladder then go indoors, from frame `at`. */
const climb = (f: number, at: number) => {
  const t1 = clamp01((f - at) / 24);
  const t2 = clamp01((f - at - 24) / 8);
  const p = LB.clone().lerp(LT, t1).lerp(INSIDE, t2);
  return { p, done: f > at + 32, dir: yawTo(LB, LT) };
};

/* ------------------------------------------------------------------ kids */

export const kidPoses = (frame: number) => {
  const f = onTwos(frame);
  const rest = f < CUE.d01;
  const stopRun = 1 - ramp(f, CUE.d01, CUE.d01 + 30, linear);
  const playRun = f < CUE.hide ? stopRun : 0;

  const onCircle = (k: number) => {
    const p = circlePos(k, f);
    const th = PHASE0 + (k * Math.PI * 2) / 3 + OMEGA * circleTime(f);
    const tangent = Math.atan2(-Math.sin(th), Math.cos(th) * 0.9);
    const toHouse = yawTo({ x: p[0], z: p[2] }, HOUSE_WINDOW);
    return { p, rot: lerpAngle(tangent, toHouse, ramp(f, CUE.d01 + 8, CUE.d01 + 40)), phase: circleTime(f) * OMEGA * RADIUS * 9 };
  };

  /* Baco: plays, shouts, goes to count at the tree, turns, screams, runs home. */
  const baco = (() => {
    const c = onCircle(0);
    const pose = { ...base(frame), pos: c.p as V, rotY: c.rot, phase: c.phase, run: rest ? 1 : playRun };
    pose.mouth = mouth(f, ["d03_baco", "d04a_hitung", "d04b_hitung", "d06_baco"]);
    // shout and jump
    if (f >= CUE.d03 - 4 && f < CUE.hide + 4) {
      const j = f - CUE.d03;
      pose.lift = Math.max(0, Math.sin((j / 14) * Math.PI)) * 0.18 * (j < 28 ? 1 : 0);
      pose.cheer = ramp(f, CUE.d03 - 4, CUE.d03 + 6) * (1 - ramp(f, CUE.hide - 6, CUE.hide + 4));
      pose.rotY = lerpAngle(c.rot, yawTo({ x: c.p[0], z: c.p[2] }, { x: -0.4, z: 2.2 }), ramp(f, CUE.d03 - 10, CUE.d03 + 4));
    }
    if (f >= CUE.hide) {
      const start = circlePos(0, CUE.hide);
      const w = walk(f, [
        [CUE.hide, start[0], start[2]],
        [CUE.hide + 50, COUNT_SPOT.x, COUNT_SPOT.z],
      ]);
      const toTree = yawTo(COUNT_SPOT, TREE_POS);
      const toNenek = yawTo(COUNT_SPOT, N_NEXT);
      pose.pos = [w.x, 0, w.z];
      pose.run = Math.min(1, w.speed * 14);
      pose.phase = (f - CUE.hide) * 0.45;
      pose.rotY = w.dir ?? toTree;
      if (f > CUE.hide + 50) pose.rotY = lerpAngle(pose.rotY, toTree, ramp(f, CUE.hide + 44, CUE.hide + 56));
      // counting with hands over the eyes; the head nods along
      pose.cover = ramp(f, CUE.hide + 54, CUE.hide + 66) * (1 - ramp(f, CUE.turn - 2, CUE.turn + 8));
      pose.headPitch = 0.3 * pose.cover + 0.05 * Math.sin(f * 0.25) * pose.cover;
      // he feels something... then turns
      const turn = ramp(f, CUE.turn, CUE.turn + 16, outQuint);
      pose.rotY = lerpAngle(pose.rotY, toNenek, turn);
      pose.headPitch += -0.45 * ramp(f, CUE.turn + 6, CUE.d06);
      pose.scared = ramp(f, CUE.d06 - 2, CUE.d06 + 4, outQuint);
      if (f >= CUE.d06 && f < CUE.run) pose.lift = Math.max(0, Math.sin(((f - CUE.d06) / 10) * Math.PI)) * 0.25 * (f - CUE.d06 < 10 ? 1 : 0);
    }
    if (f >= CUE.run) {
      const leave = CUE.run + 8;
      const w = walk(f, [
        [leave, COUNT_SPOT.x, COUNT_SPOT.z],
        [leave + 62, LB.x, LB.z],
      ]);
      pose.pos = [w.x, 0, w.z];
      pose.rotY = w.dir ?? pose.rotY;
      pose.run = f >= leave ? 1 : 0;
      pose.phase = (f - leave) * 0.6;
      pose.scared = 1;
      pose.headPitch = 0;
      pose.cover = 0;
      if (f >= leave + 62) {
        const cl = climb(f, leave + 62);
        pose.pos = [cl.p.x, 0, cl.p.z];
        pose.lift = cl.p.y;
        pose.rotY = cl.dir;
        pose.visible = !cl.done;
      }
    }
    return pose as KidPose;
  })();

  /* Becce: plays, answers mother, hides behind the water jar, flees first. */
  const becce = (() => {
    const c = onCircle(1);
    const pose = { ...base(frame), pos: c.p as V, rotY: c.rot, phase: c.phase + 1.3, run: rest ? 1 : playRun };
    pose.mouth = mouth(f, ["d02_becce", "d07_lari"]);
    if (f >= CUE.d02 - 4 && f < CUE.hide) pose.cheer = 0.7 * ramp(f, CUE.d02 - 4, CUE.d02 + 6) * (1 - ramp(f, CUE.d02 + 50, CUE.d02 + 60));
    if (f >= CUE.hide) {
      const start = circlePos(1, CUE.hide);
      const w = walk(f, [
        [CUE.hide + 6, start[0], start[2]],
        [CUE.hide + 40, BECCE_HIDE.x, BECCE_HIDE.z],
      ]);
      pose.pos = [w.x, 0, w.z];
      pose.run = Math.min(1, w.speed * 14);
      pose.phase = (f - CUE.hide) * 0.5;
      pose.rotY = w.dir ?? yawTo(BECCE_HIDE, COUNT_SPOT);
      if (f > CUE.hide + 40) pose.rotY = lerpAngle(pose.rotY, yawTo(BECCE_HIDE, JAR_POS), ramp(f, CUE.hide + 38, CUE.hide + 50));
      pose.crouch = ramp(f, CUE.hide + 40, CUE.hide + 52);
      // a cheeky peek from behind the jar while Baco counts
      const peek = ramp(f, CUE.d04a + 20, CUE.d04a + 36) * (1 - ramp(f, CUE.n03, CUE.n03 + 16));
      pose.crouch -= peek * 0.4;
      pose.headYaw = peek * 0.5;
      // she sees Nenek: trembles
      pose.scared = ramp(f, CUE.d05 + 30, CUE.d05 + 50) * 0.7;
    }
    if (f >= CUE.run) {
      const leave = CUE.run + 2;
      const w = walk(f, [
        [leave, BECCE_HIDE.x, BECCE_HIDE.z],
        [leave + 18, LB.x, LB.z],
      ]);
      pose.pos = [w.x, 0, w.z];
      pose.rotY = w.dir ?? pose.rotY;
      pose.crouch = 0;
      pose.headYaw = 0;
      pose.run = 1;
      pose.phase = (f - leave) * 0.6;
      pose.scared = 1;
      if (f >= leave + 18) {
        const cl = climb(f, leave + 18);
        pose.pos = [cl.p.x, 0, cl.p.z];
        pose.lift = cl.p.y;
        pose.rotY = cl.dir;
        pose.visible = !cl.done;
      }
    }
    return pose as KidPose;
  })();

  /* Ancu: plays, hides under the house, flees second. */
  const ancu = (() => {
    const c = onCircle(2);
    const pose = { ...base(frame), pos: c.p as V, rotY: c.rot, phase: c.phase + 2.1, run: rest ? 1 : playRun };
    pose.mouth = mouth(f, ["d07_jerit"]);
    if (f >= CUE.hide) {
      const start = circlePos(2, CUE.hide);
      const front = housePoint(0.1, 0, 2.2);
      const w = walk(f, [
        [CUE.hide + 10, start[0], start[2]],
        [CUE.hide + 40, front.x, front.z],
        [CUE.hide + 60, ANCU_HIDE.x, ANCU_HIDE.z],
      ]);
      pose.pos = [w.x, 0, w.z];
      pose.run = Math.min(1, w.speed * 14);
      pose.phase = (f - CUE.hide) * 0.5;
      pose.rotY = w.dir ?? 0;
      if (f > CUE.hide + 60) pose.rotY = lerpAngle(pose.rotY, yawTo(ANCU_HIDE, COUNT_SPOT), ramp(f, CUE.hide + 58, CUE.hide + 70));
      pose.crouch = ramp(f, CUE.hide + 60, CUE.hide + 70);
      pose.scared = ramp(f, CUE.d05 + 40, CUE.d05 + 60) * 0.7;
    }
    if (f >= CUE.run) {
      const leave = CUE.run + 6;
      const w = walk(f, [
        [leave, ANCU_HIDE.x, ANCU_HIDE.z],
        [leave + 16, housePoint(0.6, 0, 2.0).x, housePoint(0.6, 0, 2.0).z],
        [leave + 30, LB.x, LB.z],
      ]);
      pose.pos = [w.x, 0, w.z];
      pose.rotY = w.dir ?? pose.rotY;
      pose.crouch = 0;
      pose.run = 1;
      pose.phase = (f - leave) * 0.6;
      pose.scared = 1;
      const climbAt = Math.max(leave + 30, CUE.run + 2 + 18 + 22);
      if (f >= climbAt) {
        const cl = climb(f, climbAt);
        pose.pos = [cl.p.x, 0, cl.p.z];
        pose.lift = cl.p.y;
        pose.rotY = cl.dir;
        pose.visible = !cl.done;
      }
    }
    return pose as KidPose;
  })();

  return { baco, becce, ancu };
};

/* ------------------------------------------------------------------ Nenek Pakande */

export const nenekPose = (frame: number, bacoPos: readonly number[]): NenekPose => {
  const f = onTwos(frame);
  const toBaco = (p: THREE.Vector3) => yawTo(p, { x: bacoPos[0], z: bacoPos[2] });
  let pos = N_HIDE.clone();
  let rotY = yawTo(N_HIDE, COUNT_SPOT);
  let lean = 0;
  let reach = 0;
  let loom = 0;
  let headPitch = 0;
  let headYaw = 0;
  let glow = 0;
  let opacity = ramp(f, CUE.emerge, CUE.emerge + 24);
  let wind = 0.5;
  let sink = 0;

  if (f >= CUE.eyes) {
    pos = N_HIDE.clone().lerp(N_PEEK, ramp(f, CUE.eyes, CUE.eyes + 30));
    glow = ramp(f, CUE.eyes, CUE.eyes + 20) * 0.8;
    sink = -0.25;
    headYaw = -0.3;
  }
  if (f >= CUE.emerge) {
    const t = ramp(f, CUE.emerge, CUE.d05 + 6, linear);
    const [x, z] = track(t, [
      [0, N_PEEK.x, N_PEEK.z],
      [0.45, N_ROUND.x, N_ROUND.z],
      [1, N_NEXT.x, N_NEXT.z],
    ]);
    pos = new THREE.Vector3(x, 0, z);
    rotY = toBaco(pos);
    sink = -0.25 * (1 - ramp(f, CUE.emerge, CUE.d05));
    glow = 0.8 + 0.2 * ramp(f, CUE.emerge, CUE.d05);
    loom = 0.5 * Math.sin(Math.PI * clamp01((f - CUE.emerge) / 80));
    headYaw = -0.3 * (1 - t);
    wind = 0.9;
  }
  if (f >= CUE.d05) {
    lean = 0.2 * ramp(f, CUE.d05, CUE.d05 + 60);
    reach = ramp(f, CUE.d05 + 50, CUE.turn - 10) * 0.85;
    headPitch = -0.25 * ramp(f, CUE.d05, CUE.d05 + 30);
    headYaw = Math.sin(f * 0.05) * 0.12;
    wind = 0.7;
  }
  if (f >= CUE.turn) {
    // the scare: she rears up, arms high
    const boo = ramp(f, CUE.d06 - 4, CUE.d06 + 6, outQuint) * (1 - ramp(f, CUE.run + 10, CUE.run + 40));
    loom = boo;
    reach = reach * (1 - boo);
    lean = 0.2 - 0.35 * boo;
    headPitch = -0.25 + 0.15 * boo;
    wind = 1.2;
  }
  if (f >= CUE.run) {
    const t = ramp(f, CUE.run + 20, CUE.door + 10);
    pos = N_NEXT.clone().lerp(N_YARD, t);
    rotY = lerpAngle(toBaco(N_NEXT), yawTo(pos, LB), ramp(f, CUE.run, CUE.run + 30));
    headPitch = 0;
    wind = 0.8;
  }
  if (f >= CUE.d08 - 20) {
    // turns to us, the audience
    rotY = lerpAngle(yawTo(N_YARD, LB), yawTo(N_YARD, { x: 1.5, z: 2.0 }), ramp(f, CUE.d08 - 20, CUE.d08 + 10));
    lean = 0.1;
    headPitch = -0.1;
    headYaw = Math.sin(f * 0.06) * 0.1;
    loom = 0.35 * ramp(f, CUE.d08 + 70, CUE.d08 + 100);
  }
  if (f >= CUE.vanish) {
    const v = ramp(f, CUE.vanish, CUE.vanish + 50);
    opacity = 1 - v;
    sink = v * 0.9;
    rotY += v * 2.5;
    wind = 1.2;
  }
  if (f >= CUE.vanish + 52) opacity = 0;

  return {
    pos: [pos.x, sink, pos.z],
    rotY,
    lean,
    headYaw,
    headPitch,
    reach,
    loom,
    mouth: mouth(f, ["d05_nenek", "d08_nenek"]) + (f >= CUE.d06 - 2 && f < CUE.d06 + 18 ? 0.8 : 0),
    glow: glow * (0.85 + 0.15 * Math.sin(f * 0.3)),
    opacity,
    wind,
    frame: f,
  };
};

/* ------------------------------------------------------------------ the night around them */

/** 0..1: how haunted the night is (cold green light, closer fog). */
export const horror = (f: number) => ramp(f, CUE.wind, CUE.emerge) * 0.6 + ramp(f, CUE.emerge, CUE.d05) * 0.4 - ramp(f, CUE.vanish, CUE.n04 + 60);

export const envState = (frame: number): EnvState => {
  const f = frame;
  const cover = ramp(f, CUE.cloud, CUE.cloud + 100) + ramp(f, CUE.n04, CUE.n04 + 120);
  const torch =
    1 -
    0.45 * ramp(f, CUE.wind, CUE.wind + 80) -
    0.25 * ramp(f, CUE.eyes, CUE.eyes + 30) -
    0.18 * ramp(f, CUE.d06 - 4, CUE.d06 + 4) +
    0.6 * ramp(f, CUE.n04, CUE.n04 + 50);
  const gust = (a: number, len: number, amp: number) => amp * Math.sin(Math.PI * clamp01((f - a) / len));
  const wind = Math.min(
    1.3,
    0.12 + gust(CUE.wind, 200, 0.9) + gust(CUE.emerge - 10, 120, 0.7) + gust(CUE.d06 - 4, 60, 0.8) + gust(CUE.vanish - 10, 90, 0.8) +
      0.25 * ramp(f, CUE.wind + 100, CUE.wind + 140) * (1 - ramp(f, CUE.n04, CUE.n04 + 60)),
  );
  return {
    frame: f,
    cover,
    torch: Math.max(0.1, torch),
    wind,
    lamp: 1 - ramp(f, CUE.shutter - 2, CUE.shutter + 4) + 0.85 * ramp(f, CUE.n04 + 30, CUE.n04 + 70),
    shutter: ramp(f, CUE.shutter - 6, CUE.shutter, inOut) * (1 - 0.45 * ramp(f, CUE.n04 + 40, CUE.n04 + 80)),
    door: 1 - ramp(f, CUE.door - 8, CUE.door, (t) => t * t),
    mother: ramp(f, CUE.d01 - 16, CUE.d01 + 4) * (1 - ramp(f, CUE.d02 + 60, CUE.d02 + 80)),
    motherMouth: mouth(f, ["d01_ibu"]),
    fireflies: 1 - ramp(f, CUE.eyes - 20, CUE.eyes + 10) + ramp(f, CUE.n04 + 20, CUE.n04 + 60),
    mist: ramp(f, CUE.wind, CUE.emerge) * (1 - 0.6 * ramp(f, CUE.vanish + 20, CUE.n04 + 80)),
  };
};

/* ------------------------------------------------------------------ camera */

/** [frame, camera x, y, z, target x, y, z, fov] */
const SHOTS: readonly (readonly [number, number, number, number, number, number, number, number])[] = [
  [0, 0.5, 8.5, 17, 0, 2.6, -6, 40],
  [CUE.n01, 0.3, 5.2, 13, 0, 1.8, -4, 40],
  [CUE.d01 - 12, 0.6, 2.6, 7.5, -0.3, 1.0, -1.2, 40],
  [CUE.d01 + 30, -1.5, 2.1, 3.3, -4.3, 2.25, -1.3, 38],
  [CUE.d02 - 6, -1.7, 2.0, 2.9, -4.3, 2.25, -1.3, 36],
  [CUE.d02 + 26, 0.9, 1.35, 3.6, 0.3, 0.75, -0.3, 40],
  [CUE.hide, 1.0, 1.3, 3.3, 0.4, 0.75, -0.3, 40],
  [CUE.hide + 40, 0.8, 3.2, 8.0, -0.2, 0.8, -1.5, 42],
  [CUE.d04a - 10, 1.0, 3.0, 7.4, 0.3, 0.8, -1.6, 42],
  [CUE.d04a + 40, 1.7, 1.45, 0.9, 3.6, 1.05, -2.9, 40],
  [CUE.n03 + 10, 1.8, 1.5, 1.2, 3.8, 1.2, -3.0, 40],
  [CUE.n03 + 80, -2.0, 1.6, 2.6, 2.2, 5.2, -10, 44],
  [CUE.d04b - 6, -2.1, 1.7, 2.9, 2.4, 5.4, -10.5, 44],
  [CUE.d04b + 40, 2.2, 1.4, 1.0, 4.1, 1.7, -3.4, 38],
  [CUE.emerge, 2.1, 1.35, 0.9, 4.1, 1.65, -3.2, 40],
  [CUE.d05, 1.5, 1.25, 1.1, 4.0, 1.3, -2.5, 42],
  [CUE.d06 - 5, 1.95, 1.2, 0.55, 4.0, 1.35, -2.5, 40],
  // cut: over her shoulder, onto Baco's face
  [CUE.d06 - 4, 5.1, 1.45, -0.15, 3.45, 0.9, -2.6, 38],
  [CUE.run + 6, 4.85, 1.35, -0.55, 3.45, 0.85, -2.6, 34],
  [CUE.run + 36, 1.8, 2.8, 5.8, -1.6, 1.2, -1.6, 44],
  [CUE.door + 4, 0.2, 2.6, 4.6, -2.8, 1.6, -1.6, 42],
  [CUE.d08 - 10, 1.0, 1.75, 2.0, 2.3, 1.85, -1.4, 38],
  [CUE.vanish - 4, 1.5, 1.85, 0.9, 2.4, 1.95, -1.4, 33],
  [CUE.vanish + 50, 1.0, 2.4, 4.5, 1.8, 1.8, -1.5, 42],
  [CUE.n04 + 140, 0.2, 6.2, 14, -0.5, 2.8, -6, 42],
  [CUE.total, 0.2, 7.0, 15.5, -0.5, 3.4, -6, 42],
];

export const cameraAt = (frame: number) => {
  const k = track(frame, SHOTS);
  const pos = new THREE.Vector3(k[0], k[1], k[2]);
  const target = new THREE.Vector3(k[3], k[4], k[5]);
  // hand-held breathing, plus jolts for the scare and the door slam
  const shake =
    0.012 +
    0.08 * Math.max(0, 1 - Math.max(0, frame - CUE.d06) / 30) * (frame >= CUE.d06 ? 1 : 0) +
    0.035 * Math.max(0, 1 - Math.max(0, frame - CUE.door) / 14) * (frame >= CUE.door ? 1 : 0);
  pos.x += noise1(1, frame * 0.05) * shake + noise1(4, frame * 0.6) * (shake - 0.012);
  pos.y += noise1(2, frame * 0.05) * shake + noise1(5, frame * 0.6) * (shake - 0.012);
  target.x += noise1(3, frame * 0.04) * shake * 0.5;
  return { pos, target, fov: k[6] };
};
