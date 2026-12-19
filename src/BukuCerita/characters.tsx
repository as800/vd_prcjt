import React, { useId } from "react";
import { blink, hopCycle, noise, rot, saccade } from "./anim";

/** Unique, CSS-safe id prefix: each spread is drawn several times at once. */
export const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, "");

export type Mood = "happy" | "sad" | "surprised" | "squint" | "sleepy";
export type Gaze = { readonly x: number; readonly y: number };

const OUTLINE = "#3d3a2e";

/** An open, talking mouth: `open` 0..1 from the narrator's voice. */
const TalkMouth: React.FC<{
  readonly cx: number;
  readonly cy: number;
  readonly open: number;
  readonly w?: number;
}> = ({ cx, cy, open, w = 7 }) => (
  <g>
    <ellipse cx={cx} cy={cy} rx={w + 2 * open} ry={1.5 + 7.5 * open} fill="#7a3434" stroke="#5a2a2a" strokeWidth={1.5} />
    {open > 0.35 ? <ellipse cx={cx} cy={cy + 4 * open} rx={w * 0.6} ry={2.5 * open} fill="#e88a8a" /> : null}
  </g>
);

// ---------------------------------------------------------------- Kuku

type KukuProps = {
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  /** Walk cycle speed (radians per frame); 0 stands still. */
  readonly walk?: number;
  /** Head tilt upwards, degrees. */
  readonly look?: number;
  readonly mood?: Mood;
  /** 0..1: front leg raised to hold a kite string. */
  readonly hold?: number;
  /** Waves the raised front leg. */
  readonly waving?: boolean;
  readonly kiteOnBack?: boolean;
  /** 0..1 mouth opening while speaking. */
  readonly talk?: number;
  /** Where the eyes look; defaults to little darting glances. */
  readonly gaze?: Gaze;
  /** Scripted jump: lift in px (positive = up) and vertical squash/stretch. */
  readonly lift?: number;
  readonly squash?: number;
  readonly seed?: number;
};

const SKIN = "#a8cf72";
const SKIN_DARK = "#86b257";
const SKIN_LINE = "#5e8a3a";

const Leg: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly a: number;
  readonly fill: string;
  readonly lift?: number;
  readonly len?: number;
}> = ({ x, y, a, fill, lift = 0, len = 1 }) => (
  <g transform={`translate(${x} ${y - lift}) rotate(${a} 0 -24) translate(0 -24) scale(1 ${len}) translate(0 24)`}>
    <path d="M -12 0 Q -14 -26 0 -30 Q 14 -26 12 0 Q 0 7 -12 0 Z" fill={fill} stroke={SKIN_LINE} strokeWidth={3} />
    <path d="M -6 -2 L -6 2 M 0 -1 L 0 3 M 6 -2 L 6 2" stroke={SKIN_LINE} strokeWidth={2} strokeLinecap="round" />
  </g>
);

const holdAngle = (hold: number, waving: boolean, f: number) =>
  -140 * hold + (waving ? 26 * Math.sin(f * 0.42) : 0) + 4 * noise(f, 9) * hold;

/** World position of Kuku's raised front foot (for kite strings). */
export const kukuHand = (x: number, y: number, s: number, hold: number, f = 0, waving = false) => {
  const v = rot(0, 28 * (1 + 0.35 * hold), holdAngle(hold, waving, f));
  return { x: x + s * (48 + v.x), y: y + s * (-26 + v.y) };
};

/** Kuku the little turtle, facing right, origin on the ground under the shell. */
export const Kuku: React.FC<KukuProps> = ({
  x,
  y,
  f,
  s = 1,
  walk = 0,
  look = 0,
  mood = "happy",
  hold = 0,
  waving = false,
  kiteOnBack = false,
  talk = 0,
  gaze,
  lift = 0,
  squash = 1,
  seed = 1,
}) => {
  const id = useUid();
  const ph = f * walk;
  const walking = walk > 0;
  // walk: two bumps per cycle, shell rocks, head follows a moment later
  const bob = walking ? -3.5 * (0.5 - 0.5 * Math.cos(2 * ph)) : 0;
  const rock = walking ? 2.2 * Math.sin(ph) : 0.8 * noise(f, seed);
  const headBob = walking ? -3 * (0.5 - 0.5 * Math.cos(2 * ph - 0.9)) : 1.5 * noise(f * 1.3, seed + 2);
  const legA = (p: number) => (walking ? 22 * Math.sin(p) : 0);
  const legLift = (p: number) => (walking ? 6 * Math.max(0, Math.cos(p)) : 0);
  const breathe = 1 + 0.014 * Math.sin(f / 13);
  const b = blink(f, seed);
  const closed = mood === "squint" || mood === "sleepy";
  const g = gaze ?? saccade(f, seed);
  const headTilt = look + 4 * noise(f, seed + 5) + (talk > 0.05 ? 3 * talk : 0);
  const frontAngle = hold ? holdAngle(hold, waving, f) : legA(ph);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={4} cy={2} rx={92 * (1 - Math.min(0.4, lift / 150))} ry={10} fill="rgba(40,50,30,0.22)" />
      <g transform={`translate(0 ${bob - lift}) scale(${2 - squash} ${squash}) rotate(${rock} 0 -10)`}>
        {/* far legs */}
        <Leg x={64} y={-6} a={legA(ph + Math.PI)} lift={legLift(ph + Math.PI)} fill={SKIN_DARK} />
        <Leg x={-26} y={-6} a={legA(ph)} lift={legLift(ph)} fill={SKIN_DARK} />
        {/* tail wags a little */}
        <g transform={`rotate(${8 * Math.sin(f * 0.15 + seed)} -76 -26)`}>
          <path d="M -78 -32 Q -100 -28 -106 -16 Q -90 -18 -74 -22 Z" fill={SKIN} stroke={SKIN_LINE} strokeWidth={3} />
        </g>
        {/* neck and head */}
        <g transform={`translate(0 ${headBob}) rotate(${-headTilt} 66 -46)`}>
          <path d="M 58 -40 C 80 -46 92 -58 100 -74" stroke={SKIN_LINE} strokeWidth={34} strokeLinecap="round" fill="none" />
          <path d="M 58 -40 C 80 -46 92 -58 100 -74" stroke={SKIN} strokeWidth={28} strokeLinecap="round" fill="none" />
          <ellipse cx={114} cy={-82} rx={37} ry={32} fill={SKIN} stroke={SKIN_LINE} strokeWidth={3} />
          <ellipse cx={108} cy={-104} rx={14} ry={5} fill="rgba(255,255,255,0.3)" />
          {!closed && b > 0.3 ? (
            <g transform={`translate(124 -92) scale(1 ${b}) translate(-124 92)`}>
              <ellipse cx={124} cy={-92} rx={11} ry={13} fill="#fff" stroke={SKIN_LINE} strokeWidth={2} />
              <circle cx={126 + 3.5 * g.x} cy={-91 + 4 * g.y} r={mood === "surprised" ? 5 : 6.5} fill="#2a2620" />
              <circle cx={128.5 + 3.5 * g.x} cy={-94 + 4 * g.y} r={2.3} fill="#fff" />
              {/* upper lid follows the blink */}
              <path d="M 112 -98 Q 124 -108 136 -98" stroke={SKIN_LINE} strokeWidth={2.5} fill="none" strokeLinecap="round" />
            </g>
          ) : (
            <path
              d={mood === "squint" ? "M 114 -96 L 132 -91 L 114 -86" : "M 114 -92 Q 124 -85 134 -92"}
              stroke="#2a2620"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          )}
          <ellipse cx={112} cy={-70} rx={10} ry={6} fill="#f2958f" opacity={0.55 + 0.2 * talk} />
          <circle cx={147} cy={-86} r={1.8} fill={SKIN_LINE} />
          {talk > 0.05 ? (
            <TalkMouth cx={135} cy={-66} open={talk} />
          ) : mood === "surprised" ? (
            <ellipse cx={137} cy={-66} rx={5.5} ry={7} fill="#7a3434" />
          ) : mood === "sad" ? (
            <path d="M 127 -63 Q 135 -71 143 -64" stroke="#5a3a2a" strokeWidth={3.5} strokeLinecap="round" fill="none" />
          ) : mood === "squint" ? (
            <path d="M 126 -66 L 144 -66" stroke="#5a3a2a" strokeWidth={3.5} strokeLinecap="round" />
          ) : (
            <path d="M 125 -70 Q 134 -60 144 -71" stroke="#5a3a2a" strokeWidth={3.5} strokeLinecap="round" fill="none" />
          )}
        </g>
        {/* shell, breathing */}
        <g transform={`translate(0 -26) scale(${1 + (1 - breathe) * 0.5} ${breathe}) translate(0 26)`}>
          <clipPath id={`${id}-dome`}>
            <path d="M -82 -26 C -84 -92 -34 -122 2 -122 C 40 -122 86 -94 84 -26 Z" />
          </clipPath>
          <path d="M -82 -26 C -84 -92 -34 -122 2 -122 C 40 -122 86 -94 84 -26 Z" fill="#5aa15e" />
          <g clipPath={`url(#${id}-dome)`} stroke="#33703c" strokeWidth={4} strokeLinejoin="round">
            <polygon points="-22,-98 26,-98 42,-70 26,-44 -22,-44 -38,-70" fill="#7cc07a" />
            <polygon points="-38,-70 -22,-44 -64,-36 -86,-56 -66,-90" fill="#6db46c" />
            <polygon points="42,-70 26,-44 68,-36 90,-56 68,-92" fill="#6db46c" />
            <polygon points="-22,-98 26,-98 40,-130 -36,-130" fill="#6db46c" />
            <polygon points="-66,-90 -22,-98 -36,-130 -90,-120" fill="#62a862" />
            <polygon points="68,-92 26,-98 40,-130 96,-120" fill="#62a862" />
          </g>
          <path d="M -82 -26 C -84 -92 -34 -122 2 -122 C 40 -122 86 -94 84 -26 Z" fill="none" stroke="#2f6b3a" strokeWidth={4} />
          <ellipse cx={-22} cy={-102} rx={24} ry={8} fill="rgba(255,255,255,0.28)" transform="rotate(-18 -22 -102)" />
          <path d="M -90 -32 Q 2 -12 92 -32 L 92 -20 Q 2 0 -90 -20 Z" fill="#3f8448" stroke="#2f6b3a" strokeWidth={3.5} strokeLinejoin="round" />
          {kiteOnBack ? (
            <g transform={`translate(-6 -118) rotate(${-28 + (walking ? 3 * Math.sin(ph + 0.6) : 0)}) scale(0.52)`}>
              <LeafKiteBody f={f} />
            </g>
          ) : null}
        </g>
        {/* near legs */}
        <Leg x={-42} y={-2} a={legA(ph + Math.PI)} lift={legLift(ph + Math.PI)} fill={SKIN} />
        <Leg x={48} y={-2} a={frontAngle} lift={hold ? 0 : legLift(ph)} len={1 + 0.35 * hold} fill={SKIN} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- Lala

type LalaProps = {
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  /** Hop height in px; 0 = no hop. */
  readonly hop?: number;
  readonly hopPeriod?: number;
  readonly arms?: "down" | "up" | "hold";
  readonly mood?: Mood;
  /** 0..1 strength of wind blowing the ears to the right. */
  readonly wind?: number;
  readonly talk?: number;
  readonly gaze?: Gaze;
  readonly lift?: number;
  readonly squash?: number;
  readonly seed?: number;
  readonly fur?: string;
  readonly furLine?: string;
};

/** World position of Lala's raised right paw (for kite strings). */
export const lalaHand = (x: number, y: number, s: number) => ({ x: x + s * 66, y: y + s * -150 });

/** Lala the rabbit, front view, origin between the feet. */
export const Lala: React.FC<LalaProps> = ({
  x,
  y,
  f,
  s = 1,
  hop = 0,
  hopPeriod = 24,
  arms = "down",
  mood = "happy",
  wind = 0,
  talk = 0,
  gaze,
  lift = 0,
  squash = 1,
  seed = 2,
  fur: FUR = "#fbf3e8",
  furLine: FUR_LINE = "#cdb79e",
}) => {
  const h = hop ? hopCycle(f + seed * 5, hopPeriod, hop) : { y: 0, sy: 1 + 0.012 * Math.sin(f / 12), v: 0, land: 0 };
  const sy = h.sy * squash;
  const up = -h.y + lift;
  const b = blink(f, seed);
  const g = gaze ?? saccade(f, seed);
  const sway = 2.5 * noise(f, seed) + (talk > 0.05 ? 2 * Math.sin(f * 0.2) : 0);
  // ears trail behind the motion: they spread when rising, flop out on landing
  const spread = -14 * h.v + 18 * h.land + 3 * noise(f * 1.5, seed + 1);
  const gust = wind * (38 + 14 * Math.sin(f * 0.8) + 6 * Math.sin(f * 1.9));
  const swing = hop ? 25 * h.v : 0;
  const armL = arms === "up" ? 150 + 14 * Math.sin(f * 0.5) : 18 - swing;
  const armR =
    arms === "up" ? -150 - 14 * Math.sin(f * 0.5 + 1) : arms === "hold" ? -118 + 4 * noise(f, seed + 3) : -18 + swing;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={2} rx={52 * (1 - Math.min(0.45, up / 120))} ry={8} fill="rgba(40,50,30,0.22)" />
      <g transform={`translate(0 ${-up}) rotate(${sway} 0 0) scale(${2 - sy} ${sy})`}>
        {/* ears, with follow-through */}
        {[
          { cx: -18, a: -12 - spread + gust },
          { cx: 18, a: 10 + spread + gust * 1.15 },
        ].map((e, i) => (
          <g key={e.cx} transform={`rotate(${e.a} ${e.cx} -178)`}>
            <g transform={`rotate(${(i ? 1 : -1) * 8 * h.land + 6 * Math.sin(f * 0.13 + i)} ${e.cx} -215)`}>
              <ellipse cx={e.cx} cy={-218} rx={14} ry={44} fill={FUR} stroke={FUR_LINE} strokeWidth={3} />
              <ellipse cx={e.cx} cy={-214} rx={7} ry={32} fill="#f5b5c0" />
            </g>
          </g>
        ))}
        <ellipse cx={-22} cy={-6} rx={21} ry={10} fill={FUR} stroke={FUR_LINE} strokeWidth={3} />
        <ellipse cx={22} cy={-6} rx={21} ry={10} fill={FUR} stroke={FUR_LINE} strokeWidth={3} />
        <path
          d="M -38 -18 C -48 -70 -34 -110 0 -112 C 34 -110 48 -70 38 -18 C 26 -4 -26 -4 -38 -18 Z"
          fill={FUR}
          stroke={FUR_LINE}
          strokeWidth={3}
        />
        <ellipse cx={0} cy={-50} rx={22} ry={29} fill="rgba(255,255,255,0.45)" />
        <g transform={`rotate(${armL} -30 -92)`}>
          <ellipse cx={-34} cy={-72} rx={10} ry={23} fill={FUR} stroke={FUR_LINE} strokeWidth={3} />
        </g>
        <g transform={`rotate(${armR} 30 -92)`}>
          <ellipse cx={34} cy={-72} rx={10} ry={23} fill={FUR} stroke={FUR_LINE} strokeWidth={3} />
        </g>
        {/* head turns a little towards where she looks */}
        <g transform={`rotate(${3 * g.x} 0 -110)`}>
          <circle cx={0} cy={-146} r={45} fill={FUR} stroke={FUR_LINE} strokeWidth={3} />
          <ellipse cx={-14} cy={-176} rx={14} ry={5} fill="rgba(255,255,255,0.6)" />
          {mood === "squint" ? (
            <>
              <path d="M -24 -152 L -12 -147 L -24 -142" stroke="#3a2a2a" strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 24 -152 L 12 -147 L 24 -142" stroke="#3a2a2a" strokeWidth={3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            [-16, 16].map((ex) => (
              <g key={ex} transform={`translate(${ex} -150) scale(1 ${mood === "surprised" ? 1.25 : b}) translate(${-ex} 150)`}>
                <circle cx={ex + 2.5 * g.x} cy={-150 + 2.5 * g.y} r={6.5} fill="#3a2a2a" />
                <circle cx={ex + 2 + 2.5 * g.x} cy={-152.5 + 2.5 * g.y} r={2.2} fill="#fff" />
              </g>
            ))
          )}
          <ellipse cx={-27} cy={-131} rx={9} ry={5.5} fill="#f4a3ad" opacity={0.6} />
          <ellipse cx={27} cy={-131} rx={9} ry={5.5} fill="#f4a3ad" opacity={0.6} />
          <g transform={`translate(0 ${-0.8 * Math.abs(Math.sin(f * 0.6)) * (talk > 0.05 ? 0 : 1)})`}>
            <path d="M -6 -138 L 6 -138 L 0 -131 Z" fill="#ec8c9c" stroke="#d4707f" strokeWidth={1.5} strokeLinejoin="round" />
          </g>
          {talk > 0.05 ? (
            <TalkMouth cx={0} cy={-121} open={talk} w={6} />
          ) : mood === "surprised" ? (
            <ellipse cx={0} cy={-119} rx={6.5} ry={8.5} fill="#7a3434" />
          ) : mood === "sad" ? (
            <path d="M -9 -118 Q 0 -126 9 -118" stroke="#6b3a3a" strokeWidth={3} fill="none" strokeLinecap="round" />
          ) : (
            <path d="M -10 -126 Q -5 -119 0 -126 Q 5 -119 10 -126" stroke="#6b3a3a" strokeWidth={3} fill="none" strokeLinecap="round" />
          )}
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- Pipit

type PipitProps = {
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly flying?: boolean;
  readonly tilt?: number;
  readonly mood?: Mood;
  readonly flip?: boolean;
  readonly talk?: number;
  readonly seed?: number;
};

/** World position of Pipit's beak tip (for kite strings). */
export const pipitBeak = (x: number, y: number, s: number, flip = false) => ({
  x: x + s * (flip ? -48 : 48),
  y,
});

/** Pipit the sparrow, round body, facing right, origin at body centre. */
export const Pipit: React.FC<PipitProps> = ({
  x,
  y,
  f,
  s = 1,
  flying = false,
  tilt = 0,
  mood = "happy",
  flip = false,
  talk = 0,
  seed = 3,
}) => {
  const b = blink(f, seed);
  const g = saccade(f, seed);
  // fast downstroke, slower upstroke; the body bobs against the wings
  const ph = f * 0.85 + seed;
  const stroke = Math.sin(ph + 0.55 * Math.sin(ph));
  const flap = flying ? -32 + 52 * stroke : 8 + 3 * Math.sin(f / 9);
  const bob = flying ? -3.5 * Math.cos(ph) : 0;
  const hopIdle = flying ? 0 : -(Math.max(0, Math.sin(f * 0.11 + seed)) ** 12) * 10;
  const tail = flying ? 10 * Math.sin(ph + 1.2) : 14 * Math.max(0, Math.sin(f * 0.21 + seed)) ** 8;
  const headTip = flying ? 0 : 6 * noise(f * 2, seed);
  return (
    <g transform={`translate(${x} ${y + bob + hopIdle}) rotate(${tilt}) scale(${flip ? -s : s} ${s})`}>
      {!flying ? (
        <path d="M -8 26 L -10 42 M 8 26 L 10 42 M -10 42 L -17 44 M 10 42 L 17 44" stroke="#d9862b" strokeWidth={3.5} strokeLinecap="round" />
      ) : null}
      <g transform={`rotate(${-tail} -28 2)`}>
        <path d="M -28 2 L -60 -14 L -58 4 L -62 14 Z" fill="#a8622f" stroke="#7d4520" strokeWidth={3} strokeLinejoin="round" />
      </g>
      <ellipse cx={0} cy={0} rx={37} ry={33} fill="#d98b4a" stroke="#8f5224" strokeWidth={3} />
      <ellipse cx={9} cy={11} rx={24} ry={19} fill="#f8ddb6" />
      <g transform={`rotate(${headTip} 0 0)`}>
        <path d="M -6 -32 Q -2 -44 6 -40 Q 2 -36 4 -31" fill="#b9703a" stroke="#8f5224" strokeWidth={2.5} strokeLinejoin="round" />
        {mood === "squint" ? (
          <path d="M 9 -12 L 19 -9 L 9 -5" stroke="#2a2016" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <g transform={`translate(15 -10) scale(1 ${mood === "surprised" ? 1.3 : b}) translate(-15 10)`}>
            <circle cx={15 + 1.5 * g.x} cy={-10 + 1.5 * g.y} r={6} fill="#2a2016" />
            <circle cx={17 + 1.5 * g.x} cy={-12.5 + 1.5 * g.y} r={2.1} fill="#fff" />
          </g>
        )}
        <ellipse cx={20} cy={4} rx={6.5} ry={4} fill="#f29a8e" opacity={0.6} />
        {talk > 0.05 || mood === "surprised" ? (
          <g>
            <path d={`M 32 -7 L 49 ${-2 - 5 * Math.max(talk, 0.6)} L 32 0 Z`} fill="#f2b632" stroke="#c98a1a" strokeWidth={2} strokeLinejoin="round" />
            <path d={`M 32 1 L 46 ${3 + 5 * Math.max(talk, 0.6)} L 32 7 Z`} fill="#e9a220" stroke="#c98a1a" strokeWidth={2} strokeLinejoin="round" />
          </g>
        ) : (
          <path d="M 32 -7 L 49 0 L 32 7 Z" fill="#f2b632" stroke="#c98a1a" strokeWidth={2} strokeLinejoin="round" />
        )}
      </g>
      <g transform={`rotate(${flap} -2 -6)`}>
        <ellipse cx={-8} cy={2} rx={23} ry={14} fill="#b9703a" stroke="#8f5224" strokeWidth={3} />
        <path d="M -24 4 Q -14 10 -2 8" stroke="#8f5224" strokeWidth={2} fill="none" />
      </g>
    </g>
  );
};

/** Tilt for something flying along a path: lean into the direction of travel. */
export const bank = (
  pos: (f: number) => { x: number; y: number },
  f: number,
  amount = 1.4,
) => {
  const a = pos(f - 2);
  const c = pos(f + 2);
  return Math.max(-28, Math.min(28, (c.y - a.y) * amount * 2 + (c.x - a.x) * 0.4));
};

// ---------------------------------------------------------------- kites

/** Tail of a kite: a wavy string hanging from (0, 0) downwards, with bows or leaves. */
const KiteTail: React.FC<{
  readonly f: number;
  readonly length?: number;
  readonly colors: readonly string[];
  readonly leaves?: boolean;
  readonly gust?: number;
}> = ({ f, length = 150, colors, leaves = false, gust = 1 }) => {
  const n = 14;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n;
    // a wave travels down the tail, growing towards the free end
    return {
      x: (13 * k + 3) * gust * Math.sin(i * 0.75 - f * 0.3) + (16 * k * k + 6 * noise(f, 4) * k) * gust,
      y: k * length * (1 - 0.06 * gust * Math.abs(Math.sin(i * 0.75 - f * 0.3)) * k),
    };
  });
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  return (
    <g>
      <path d={d} stroke="#6b5338" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {[3, 6, 9, 12, 14].map((i, j) => {
        const p = pts[i];
        const c = colors[j % colors.length];
        const r = 30 * Math.sin(f * 0.22 + i);
        return leaves ? (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${r})`}>
            <ellipse cx={-9} cy={0} rx={10} ry={4.5} fill={c} stroke="#2f6e30" strokeWidth={1.5} transform="rotate(-25)" />
            <ellipse cx={9} cy={0} rx={10} ry={4.5} fill={c} stroke="#2f6e30" strokeWidth={1.5} transform="rotate(25)" />
          </g>
        ) : (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${r * 0.6})`}>
            <path d="M -11 -7 L 11 7 L 11 -7 L -11 7 Z" fill={c} stroke="rgba(0,0,0,0.25)" strokeWidth={1.5} strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
};

type PaperKiteProps = {
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly r?: number;
  readonly colors: readonly [string, string];
  /** 0..1: the kite rips and a flap folds away. */
  readonly torn?: number;
  readonly gust?: number;
};

/** A classic diamond paper kite; its string attaches at (x, y). */
export const PaperKite: React.FC<PaperKiteProps> = ({ x, y, f, s = 1, r = 0, colors, torn = 0, gust = 1 }) => {
  const [a, c] = colors;
  // the paper ripples a little in the wind
  const flex = 1 + 0.035 * Math.sin(f * 0.5) * gust;
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s * flex} ${s}) translate(0 -10)`}>
      <g transform="translate(0 78)">
        <KiteTail f={f} colors={[c, a, "#fff3c4"]} gust={gust} length={torn > 0.5 ? 70 : 150} />
      </g>
      <path d="M 0 -62 L -44 -8 L 0 10 Z" fill={a} />
      <path d="M 0 -62 L 44 -8 L 0 10 Z" fill={c} />
      <path d="M -44 -8 L 0 78 L 0 10 Z" fill={c} />
      <g transform={`rotate(${torn * 38 + torn * 10 * Math.sin(f * 0.9)} 0 10) translate(${torn * 10} ${torn * 22})`} opacity={1 - torn * 0.35}>
        <path d="M 44 -8 L 0 78 L 0 10 Z" fill={a} stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round" />
      </g>
      <path d="M 0 -62 L 44 -8 L 0 78 L -44 -8 Z" fill="none" stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round" />
      <path d="M 0 -62 L 0 78 M -44 -8 L 44 -8" stroke="#8b6a43" strokeWidth={3} />
      <path d="M -40 -6 L 0 -58 L 40 -6" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={3} />
      <circle cx={0} cy={-8} r={9} fill="#fff7d6" stroke={OUTLINE} strokeWidth={2} />
      {torn > 0.05 ? (
        <path d="M 4 6 L 12 14 L 9 22 L 18 30 L 14 40 L 24 48" stroke={OUTLINE} strokeWidth={2.5} fill="none" opacity={Math.min(1, torn * 3)} />
      ) : null}
    </g>
  );
};

/** The banana-leaf kite Kuku stitched himself (without tail). */
export const LeafKiteBody: React.FC<{ readonly f: number }> = () => {
  const id = useUid();
  const outline = "M 0 -74 Q 36 -46 54 -10 Q 32 40 0 88 Q -32 40 -54 -10 Q -36 -46 0 -74 Z";
  return (
    <g>
      <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#82cc66" />
        <stop offset="1" stopColor="#3f8f3f" />
      </linearGradient>
      <path d={outline} fill={`url(#${id}-leaf)`} stroke="#2c6a2e" strokeWidth={3.5} strokeLinejoin="round" />
      {[-46, -26, -6, 14, 34, 54].map((y0) => {
        const half = y0 < -10 ? 50 * ((y0 + 74) / 64) : 50 * ((88 - y0) / 98);
        return (
          <path
            key={y0}
            d={`M ${-half * 0.85} ${y0 - 10} Q ${-half * 0.4} ${y0 - 2} 0 ${y0} Q ${half * 0.4} ${y0 - 2} ${half * 0.85} ${y0 - 10}`}
            stroke="#4f9f48"
            strokeWidth={2}
            fill="none"
            opacity={0.9}
          />
        );
      })}
      <path d="M 0 -72 L 0 86" stroke="#2f6e30" strokeWidth={3.5} />
      <path d="M -52 -10 L 52 -10" stroke="#d9b56d" strokeWidth={5} strokeLinecap="round" />
      <path d="M -20 -13 L -20 -7 M 22 -13 L 22 -7" stroke="#a9843f" strokeWidth={2.5} />
      <path d={outline} fill="none" stroke="#fbf3d9" strokeWidth={2.5} strokeDasharray="7 7" strokeLinecap="round" transform="scale(0.86) translate(0 1)" />
      <path d="M -6 -60 Q -30 -40 -44 -14" stroke="rgba(255,255,255,0.35)" strokeWidth={4} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** Leaf kite with its tail of little leaves; the string attaches at (x, y). */
export const LeafKite: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly r?: number;
  readonly gust?: number;
}> = ({ x, y, f, s = 1, r = 0, gust = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s * (1 + 0.025 * Math.sin(f * 0.4))} ${s}) translate(0 -8)`}>
    <g transform="translate(0 86)">
      <KiteTail f={f} colors={["#7cc66a", "#5aa84f"]} leaves gust={gust} length={160} />
    </g>
    <LeafKiteBody f={f} />
  </g>
);

/** Kite string from a hand to a kite, sagging a little. */
export const KiteString: React.FC<{
  readonly from: { x: number; y: number };
  readonly to: { x: number; y: number };
  readonly sag?: number;
  readonly color?: string;
}> = ({ from, to, sag = 40, color = "rgba(70,60,45,0.75)" }) => {
  const mx = (from.x + to.x) / 2 + sag * 0.3;
  const my = (from.y + to.y) / 2 + sag;
  return <path d={`M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`} stroke={color} strokeWidth={2} fill="none" />;
};

/** A kite drifting about its anchor point in gusts (organic, not a steady sine). */
export const kiteDrift = (f: number, seed: number, ax = 16, ay = 12) => ({
  dx: ax * noise(f * 1.6, seed) + 0.25 * ax * Math.sin(f * 0.21 + seed),
  dy: ay * noise(f * 1.3, seed + 7) + 0.2 * ay * Math.sin(f * 0.17 + seed * 2),
  r: 9 * noise(f * 1.8, seed + 3) + 3 * Math.sin(f * 0.25 + seed),
});

// ---------------------------------------------------------------- nature

export const Cloud: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color?: string;
  readonly shade?: string;
  readonly opacity?: number;
}> = ({ x, y, s = 1, color = "#ffffff", shade = "#e3eef2", opacity = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
    <ellipse cx={0} cy={14} rx={92} ry={22} fill={shade} />
    <circle cx={-48} cy={2} r={30} fill={color} />
    <circle cx={-8} cy={-16} r={42} fill={color} />
    <circle cx={38} cy={-2} r={32} fill={color} />
    <ellipse cx={0} cy={10} rx={88} ry={20} fill={color} />
  </g>
);

/** Clouds drifting to the right, wrapping around a strip of the given width. */
export const driftX = (base: number, f: number, speed: number, width = 1900) =>
  ((((base + f * speed + 150) % width) + width) % width) - 150;

/** Breeze that travels across the picture from left to right, in gusts. */
const breeze = (f: number, x: number, seed: number) =>
  Math.sin(f / 16 - x / 130 + seed * 0.4) * (0.65 + 0.35 * noise(f - x / 6, 2));

export const Tuft: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
  readonly wind?: number;
  readonly seed?: number;
}> = ({ x, y, f, s = 1, color = "#5f9e4b", wind = 0, seed = 0 }) => {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-12, -4, 4, 12].map((bx, i) => {
        const h = 26 + ((i * 7 + seed * 3) % 12);
        const sway = 6 * breeze(f - i * 1.5, x + bx, seed) + wind * (16 + 7 * Math.sin(f / 3 + seed + i));
        const tip = bx * 0.6 + sway * (0.8 + i * 0.1);
        return (
          <path
            key={bx}
            d={`M ${bx - 4} 0 Q ${bx + tip * 0.3} ${-h * 0.6} ${bx + tip} ${-h} Q ${bx + tip * 0.3 + 2} ${-h * 0.55} ${bx + 4} 0 Z`}
            fill={color}
          />
        );
      })}
    </g>
  );
};

export const Flower: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
  readonly seed?: number;
  readonly wind?: number;
}> = ({ x, y, f, s = 1, color = "#f5a3b5", seed = 0, wind = 0 }) => {
  const a = 7 * breeze(f, x, seed) + wind * (18 + 7 * Math.sin(f / 4 + seed));
  const nod = 6 * breeze(f - 4, x, seed);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${a})`}>
      <path d="M 0 0 Q -3 -20 0 -40" stroke="#5c9a45" strokeWidth={3.5} fill="none" />
      <ellipse cx={-8} cy={-18} rx={8} ry={4} fill="#6aa84f" transform="rotate(-30 -8 -18)" />
      <g transform={`rotate(${nod} 0 -40)`}>
        {[0, 72, 144, 216, 288].map((d) => (
          <ellipse key={d} cx={0} cy={-49} rx={6} ry={9} fill={color} transform={`rotate(${d} 0 -40)`} />
        ))}
        <circle cx={0} cy={-40} r={5.5} fill="#ffd166" />
      </g>
    </g>
  );
};

export const Butterfly: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
}> = ({ x, y, f, s = 1, color = "#ffb84d" }) => {
  const beat = Math.sin(f * 0.55);
  const k = 0.2 + 0.8 * Math.abs(beat);
  return (
    <g transform={`translate(${x} ${y - 3 * beat}) scale(${s}) rotate(${10 * noise(f * 3, 1)})`}>
      <g transform={`scale(${k} 1)`}>
        <ellipse cx={-10} cy={-6} rx={11} ry={9} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
        <ellipse cx={10} cy={-6} rx={11} ry={9} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
        <ellipse cx={-7} cy={7} rx={7} ry={6} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
        <ellipse cx={7} cy={7} rx={7} ry={6} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
      </g>
      <path d="M 0 -10 L 0 12" stroke="#4a3018" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};

/** A butterfly's wandering flight around a point. */
export const flutter = (f: number, seed: number, rx = 60, ry = 30) => ({
  x: rx * noise(f * 2.2, seed) + 0.3 * rx * Math.sin(f * 0.09 + seed),
  y: ry * noise(f * 2.6, seed + 4) + 6 * Math.sin(f * 0.5 + seed),
});

export const Sun: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly r?: number;
  readonly color?: string;
  readonly glow?: string;
}> = ({ x, y, f, r = 50, color = "#ffe08a", glow = "rgba(255,226,140,0.45)" }) => {
  const id = useUid();
  const pulse = 1 + 0.04 * Math.sin(f / 22);
  return (
    <g transform={`translate(${x} ${y})`}>
      <radialGradient id={`${id}-g`}>
        <stop offset="0.3" stopColor={glow} />
        <stop offset="1" stopColor="rgba(255,240,200,0)" />
      </radialGradient>
      <circle r={r * 3.2 * pulse} fill={`url(#${id}-g)`} />
      <g transform={`rotate(${f * 0.25})`} opacity={0.5}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M ${-6} ${-r - 14} L 0 ${-r - 40 - (i % 2) * 14 - 6 * Math.sin(f / 10 + i)} L 6 ${-r - 14} Z`} fill={color} transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <circle r={r} fill={color} />
      <circle r={r * 0.78} fill="rgba(255,255,255,0.25)" />
    </g>
  );
};

/** A small bird silhouette flapping (distant flock). */
export const FarBird: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
}> = ({ x, y, f, s = 1, color = "#4a4a5a" }) => {
  const w = 8 * Math.sin(f * 0.5 + 0.5 * Math.sin(f * 0.5));
  return (
    <path
      transform={`translate(${x} ${y + 2 * Math.cos(f * 0.5)}) scale(${s})`}
      d={`M -14 ${-w} Q -7 ${-4 - w * 0.4} 0 2 Q 7 ${-4 - w * 0.4} 14 ${-w}`}
      stroke={color}
      strokeWidth={3}
      fill="none"
      strokeLinecap="round"
    />
  );
};

export const BananaTree: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly dark?: boolean;
}> = ({ x, y, f, s = 1, dark = false }) => {
  const trunk = dark ? "#3c4f45" : "#9aa65f";
  const leaf = dark ? "#2f5a48" : "#6bb35a";
  const rib = dark ? "#244537" : "#4a8c3e";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -16 0 Q -12 -120 -4 -230 L 10 -230 Q 14 -120 16 0 Z" fill={trunk} />
      {[-150, -110, -60, -20, 30].map((a, i) => (
        <g key={a} transform={`translate(2 -228) rotate(${a + 90 + 6 * breeze(f - i * 3, x, i)})`}>
          <path d="M 0 0 Q 70 -38 170 -10 Q 90 22 0 0 Z" fill={leaf} />
          <path d="M 0 0 Q 80 -14 168 -10" stroke={rib} strokeWidth={3} fill="none" />
        </g>
      ))}
    </g>
  );
};

/** A round, leafy tree that sways a little. Origin at the foot of the trunk. */
export const RoundTree: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
  readonly shade?: string;
  readonly seed?: number;
  readonly wind?: number;
}> = ({ x, y, f, s = 1, color = "#6fb35c", shade = "#5a9c4b", seed = 0, wind = 0 }) => {
  const sway = 2 * breeze(f, x, seed) + wind * (5 + 2 * Math.sin(f / 5 + seed));
  const rustle = 1 + 0.015 * breeze(f - 3, x, seed + 1);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={2} rx={60} ry={9} fill="rgba(40,50,30,0.18)" />
      <path d="M -10 0 Q -8 -60 -4 -100 L 6 -100 Q 9 -60 11 0 Z" fill="#8a6440" />
      <g transform={`rotate(${sway} 0 0) translate(0 -130) scale(${rustle} ${2 - rustle}) translate(0 130)`}>
        <circle cx={-34} cy={-112} r={40} fill={shade} />
        <circle cx={32} cy={-118} r={42} fill={shade} />
        <circle cx={0} cy={-150} r={50} fill={color} />
        <circle cx={-30} cy={-120} r={34} fill={color} />
        <circle cx={28} cy={-124} r={36} fill={color} />
        <circle cx={-14} cy={-166} r={16} fill="rgba(255,255,255,0.16)" />
        {[[-20, -130], [18, -150], [30, -112], [-40, -104]].map(([cx, cy]) => (
          <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={5} fill="#f07f6c" opacity={seed % 2 ? 0.9 : 0} />
        ))}
      </g>
    </g>
  );
};

/** A low bush. Origin at its base centre. */
export const Bush: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color?: string;
  readonly shade?: string;
}> = ({ x, y, s = 1, color = "#76b862", shade = "#5f9f4f" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={0} rx={62} ry={10} fill="rgba(40,50,30,0.16)" />
    <circle cx={-34} cy={-18} r={26} fill={shade} />
    <circle cx={34} cy={-18} r={26} fill={shade} />
    <circle cx={0} cy={-30} r={34} fill={color} />
    <circle cx={-30} cy={-14} r={22} fill={color} />
    <circle cx={30} cy={-14} r={22} fill={color} />
    <path d="M -56 0 L 56 0" stroke={shade} strokeWidth={4} />
  </g>
);

