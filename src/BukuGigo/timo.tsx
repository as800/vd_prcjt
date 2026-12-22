import React from "react";
import { blink, noise, saccade, wave } from "../buku/anim";
import type { Gaze, Mood } from "../buku/kit";
import { Card, Layer } from "../buku/popup";
import { type Pt, sampleQuad, tapered } from "../BukuPenguin/geom";
import { Limb, Mouth, type Standing } from "./parts";

const FUR = "#b0703f";
const FUR_DARK = "#8f5630";
const FACE = "#fbdcb0";
const LINE = "#57321d";

type TimoProps = Standing & {
  readonly f: number;
  readonly mood?: Mood;
  readonly talk?: number;
  readonly gaze?: Gaze;
  /** Hands and feet, [left, right] in the picture, in card pixels (foot of the card = 0, 0). */
  readonly hands?: readonly [Pt, Pt];
  readonly feet?: readonly [Pt, Pt];
  /** Which way the elbows (default: outwards) and knees bend. */
  readonly elbows?: readonly [number, number];
  /** How far the elbows follow `elbows` (0..1), to bend from one pose into another. */
  readonly elbowMix?: number;
  readonly knees?: readonly [number, number];
  /** Hip height above the feet, head tilt (degrees) and stretch. */
  readonly hip?: number;
  readonly head?: number;
  readonly squash?: number;
  /** Swings the tail harder (excited). */
  readonly wag?: number;
  /** Something in the right hand; drawn at the hand. */
  readonly hold?: React.ReactNode;
  readonly holdAngle?: number;
  readonly seed?: number;
};

/** Timo, a small monkey. About 235 px tall at s = 1. */
export const Timo: React.FC<TimoProps> = ({
  f,
  mood = "happy",
  talk = 0,
  gaze,
  hands,
  feet = [
    { x: -25, y: -5 },
    { x: 25, y: -5 },
  ],
  elbows,
  elbowMix = 1,
  knees = [-6, 6],
  hip = 56,
  head = 0,
  squash = 1,
  wag = 0,
  hold,
  holdAngle = 0,
  seed = 1,
  ...card
}) => {
  const breath = wave(f, 62, seed);
  const by = -hip - breath * 1.2;
  const sw = (4 + 7 * wag) * wave(f, 34 - 16 * wag, seed) + 3 * noise(f, seed);
  const arms = hands ?? [
    { x: -56 + sw * 0.4, y: by - 6 + breath * 2 },
    { x: 56 + sw * 0.4, y: by - 6 - breath * 2 },
  ];
  const shoulder = by - 46;
  const outward = (i: 0 | 1) => (i ? 1 : -1) * Math.max(-20, Math.min(20, (shoulder - arms[i].y) * 0.6));
  const bend = ([0, 1] as const).map((i) => outward(i) + (elbows ? (elbows[i] - outward(i)) * elbowMix : 0));
  const g = gaze ?? saccade(f, seed);
  const lx = g.x * 5;
  const ly = g.y * 4;
  const hy = by - 114;
  const eo = mood === "surprised" ? 1 : blink(f, seed);
  const tail = sampleQuad({ x: 14, y: by - 8 }, { x: 92 + sw, y: by + 40 }, { x: 96 + sw * 2, y: by - 44 }, 10).concat(
    sampleQuad({ x: 96 + sw * 2, y: by - 44 }, { x: 96 + sw * 2.4, y: by - 92 }, { x: 62 + sw * 2.5, y: by - 80 }, 7).slice(1),
  );
  const st = `scale(${(1 / Math.sqrt(squash)).toFixed(4)} ${squash.toFixed(4)})`;
  const Hand: React.FC<{ readonly p: Pt }> = ({ p }) => <circle cx={p.x} cy={p.y} r={12} fill={FACE} stroke={LINE} strokeWidth={3} />;
  return (
    <Card w={740} h={480} foot={86} {...card}>
      <Layer z={-9}>
        <g transform={st}>
          <path d={tapered(tail, (t) => 14 - 5 * t)} fill={FUR_DARK} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />
        </g>
      </Layer>
      <Layer>
        <g transform={st}>
          {[0, 1].map((i) => (
            <g key={i}>
              <Limb a={{ x: i ? 18 : -18, y: by + 4 }} b={feet[i]} bend={knees[i]} w0={27} w1={19} fill={FUR} line={LINE} />
              <ellipse cx={feet[i].x + (i ? 6 : -6)} cy={feet[i].y - 1} rx={17} ry={8.5} fill={FACE} stroke={LINE} strokeWidth={3} />
            </g>
          ))}
          <path
            d={`M -26 ${by - 58} Q -42 ${by - 20} -36 ${by + 4} Q -24 ${by + 21} 0 ${by + 21} Q 24 ${by + 21} 36 ${by + 4} Q 42 ${by - 20} 26 ${by - 58} Z`}
            fill={FUR}
            stroke={LINE}
            strokeWidth={3}
          />
          <ellipse cx={0} cy={by - 14} rx={24} ry={28 + breath} fill={FACE} />
          <Limb a={{ x: -26, y: shoulder }} b={arms[0]} bend={bend[0]} w0={20} w1={16} fill={FUR} line={LINE} />
          <Hand p={arms[0]} />
        </g>
      </Layer>
      <Layer z={13}>
        <g transform={`${st} rotate(${head + 2.5 * noise(f, seed + 5)} 0 ${by - 62})`}>
          {[-1, 1].map((d) => (
            <g key={d} transform={`translate(${d * 56 - lx * 0.5} ${hy})`}>
              <circle r={20} fill={FUR} stroke={LINE} strokeWidth={3} />
              <circle r={11.5} fill="#f0b48c" />
            </g>
          ))}
          <path
            d={`M -54 ${hy + 2} C -56 ${hy - 40} -30 ${hy - 56} 0 ${hy - 56} C 30 ${hy - 56} 56 ${hy - 40} 54 ${hy + 2} C 53 ${hy + 34} 28 ${hy + 48} 0 ${hy + 48} C -28 ${hy + 48} -53 ${hy + 34} -54 ${hy + 2} Z`}
            fill={FUR}
            stroke={LINE}
            strokeWidth={3}
          />
          <path
            d={`M -9 ${hy - 53} Q -22 ${hy - 74} -5 ${hy - 72} Q 0 ${hy - 88} 9 ${hy - 72} Q 24 ${hy - 76} 11 ${hy - 53} Z`}
            fill={FUR}
            stroke={LINE}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <g transform={`translate(${lx} ${ly})`}>
            <path
              d={`M 0 ${hy - 27} C 14 ${hy - 44} 43 ${hy - 36} 40 ${hy - 6} C 47 ${hy + 24} 24 ${hy + 41} 0 ${hy + 41} C -24 ${hy + 41} -47 ${hy + 24} -40 ${hy - 6} C -43 ${hy - 36} -14 ${hy - 44} 0 ${hy - 27} Z`}
              fill={FACE}
            />
            {[-1, 1].map((d) =>
              mood === "squint" ? (
                <path key={d} d={`M ${d * 19 - 9} ${hy - 6} q 9 -13 18 0`} stroke={LINE} strokeWidth={4.5} fill="none" strokeLinecap="round" />
              ) : (
                <g key={d} transform={`translate(${d * 19} ${hy - 9}) scale(1 ${eo})`}>
                  {mood === "surprised" ? <ellipse rx={14} ry={16} fill="#fff" stroke={LINE} strokeWidth={2.5} /> : null}
                  <ellipse cx={g.x * 2} cy={g.y * 2} rx={mood === "surprised" ? 6.5 : 8.6} ry={mood === "surprised" ? 7.5 : 11} fill="#2e1c12" />
                  <circle cx={g.x * 2 - 2.8} cy={g.y * 2 - 4} r={3.2} fill="#fff" />
                </g>
              ),
            )}
            {[-1, 1].map((d) => (
              <path
                key={d}
                d={`M ${d * 11} ${hy - 29 - (mood === "surprised" ? 6 : 0) + (mood === "sad" ? -4 : 0)} q ${d * 9} ${mood === "sad" ? 1 : -6} ${d * 17} ${mood === "sad" ? 8 : 0}`}
                stroke={LINE}
                strokeWidth={3.5}
                strokeLinecap="round"
                fill="none"
              />
            ))}
            <ellipse cx={-31} cy={hy + 12} rx={8} ry={5} fill="#f59a86" opacity={0.6} />
            <ellipse cx={31} cy={hy + 12} rx={8} ry={5} fill="#f59a86" opacity={0.6} />
            <path d={`M -6 ${hy + 7} Q 0 ${hy + 3} 6 ${hy + 7} Q 4 ${hy + 13} 0 ${hy + 13} Q -4 ${hy + 13} -6 ${hy + 7} Z`} fill={LINE} />
            <Mouth cx={0} cy={hy + 20} w={15} mood={mood} talk={talk} line={LINE} />
          </g>
        </g>
      </Layer>
      <Layer z={24}>
        <g transform={st}>
          {hold ? <g transform={`translate(${arms[1].x} ${arms[1].y}) rotate(${holdAngle})`}>{hold}</g> : null}
          <Limb a={{ x: 26, y: shoulder }} b={arms[1]} bend={bend[1]} w0={20} w1={16} fill={FUR} line={LINE} />
          <Hand p={arms[1]} />
        </g>
      </Layer>
    </Card>
  );
};
