import React from "react";
import { blink, noise, rot, saccade } from "../buku/anim";
import { type Gaze, type Mood, TalkMouth, useUid } from "../buku/kit";
import { type Pt, quadAt, sampleQuad, tapered } from "./geom";

const TAN = "#dcaa6c";
const TAN_DARK = "#c18e52";
const TAN_LIGHT = "#efcc95";
const LINE = "#7a5230";
const TUFT = "#8a5a32";

const THIGH = 84;
const SHIN = 80;
const NECK_BASE: Pt = { x: 106, y: -214 };
const NECK_LEN = 140;
const NECK_REST = -58;
const HUMP: Pt = { x: -6, y: -306 };
const TORSO =
  "M -128 -200 C -130 -232 -112 -244 -88 -244 C -70 -270 -50 -308 -6 -308 C 38 -308 62 -270 80 -248 C 104 -246 132 -232 136 -200 C 140 -166 118 -148 86 -148 L -84 -150 C -112 -152 -126 -172 -128 -200 Z";

type BaraProps = {
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly flip?: boolean;
  /** Pacing speed (radians per frame); 0 stands still. Ground speed is about 27 × walk × s px/frame. */
  readonly walk?: number;
  readonly mood?: Mood;
  readonly talk?: number;
  readonly gaze?: Gaze;
  /** Neck angle added to the rest pose (degrees, + = down) and head angle (+ = nose down). */
  readonly neck?: number;
  readonly head?: number;
  /** The neck reaches a little further (drinking). */
  readonly stretch?: number;
  /** 0..1: lying down with the legs folded under (couched). */
  readonly couch?: number;
  readonly lift?: number;
  readonly squash?: number;
  /** Chews now and then when not talking. */
  readonly chew?: boolean;
  /** 0..1 tail and ear wag (happy). */
  readonly wag?: number;
  /** Whole-body tilt (degrees) about the feet: for sliding down a dune. */
  readonly tilt?: number;
  readonly shadow?: boolean;
  readonly seed?: number;
};

const neckPts = (neck: number, stretch: number) => {
  const a = ((NECK_REST + neck) * Math.PI) / 180;
  // the neck dips forward from the chest and rises to the head; reaching down it arcs over instead
  const bend = ((NECK_REST + neck + 55 - 80 * Math.min(1, Math.max(0, neck / 120))) * Math.PI) / 180;
  const L = NECK_LEN * stretch;
  const top = { x: NECK_BASE.x + L * Math.cos(a), y: NECK_BASE.y + L * Math.sin(a) };
  const ctrl = { x: NECK_BASE.x + 0.55 * L * Math.cos(bend), y: NECK_BASE.y + 0.55 * L * Math.sin(bend) };
  return { top, ctrl };
};

const phase = (f: number, walk: number, seed: number) => f * walk + seed * 0.7;

/** Where Bara's hump top is in the scene (for Piko to sit on). */
export const baraHump = (
  x: number,
  y: number,
  s: number,
  f: number,
  opts: { readonly walk?: number; readonly couch?: number; readonly flip?: boolean; readonly lift?: number; readonly seed?: number } = {},
) => {
  const { walk = 0, couch = 0, flip = false, lift = 0, seed = 1 } = opts;
  const ph = phase(f, walk, seed);
  const bob = walk > 0 ? -3.5 * Math.abs(Math.sin(ph)) : 1.2 * Math.sin(f / 16);
  return { x: x + (flip ? -1 : 1) * s * HUMP.x, y: y + s * (HUMP.y + bob + 131 * couch - lift) };
};

/** Where Bara's nose is (for breath puffs). */
export const baraNose = (x: number, y: number, s: number, neck = 0, head = 0, flip = false, stretch = 1) => {
  const { top } = neckPts(neck, stretch);
  const n = rot(74 * 1.1, -2 * 1.1, 8 + head);
  return { x: x + (flip ? -1 : 1) * s * (top.x + n.x), y: y + s * (top.y + n.y) };
};

/** Full leg width along the leg (0 hip, 0.5 knee, 1 foot): a strong thigh, a knobbly knee, a slim shin. */
const legWidth = (t: number) => {
  if (t < 0.5) return 52 - 52 * t;
  const k = (t - 0.5) / 0.5;
  return 26 - 9 * Math.sqrt(k) + 1 * k;
};

const Leg: React.FC<{
  readonly hx: number;
  readonly hy: number;
  readonly a: number;
  readonly b: number;
  readonly k: number;
  readonly fill: string;
}> = ({ hx, hy, a, b, k, fill }) => {
  const kn = rot(0, THIGH * k, a);
  const knee = { x: hx + kn.x, y: hy + kn.y };
  const ft = rot(0, SHIN * k, a + b);
  const foot = { x: knee.x + ft.x, y: knee.y + ft.y };
  const pts = [
    { x: hx, y: hy },
    { x: (hx + knee.x) / 2, y: (hy + knee.y) / 2 },
    knee,
    { x: (knee.x + foot.x) / 2, y: (knee.y + foot.y) / 2 },
    foot,
  ];
  return (
    <g>
      <path d={tapered(pts, legWidth)} fill={fill} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
      <path d={`M ${knee.x - 7} ${knee.y - 3} q 7 5 14 0`} stroke={LINE} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.45} />
      <ellipse cx={foot.x + 4} cy={foot.y + 2} rx={19} ry={7.5} fill={TAN_DARK} stroke={LINE} strokeWidth={3} transform={`rotate(${(a + b) * 0.35} ${foot.x} ${foot.y})`} />
    </g>
  );
};

/**
 * Bara the dromedary camel. Origin on the ground under the body, facing right.
 * About 370 px tall to the top of the head at s = 1; the hump top is at (-9, -287).
 */
export const Bara: React.FC<BaraProps> = ({
  x,
  y,
  f,
  s = 1,
  flip = false,
  walk = 0,
  mood = "happy",
  talk = 0,
  gaze,
  neck = 0,
  head = 0,
  stretch = 1,
  couch = 0,
  lift = 0,
  squash = 1,
  chew = true,
  wag = 0,
  tilt = 0,
  shadow = true,
  seed = 1,
}) => {
  const id = useUid();
  const ph = phase(f, walk, seed);
  const walking = walk > 0;
  const legA = (p: number) => (walking ? -15 * Math.cos(p) : 0);
  const legB = (p: number) => (walking ? 34 * Math.max(0, -Math.sin(p)) : 0);
  const k = 1 - 0.8 * couch;
  const bob = walking ? -3.5 * Math.abs(Math.sin(ph)) : 1.2 * Math.sin(f / 16);
  const roll = walking ? 1.2 * Math.sin(ph) : 0.6 * noise(f, seed);
  const nodNeck = walking ? 3 * Math.sin(2 * ph + 0.8) : 2 * noise(f * 0.8, seed + 1);
  const nodHead = walking ? 4 * Math.sin(2 * ph + 1.6) : 3 * noise(f * 1.1, seed + 2) + (talk > 0.05 ? 4 * talk : 0);
  const { top, ctrl } = neckPts(neck + nodNeck, stretch);
  const neckPath = tapered(sampleQuad(NECK_BASE, ctrl, top, 12), (t) => 54 - 24 * t);
  const tb = 0.2;
  const bp = quadAt(NECK_BASE, ctrl, top, tb);
  const bq = quadAt(NECK_BASE, ctrl, top, tb + 0.04);
  const len = Math.hypot(bq.x - bp.x, bq.y - bp.y) || 1;
  const nx = -(bq.y - bp.y) / len;
  const ny = (bq.x - bp.x) / len;
  const bw = (54 - 24 * tb) / 2;
  const hang = { x: bp.x + nx * bw, y: bp.y + ny * bw };
  const bellSwing = walking ? 18 * Math.sin(2 * ph - 1) : 5 * Math.sin(f / 19 + seed);
  const b = blink(f, seed);
  const g = gaze ?? saccade(f, seed);
  const chewing = chew && talk <= 0.05 && Math.sin(f / 47 + seed) > 0.2;
  const jaw = chewing ? Math.sin(f * 0.55) : 0;
  const ear = -6 + 10 * Math.max(0, Math.sin(f / 37 + seed)) ** 20 + wag * 8 * Math.sin(f * 0.5);
  const tail = 10 * Math.sin(f * 0.07 + seed) + (walking ? 7 * Math.sin(ph) : 0) + wag * 18 * Math.sin(f * 0.45);
  const laugh = mood === "squint";
  const mouthOpen = Math.max(talk, laugh ? 0.55 + 0.25 * Math.sin(f * 0.9) : 0, mood === "surprised" ? 0.45 : 0);
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s}) rotate(${tilt})`}>
      {shadow ? <ellipse cx={0} cy={2} rx={150 * (1 - Math.min(0.4, lift / 300))} ry={12} fill="rgba(70,50,20,0.22)" /> : null}
      <g transform={`translate(0 ${-lift}) scale(${2 - squash} ${squash})`}>
        <g transform={`translate(0 ${131 * couch})`}>
          {/* far legs */}
          <Leg hx={110} hy={-172} a={legA(ph + Math.PI)} b={legB(ph + Math.PI)} k={k} fill={TAN_DARK} />
          <Leg hx={-58} hy={-172} a={legA(ph + Math.PI)} b={legB(ph + Math.PI)} k={k} fill={TAN_DARK} />
          {/* near legs move together, in opposite phase to the far ones: a pacing gait */}
          <Leg hx={84} hy={-168} a={legA(ph)} b={legB(ph)} k={k} fill={TAN} />
          <Leg hx={-84} hy={-168} a={legA(ph)} b={legB(ph)} k={k} fill={TAN} />
        </g>
        <g transform={`translate(0 ${bob + 131 * couch}) rotate(${roll} 0 -200)`}>
          {/* tail */}
          <g transform={`translate(-124 -204) rotate(${tail})`}>
            <path d="M 0 0 C -8 18 -10 40 -6 62" stroke={LINE} strokeWidth={10} fill="none" strokeLinecap="round" />
            <path d="M 0 0 C -8 18 -10 40 -6 62" stroke={TAN} strokeWidth={5} fill="none" strokeLinecap="round" />
            <ellipse cx={-6} cy={66} rx={6.5} ry={11} fill={TUFT} />
          </g>
          {/* neck, then the body over its base */}
          <path d={neckPath} fill={TAN} stroke={LINE} strokeWidth={3.2} strokeLinejoin="round" />
          <clipPath id={`${id}-torso`}>
            <path d={TORSO} />
          </clipPath>
          <path d={TORSO} fill={TAN} />
          <g clipPath={`url(#${id}-torso)`}>
            <ellipse cx={-6} cy={-150} rx={110} ry={20} fill={TAN_LIGHT} />
            <ellipse cx={-26} cy={-292} rx={38} ry={11} fill="rgba(255,255,255,0.25)" transform="rotate(-18 -26 -292)" />
            <ellipse cx={-110} cy={-200} rx={30} ry={60} fill="rgba(120,80,40,0.12)" />
          </g>
          <path d={TORSO} fill="none" stroke={LINE} strokeWidth={3.5} />
          <path d="M -34 -290 q 6 -6 12 0 q 6 -6 12 0 M 2 -296 q 6 -6 12 0" stroke={TAN_DARK} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          {/* bell on a red cord */}
          <path d={`M ${bp.x - nx * bw} ${bp.y - ny * bw} L ${hang.x} ${hang.y}`} stroke="#c8423a" strokeWidth={5} strokeLinecap="round" />
          <g transform={`translate(${hang.x} ${hang.y}) rotate(${bellSwing})`}>
            <path d="M 0 0 L 0 6" stroke="#c8423a" strokeWidth={3} />
            <path d="M -9 20 C -9 8 -6 5 0 5 C 6 5 9 8 9 20 Z" fill="#f2c14e" stroke="#a87a18" strokeWidth={2.2} />
            <circle cx={0} cy={21} r={2.6} fill="#a87a18" />
          </g>
          {/* head */}
          <g transform={`translate(${top.x} ${top.y}) rotate(${8 + head + nodHead}) scale(1.1)`}>
            <g transform={`rotate(${ear} -6 -30)`}>
              <path d="M -10 -26 C -22 -40 -18 -50 -8 -48 C 0 -44 2 -34 -2 -28 Z" fill={TAN} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
              <path d="M -9 -31 C -15 -39 -13 -44 -8 -43 C -4 -40 -3 -35 -5 -31 Z" fill="#e9a39a" />
            </g>
            <path d="M -18 -14 C -18 -38 12 -44 28 -32 C 42 -23 66 -22 75 -8 C 81 6 70 17 55 16 C 39 15 18 15 3 9 C -11 3 -18 -4 -18 -14 Z" fill={TAN} stroke={LINE} strokeWidth={3.2} strokeLinejoin="round" />
            <path d="M 2 -40 q 3 -9 9 -4 q 4 -9 10 -2 q 5 -6 8 2" stroke={TUFT} strokeWidth={3} fill="none" strokeLinecap="round" />
            <ellipse cx={38} cy={0} rx={8} ry={4.5} fill="#ef9a8c" opacity={0.5} />
            {/* eye with a heavy lid and long lashes */}
            {mood === "squint" || mood === "sleepy" || b < 0.3 ? (
              <path
                d={mood === "squint" ? "M 12 -18 Q 21 -28 30 -18" : "M 12 -21 Q 21 -14 30 -21"}
                stroke="#3a2a1a"
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
              />
            ) : (
              <g transform={`translate(21 -19) scale(1 ${b * (mood === "surprised" ? 1.15 : 1)})`}>
                <ellipse rx={8.5} ry={9.5} fill="#fff" stroke={LINE} strokeWidth={2} />
                <circle cx={2.6 * g.x} cy={1 + 2.6 * g.y} r={mood === "surprised" ? 3.6 : 5} fill="#2f2117" />
                <circle cx={2.6 * g.x + 1.8} cy={-1.4 + 2.6 * g.y} r={1.7} fill="#fff" />
                {mood === "surprised" ? null : <path d="M -9.5 -3 Q 0 -10 9.5 -3 L 9.5 -11 L -9.5 -11 Z" fill={TAN} />}
              </g>
            )}
            <path d="M 11 -24 Q 21 -31 31 -24" stroke={LINE} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            <path d="M 13 -26 L 9 -32 M 18 -28 L 16 -35 M 24 -28 L 25 -35 M 29 -26 L 32 -32" stroke="#3a2a1a" strokeWidth={2} strokeLinecap="round" />
            {mood === "sad" ? <path d="M 12 -34 L 28 -30" stroke={LINE} strokeWidth={2.5} strokeLinecap="round" /> : null}
            <path d="M 66 -9 q 5 -5 10 0" stroke={LINE} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            {mouthOpen > 0.05 ? (
              <TalkMouth cx={60} cy={10} open={mouthOpen} w={9} />
            ) : (
              <path
                d={`M ${48 + jaw} ${10 + Math.abs(jaw)} Q ${61 + jaw * 1.5} ${18 + Math.abs(jaw) * 1.5} ${73 + jaw} ${8}`}
                stroke="#5a3a24"
                strokeWidth={3}
                fill="none"
                strokeLinecap="round"
              />
            )}
            <path d="M 70 4 q 4 3 3 8" stroke={LINE} strokeWidth={2} fill="none" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </g>
  );
};
