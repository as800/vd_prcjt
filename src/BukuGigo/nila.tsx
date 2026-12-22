import React from "react";
import { noise, saccade, wave } from "../buku/anim";
import type { Gaze, Mood } from "../buku/kit";
import { Card, Layer } from "../buku/popup";
import type { Pt } from "../BukuPenguin/geom";
import { Eye, Limb, Mouth, type Standing } from "./parts";

const SKIN = "#a996c9";
const SKIN_DARK = "#8d79b0";
const SNOUT = "#c9b8e0";
const PINK = "#f2b3c4";
const LINE = "#4d3d6b";

type NilaProps = Standing & {
  readonly f: number;
  readonly mood?: Mood;
  readonly talk?: number;
  readonly gaze?: Gaze;
  /** How deep she stands in the water, px. */
  readonly sink?: number;
  /** Hands [left, right] in card pixels when she stands up and uses her front legs as arms. */
  readonly hands?: readonly [Pt, Pt];
  /** 0..1 how far the arms have come up out of the water. */
  readonly raise?: number;
  readonly head?: number;
  readonly squash?: number;
  /** 0..1 ears wiggling. */
  readonly wiggle?: number;
  /** Something in the right hand. */
  readonly hold?: React.ReactNode;
  readonly holdAngle?: number;
  readonly seed?: number;
};

const Daisy: React.FC = () => (
  <g>
    {[0, 72, 144, 216, 288].map((d) => (
      <ellipse key={d} cx={0} cy={-13} rx={9} ry={12} fill="#ff8fa3" stroke="#a83a55" strokeWidth={2} transform={`rotate(${d})`} />
    ))}
    <circle r={7.5} fill="#ffd45e" stroke="#a8741d" strokeWidth={2} />
  </g>
);

/** Nila, a round hippo seen from the front. About 285 px tall at s = 1. */
export const Nila: React.FC<NilaProps> = ({
  f,
  mood = "happy",
  talk = 0,
  gaze,
  sink = 0,
  hands,
  raise = 1,
  head = 0,
  squash = 1,
  wiggle = 0.25,
  hold,
  holdAngle = 0,
  seed = 4,
  ...card
}) => {
  const breath = wave(f, 78, seed);
  const g = gaze ?? saccade(f, seed);
  const lx = g.x * 5;
  const ear = 9 * wiggle * Math.sin(f * 0.55) + 4 * noise(f, seed);
  const st = `scale(${((1 / Math.sqrt(squash)) * (1 + 0.012 * breath)).toFixed(4)} ${squash.toFixed(4)})`;
  const tilt = `rotate(${head + 1.6 * noise(f, seed + 2)} 0 -110)`;
  return (
    <Card w={560} h={460} foot={sink ? 0 : 230} {...card}>
      <Layer sink={sink}>
        <g transform={st}>
          {[-1, 1].map((d) => (
            <g key={d}>
              <path d={`M ${d * 30} -58 L ${d * 34} -4 Q ${d * 62} 6 ${d * 98} -4 L ${d * 108} -70 Z`} fill={SKIN_DARK} stroke={LINE} strokeWidth={3.5} strokeLinejoin="round" />
              {[46, 64, 82].map((x) => (
                <path key={x} d={`M ${d * x - 7} -3 q 7 -12 14 0 Z`} fill="#fff3e2" stroke={LINE} strokeWidth={2} />
              ))}
            </g>
          ))}
          <path
            d="M -128 -96 C -140 -190 -78 -236 0 -236 C 78 -236 140 -190 128 -96 C 122 -36 62 -26 0 -26 C -62 -26 -122 -36 -128 -96 Z"
            fill={SKIN}
            stroke={LINE}
            strokeWidth={3.5}
          />
          <path d="M -70 -82 C -72 -40 -40 -32 0 -32 C 40 -32 72 -40 70 -82 Z" fill={PINK} opacity={0.75} />
          <path d="M -112 -130 q 6 -34 28 -54 M 112 -130 q -6 -34 -28 -54" stroke="#c3b3de" strokeWidth={7} strokeLinecap="round" fill="none" />
        </g>
      </Layer>
      <Layer z={20} sink={sink}>
        <g transform={`${st} ${tilt}`}>
          {[-1, 1].map((d) => (
            <g key={d} transform={`translate(${d * 56} -252) rotate(${d * 24 + ear * d})`}>
              <ellipse rx={15} ry={20} cy={-9} fill={SKIN} stroke={LINE} strokeWidth={3.5} />
              <ellipse rx={7.5} ry={11} cy={-8} fill={PINK} />
            </g>
          ))}
          <path
            d="M -76 -178 C -82 -232 -48 -262 0 -262 C 48 -262 82 -232 76 -178 C 74 -140 40 -122 0 -122 C -40 -122 -74 -140 -76 -178 Z"
            fill={SKIN}
            stroke={LINE}
            strokeWidth={3.5}
          />
          <g transform={`translate(${lx * 0.6} 0)`}>
            <Eye cx={-34} cy={-214} r={21} side={-1} f={f} mood={mood} gaze={g} seed={seed} lid={SKIN_DARK} line={LINE} />
            <Eye cx={34} cy={-214} r={21} side={1} f={f} mood={mood} gaze={g} seed={seed} lid={SKIN_DARK} line={LINE} />
          </g>
          {mood === "sad"
            ? [-1, 1].map((d) => (
                <path key={d} d={`M ${d * 17} -249 Q ${d * 34} -248 ${d * 56} -231`} stroke={LINE} strokeWidth={5} strokeLinecap="round" fill="none" />
              ))
            : null}
          <g transform={`translate(60 -262) rotate(${12 + ear * 0.5})`}>
            <Daisy />
          </g>
        </g>
      </Layer>
      <Layer z={38} sink={sink}>
        <g transform={`${st} ${tilt} translate(${lx} ${g.y * 3 + 1.5 * breath})`}>
          <path
            d="M -98 -128 C -102 -172 -62 -190 0 -190 C 62 -190 102 -172 98 -128 C 96 -84 54 -70 0 -70 C -54 -70 -96 -84 -98 -128 Z"
            fill={SNOUT}
            stroke={LINE}
            strokeWidth={3.5}
          />
          {[-1, 1].map((d) => (
            <g key={d}>
              <ellipse cx={d * 32} cy={-163} rx={10} ry={7} fill="#7b659f" transform={`rotate(${d * 22} ${d * 32} -163)`} />
              <ellipse cx={d * 74} cy={-126} rx={14} ry={9} fill={PINK} opacity={0.9} />
            </g>
          ))}
          <Mouth cx={0} cy={-116} w={42} mood={mood} talk={talk} line={LINE} />
          {mood !== "surprised" && mood !== "sad" && talk < 0.08 ? (
            <path d="M -30 -108 l 5 14 l 9 -8 Z M 30 -108 l -5 14 l -9 -8 Z" fill="#fffdf2" stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
          ) : null}
        </g>
      </Layer>
      {hands && raise > 0 ? (
        <Layer z={50} sink={sink}>
          <g transform={`${st} translate(0 ${130 * (1 - raise)})`}>
            {hold ? <g transform={`translate(${hands[1].x} ${hands[1].y}) rotate(${holdAngle})`}>{hold}</g> : null}
            {[0, 1].map((i) => (
              <g key={i}>
                <Limb a={{ x: i ? 104 : -104, y: -104 }} b={hands[i]} bend={i ? -20 : 20} w0={44} w1={36} fill={SKIN} line={LINE} sw={3.5} />
                <circle cx={hands[i].x} cy={hands[i].y} r={21} fill={SKIN} stroke={LINE} strokeWidth={3.5} />
                <path d={`M ${hands[i].x - 9} ${hands[i].y - 12} v 8 M ${hands[i].x + 1} ${hands[i].y - 14} v 8 M ${hands[i].x + 11} ${hands[i].y - 11} v 8`} stroke={LINE} strokeWidth={2.5} strokeLinecap="round" />
              </g>
            ))}
          </g>
        </Layer>
      ) : null}
    </Card>
  );
};
