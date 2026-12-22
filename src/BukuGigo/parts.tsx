import React from "react";
import { blink, rand, saccade } from "../buku/anim";
import type { Gaze, Mood } from "../buku/kit";
import type { CardProps } from "../buku/popup";
import { type Pt, sampleQuad, tapered } from "../BukuPenguin/geom";

/** What every character accepts besides its own pose: where its card stands. */
export type Standing = Omit<CardProps, "w" | "h" | "children">;

/** An arm, a leg or a tail: a tapered curve from a to b that bends sideways. */
export const Limb: React.FC<{
  readonly a: Pt;
  readonly b: Pt;
  readonly bend: number;
  readonly w0: number;
  readonly w1: number;
  readonly fill: string;
  readonly line: string;
  readonly sw?: number;
}> = ({ a, b, bend, w0, w1, fill, line, sw = 3 }) => {
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const c = {
    x: (a.x + b.x) / 2 - ((b.y - a.y) / len) * bend,
    y: (a.y + b.y) / 2 + ((b.x - a.x) / len) * bend,
  };
  return (
    <path
      d={tapered(sampleQuad(a, c, b, 10), (t) => w0 + (w1 - w0) * t)}
      fill={fill}
      stroke={line}
      strokeWidth={sw}
      strokeLinejoin="round"
    />
  );
};

/** A round white eye with a pupil, a lid in the skin colour, and a brow line for the mood. */
export const Eye: React.FC<{
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  /** -1: the eye on the left of the picture, 1: the one on the right. */
  readonly side: -1 | 1;
  readonly f: number;
  readonly mood: Mood;
  readonly gaze?: Gaze;
  readonly seed: number;
  readonly lid: string;
  readonly line: string;
  readonly iris?: string;
}> = ({ cx, cy, r, side, f, mood, gaze, seed, lid, line, iris = "#33261f" }) => {
  if (mood === "squint") {
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill={lid} stroke={line} strokeWidth={3} />
        <path
          d={`M ${cx - r * 0.62} ${cy + r * 0.24} Q ${cx} ${cy - r * 0.72} ${cx + r * 0.62} ${cy + r * 0.24}`}
          stroke={line}
          strokeWidth={r * 0.2}
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }
  const g = gaze ?? saccade(f, seed);
  const wide = mood === "surprised" ? 1.12 : 1;
  const open = mood === "sleepy" ? 0.45 : mood === "surprised" ? 1 : blink(f, seed);
  const pr = r * (mood === "surprised" ? 0.36 : 0.52);
  const px = cx + g.x * r * 0.3;
  const py = cy + g.y * r * 0.3 + (mood === "sad" ? r * 0.12 : 0);
  // the lid comes down as a cap over the eyeball
  const drop = (mood === "sad" ? 0.17 : 0) + (1 - open) * 1.02;
  const slant = mood === "sad" ? side * 17 : 0;
  const R = r * wide;
  const top = Math.min(1, drop) * 2 * R - R;
  return (
    <g>
      <circle cx={cx} cy={cy} r={R} fill="#fffdf6" stroke={line} strokeWidth={3} />
      <circle cx={px} cy={py} r={pr} fill={iris} />
      <circle cx={px - pr * 0.34} cy={py - pr * 0.4} r={pr * 0.34} fill="#fff" />
      <circle cx={px + pr * 0.36} cy={py + pr * 0.36} r={pr * 0.16} fill="#fff" opacity={0.8} />
      {drop > 0.02 ? (
        <path
          transform={`rotate(${slant} ${cx} ${cy})`}
          d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy} Q ${cx + R * 0.7} ${cy + top + R * 0.12} ${cx} ${cy + top + R * 0.12} Q ${cx - R * 0.7} ${cy + top + R * 0.12} ${cx - R} ${cy} Z`}
          fill={lid}
          stroke={line}
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ) : null}
    </g>
  );
};

/** A small mouth: smile, frown, or open while talking. */
export const Mouth: React.FC<{
  readonly cx: number;
  readonly cy: number;
  readonly w: number;
  readonly mood: Mood;
  readonly talk: number;
  readonly line: string;
}> = ({ cx, cy, w, mood, talk, line }) => {
  const open = talk > 0.08 ? talk : mood === "surprised" ? 0.6 : mood === "squint" ? 0.75 : 0;
  if (open > 0) {
    const h = w * (0.18 + 0.85 * open);
    const round = mood === "surprised" ? 0.62 : 1;
    const hw = w * round;
    return (
      <g>
        <path
          d={
            mood === "surprised"
              ? `M ${cx - hw * 0.8} ${cy + h * 0.4} a ${hw * 0.8} ${h * 0.75} 0 1 0 ${hw * 1.6} 0 a ${hw * 0.8} ${h * 0.75} 0 1 0 ${-hw * 1.6} 0 Z`
              : `M ${cx - hw} ${cy} Q ${cx} ${cy + w * 0.22} ${cx + hw} ${cy} Q ${cx + hw * 0.8} ${cy + h * 1.25} ${cx} ${cy + h * 1.25} Q ${cx - hw * 0.8} ${cy + h * 1.25} ${cx - hw} ${cy} Z`
          }
          fill="#8c3340"
          stroke={line}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {open > 0.3 && mood !== "surprised" ? <ellipse cx={cx} cy={cy + h * 0.95} rx={hw * 0.45} ry={h * 0.2} fill="#f08a94" /> : null}
      </g>
    );
  }
  const curve = mood === "sad" ? -0.55 : 0.75;
  const y = mood === "sad" ? cy + w * 0.4 : cy;
  return (
    <path
      d={`M ${cx - w} ${y} Q ${cx} ${y + w * curve} ${cx + w} ${y}`}
      stroke={line}
      strokeWidth={3.5}
      strokeLinecap="round"
      fill="none"
    />
  );
};

/** The fish bone that is stuck in Gigo's tooth: about 130 px long, its head at the origin end. */
export const FishBone: React.FC<{ readonly s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`} stroke="#7d8790" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round">
    <path d="M 0 0 L -112 0" stroke="#7d8790" strokeWidth={12} />
    <path d="M 0 0 L -112 0" stroke="#f4f3ea" strokeWidth={7} />
    {[-30, -50, -70, -88].map((x, i) => (
      <g key={x}>
        <path d={`M ${x} 0 q -4 ${-15 + i * 2} -14 ${-23 + i * 3} M ${x} 0 q -4 ${15 - i * 2} -14 ${23 - i * 3}`} stroke="#7d8790" strokeWidth={9} fill="none" />
        <path d={`M ${x} 0 q -4 ${-15 + i * 2} -14 ${-23 + i * 3} M ${x} 0 q -4 ${15 - i * 2} -14 ${23 - i * 3}`} stroke="#f4f3ea" strokeWidth={5} fill="none" />
      </g>
    ))}
    <path d="M -108 0 L -136 -21 Q -128 0 -136 21 Z" fill="#f4f3ea" />
    <path d="M -10 -23 Q 30 -24 38 2 Q 26 24 -10 23 Q -20 0 -10 -23 Z" fill="#f4f3ea" />
    <circle cx={12} cy={-6} r={6} fill="#56616b" stroke="none" />
    <path d="M 36 4 L 18 8" fill="none" />
  </g>
);

/** Toothbrush: the hand holds it at the origin, the brush points up. */
export const Toothbrush: React.FC<{ readonly color?: string; readonly foam?: number }> = ({ color = "#3fa7d6", foam = 0 }) => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M 0 34 Q -3 -20 0 -92" stroke="#33566b" strokeWidth={14} fill="none" />
    <path d="M 0 34 Q -3 -20 0 -92" stroke={color} strokeWidth={9} fill="none" />
    <path d="M 0 -84 L 0 -128" stroke="#33566b" strokeWidth={17} />
    <path d="M 0 -84 L 0 -128" stroke={color} strokeWidth={12} />
    <path d="M 7 -82 L 25 -84 L 25 -132 L 7 -130 Z" fill="#fff" stroke="#33566b" strokeWidth={2.5} />
    <path d="M 7 -94 L 25 -96 M 7 -106 L 25 -108 M 7 -118 L 25 -120" stroke="#9cc9dd" strokeWidth={2.5} />
    {foam > 0
      ? Array.from({ length: 6 }, (_, i) => (
          <circle key={i} cx={26 + rand(i) * 12} cy={-86 - i * 9} r={(5 + rand(i + 9) * 6) * foam} fill="#ffffff" stroke="#bfe3f0" strokeWidth={1.5} />
        ))
      : null}
  </g>
);
