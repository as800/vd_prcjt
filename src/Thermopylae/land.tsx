import React from "react";
import { useCurrentFrame } from "remotion";
import { limb, rrect } from "../Prometheus/characters";
import { Glow, Paper, blob, ellipse, rand, star } from "../Prometheus/paper";
import { DRY, PERSIA, Piece, SPARTA } from "./look";

/* Scenery for the pass at Thermopylae. Unless noted, pieces are drawn in world coordinates. */

type P = [number, number];

/** Points along a ragged line from a to b. */
const ragged = (a: P, b: P, n: number, amp: number, seed: number): P[] => {
  const pts: P[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const edge = i === 0 || i === n ? 0 : 1;
    pts.push([
      a[0] + (b[0] - a[0]) * f + (rand(seed + i * 3.3) - 0.5) * amp * edge,
      a[1] + (b[1] - a[1]) * f + (rand(seed + i * 7.1) - 0.5) * amp * 0.3 * edge,
    ]);
  }
  return pts;
};
const poly = (pts: P[]) => `M ${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ")} Z`;

export type Tone = "day" | "dusk" | "night" | "gold";
const ROCK: Record<Tone, { base: string; light: string; dark: string; crack: string }> = {
  day: { base: DRY.stone, light: DRY.stoneLight, dark: DRY.stoneDark, crack: DRY.rock },
  dusk: { base: "#8f6f55", light: "#b08a66", dark: "#5f4838", crack: "#46352a" },
  night: { base: "#3a3b4a", light: "#4c4d5e", dark: "#2a2a37", crack: "#1d1d27" },
  gold: { base: "#b4834f", light: "#dca765", dark: "#7e5634", crack: "#5a3c25" },
};

/**
 * The cliff wall on the left of the pass: a tall torn sheet of rock whose right edge runs
 * from (edgeTop, top) down to (edgeBottom, bottom), with lighter facets and cracks.
 */
export const CliffWall: React.FC<{
  readonly edgeTop: number;
  readonly edgeBottom: number;
  readonly top: number;
  readonly bottom: number;
  readonly seed?: number;
  readonly tone?: Tone;
}> = ({ edgeTop, edgeBottom, top, bottom, seed = 300, tone = "day" }) => {
  const c = ROCK[tone];
  const edge = ragged([edgeTop, top], [edgeBottom, bottom], 16, 120, seed);
  const main = poly([[-500, top - 200], [edgeTop - 120, top - 200], ...edge, [-500, bottom]]);
  const h = bottom - top;
  const at = (f: number, dx: number): P => [edgeTop + (edgeBottom - edgeTop) * f + dx, top + h * f];
  const facets: { pts: P[]; fill: string }[] = [
    { pts: [at(0.05, -40), at(0.18, -10), at(0.34, -160), at(0.22, -260)], fill: c.light },
    { pts: [at(0.4, -30), at(0.55, -20), at(0.7, -200), at(0.5, -300)], fill: c.light },
    { pts: [at(0.12, -380), at(0.3, -330), at(0.48, -520), at(0.28, -600)], fill: c.dark },
    { pts: [at(0.62, -340), at(0.78, -300), at(0.95, -520), at(0.8, -620)], fill: c.dark },
    { pts: [at(0.75, -20), at(0.9, -10), at(1.0, -150), at(0.86, -230)], fill: c.light },
  ];
  return (
    <g>
      <Paper d={main} fill={c.base} kind="torn" seed={seed} jitter={0} />
      {facets.map((f, i) => (
        <Paper key={i} d={poly(f.pts)} fill={f.fill} seed={seed + 1 + i} jitter={0} />
      ))}
      {[0.16, 0.44, 0.69, 0.88].map((f, i) => {
        const [x, y] = at(f, -90 - i * 40);
        return (
          <Paper
            key={i}
            d={`M ${x} ${y} L ${x - 60} ${y + 90} L ${x - 40} ${y + 96} L ${x - 110} ${y + 210} L ${x - 50} ${y + 100} L ${x - 66} ${y + 96} Z`}
            fill={c.crack}
            seed={seed + 10 + i}
            jitter={0}
          />
        );
      })}
    </g>
  );
};

/**
 * The sea to the right of the pass, from the horizon down. Foam lines roll in towards the
 * shore, which runs from (shoreTop, horizon) to (shoreBottom, bottom).
 */
export const Sea: React.FC<{
  readonly t: number;
  readonly horizon: number;
  readonly shoreTop: number;
  readonly shoreBottom: number;
  readonly bottom?: number;
  readonly seed?: number;
  readonly night?: boolean;
  readonly gold?: boolean;
}> = ({ t, horizon, shoreTop, shoreBottom, bottom = 2400, seed = 500, night = false, gold = false }) => {
  const sea = night ? "#1d2c40" : gold ? "#557a7c" : DRY.sea;
  const light = night ? "#2c3f57" : gold ? "#c9a462" : DRY.seaLight;
  const dark = night ? "#142030" : DRY.seaDark;
  const foam = night ? "#6c7c90" : DRY.foam;
  const shoreAt = (y: number) => shoreTop + ((shoreBottom - shoreTop) * (y - horizon)) / (bottom - horizon);
  const step = Math.floor(t * 10) / 10;
  return (
    <g>
      <Paper
        d={`M ${shoreTop} ${horizon} L 1600 ${horizon} L 1600 ${bottom} L ${shoreBottom} ${bottom} Z`}
        fill={sea}
        kind="flat"
        jitter={0}
        seed={seed}
      />
      {[0.08, 0.2, 0.36].map((f, i) => {
        const y = horizon + (bottom - horizon) * f * f * 3;
        return (
          <Paper
            key={i}
            d={`M ${shoreAt(y) + 60} ${y} Q 1100 ${y - 10} 1600 ${y + 6} L 1600 ${y + 26 + i * 18} Q 1100 ${y + 16 + i * 14} ${shoreAt(y) + 90} ${y + 20 + i * 12} Z`}
            fill={i === 1 ? light : dark}
            opacity={0.55}
            seed={seed + 1 + i}
            jitter={0}
          />
        );
      })}
      {/* foam rolling in: each wave moves from far out towards the shore and fades */}
      {Array.from({ length: 7 }, (_, i) => {
        const period = 3.2;
        const phase = ((step / period + i / 7) % 1 + 1) % 1;
        const y = horizon + 20 + (bottom - horizon) * Math.pow(phase, 1.6);
        const x0 = shoreAt(y) + 10;
        const len = 120 + (y - horizon) * 0.55;
        const th = 4 + (y - horizon) * 0.02;
        const wob = (rand(seed + i * 9 + Math.floor(t * 4)) - 0.5) * 6;
        return (
          <Paper
            key={i}
            d={`M ${x0} ${y} Q ${x0 + len * 0.5} ${y - th * 2 + wob} ${x0 + len} ${y + 2} L ${x0 + len} ${y + th} Q ${x0 + len * 0.5} ${y + th * 0.6 + wob} ${x0} ${y + th * 1.4} Z`}
            fill={foam}
            opacity={Math.min(1, phase * 4) * (1 - phase) * 0.9}
            seed={seed + 20 + i}
            jitter={0}
          />
        );
      })}
      {/* foam along the beach */}
      <Paper
        d={`M ${shoreTop} ${horizon} L ${shoreBottom} ${bottom} L ${shoreBottom + 46} ${bottom} L ${shoreTop + 6} ${horizon} Z`}
        fill={foam}
        opacity={0.75}
        seed={seed + 40}
        jitter={0}
      />
    </g>
  );
};

/** The road through the pass: a pale strip narrowing towards the horizon, with stones. */
export const Road: React.FC<{
  readonly horizon: number;
  readonly left: [number, number];
  readonly right: [number, number];
  readonly bottom?: number;
  readonly color?: string;
  readonly stones?: string;
  readonly seed?: number;
}> = ({ horizon, left, right, bottom = 2400, color = DRY.sand, stones = DRY.sandDark, seed = 600 }) => {
  const lx = (y: number) => left[0] + ((left[1] - left[0]) * (y - horizon)) / (bottom - horizon);
  const rx = (y: number) => right[0] + ((right[1] - right[0]) * (y - horizon)) / (bottom - horizon);
  return (
    <g>
      <Paper
        d={`M ${left[0]} ${horizon} L ${right[0]} ${horizon} L ${right[1]} ${bottom} L ${left[1]} ${bottom} Z`}
        fill={color}
        kind="flat"
        jitter={0}
        seed={seed}
      />
      {Array.from({ length: 16 }, (_, i) => {
        const f = rand(seed + i * 3);
        const y = horizon + (bottom - horizon) * f * f;
        const x = lx(y) + (rx(y) - lx(y)) * (0.1 + rand(seed + i * 7) * 0.8);
        const s = 0.2 + f * 1.2;
        return <Paper key={i} d={ellipse(x, y, 22 * s, 8 * s)} fill={stones} seed={seed + i} jitter={0} />;
      })}
    </g>
  );
};

/** Boulders; origin at the middle of their base. */
export const Rocks: React.FC<{ readonly w?: number; readonly color?: string; readonly shade?: string; readonly seed?: number }> = ({
  w = 200,
  color = DRY.stoneDark,
  shade = DRY.rock,
  seed = 640,
}) => (
  <g>
    <Paper
      d={blob([
        [-w / 2, 0],
        [-w * 0.42, -w * 0.3],
        [-w * 0.1, -w * 0.46],
        [w * 0.22, -w * 0.36],
        [w / 2, 0],
      ])}
      fill={color}
      seed={seed}
      jitter={0}
    />
    <Paper
      d={blob([
        [w * 0.1, 0],
        [w * 0.2, -w * 0.22],
        [w * 0.46, -w * 0.18],
        [w * 0.62, 0],
      ])}
      fill={shade}
      seed={seed + 1}
      jitter={0}
    />
  </g>
);

/* ----------------------------------------------------------------- Persian camp */

/** A Persian pavilion with a striped roof; origin at the middle of its base. */
export const Tent: React.FC<{ readonly w?: number; readonly color?: string; readonly stripe?: string; readonly seed?: number }> = ({
  w = 220,
  color = PERSIA.cream,
  stripe = PERSIA.crimson,
  seed = 700,
}) => {
  const h = w * 0.9;
  return (
    <g>
      <Piece d={`M ${-w / 2} 0 L ${-w / 2} ${-h * 0.5} L ${w / 2} ${-h * 0.5} L ${w / 2} 0 Z`} fill={color} seed={seed} jitter={0} />
      <Piece d={`M ${-w * 0.12} 0 L 0 ${-h * 0.4} L ${w * 0.12} 0 Z`} fill="#3b2617" seed={seed + 1} jitter={0} />
      <Piece d={`M ${-w * 0.6} ${-h * 0.46} L 0 ${-h} L ${w * 0.6} ${-h * 0.46} Z`} fill={stripe} seed={seed + 2} jitter={0} />
      <Piece d={`M ${-w * 0.2} ${-h * 0.46} L 0 ${-h} L ${w * 0.2} ${-h * 0.46} Z`} fill={color} seed={seed + 3} jitter={0} />
      <Piece d={rrect(-3, -h - 50, 6, 52, 2)} fill={SPARTA.wood} seed={seed + 4} jitter={0} />
      <Piece d={`M 3 ${-h - 50} L 40 ${-h - 40} L 3 ${-h - 30} Z`} fill={PERSIA.gold} seed={seed + 5} jitter={0.3} />
    </g>
  );
};

/** A tall war banner on a pole, waving; origin at the foot of the pole. */
export const Banner: React.FC<{
  readonly h?: number;
  readonly color?: string;
  readonly trim?: string;
  readonly seed?: number;
  readonly wind?: number;
}> = ({ h = 420, color = PERSIA.crimson, trim = PERSIA.gold, seed = 720, wind = 1 }) => {
  const frame = useCurrentFrame();
  const k = Math.floor(frame / 3);
  const w = 150;
  const fh = 110;
  const pts: string[] = [];
  const bot: string[] = [];
  for (let i = 0; i <= 6; i++) {
    const f = i / 6;
    const y = Math.sin(k * 0.5 + seed + f * 5) * 12 * f * wind;
    pts.push(`${(f * w).toFixed(1)} ${(-h + y).toFixed(1)}`);
    bot.unshift(`${(f * w).toFixed(1)} ${(-h + fh + y - f * 14).toFixed(1)}`);
  }
  return (
    <g>
      <Piece d={rrect(-5, -h - 20, 10, h + 20, 3)} fill={SPARTA.wood} seed={seed} jitter={0} />
      <Piece d={`M ${pts.join(" L ")} L ${bot.join(" L ")} Z`} fill={color} seed={seed + 1} jitter={0} />
      <Piece d={star(w * 0.45, -h + fh * 0.48, 26, 8)} fill={trim} seed={seed + 2} jitter={0.3} />
      <Piece d={ellipse(0, -h - 24, 12, 12)} fill={trim} seed={seed + 3} jitter={0} />
    </g>
  );
};

/** King Xerxes on his throne under a parasol, front view; origin at the foot of the throne. */
export const Xerxes: React.FC<{ readonly seed?: number }> = ({ seed = 760 }) => (
  <g>
    {/* parasol */}
    <Piece d={rrect(132, -620, 10, 620, 4)} fill={SPARTA.wood} seed={seed} jitter={0} />
    <Piece d="M -150 -560 Q 0 -700 290 -560 Q 220 -580 70 -546 Q -60 -540 -150 -560 Z" fill={PERSIA.gold} seed={seed + 1} jitter={0.3} />
    <Piece d="M -150 -560 Q -40 -540 70 -546 L 70 -530 Q -40 -524 -150 -544 Z" fill={PERSIA.crimson} seed={seed + 2} jitter={0.3} />
    {/* throne */}
    <Piece d={rrect(-130, -400, 260, 400, 18)} fill="#7a5524" seed={seed + 3} jitter={0} />
    <Piece d={rrect(-110, -380, 220, 260, 14)} fill={PERSIA.gold} seed={seed + 4} jitter={0} />
    <Piece d={rrect(-150, -150, 300, 40, 10)} fill="#7a5524" seed={seed + 5} jitter={0} />
    {/* robe */}
    <Piece d="M -78 -300 Q -100 -160 -96 -12 L 96 -12 Q 100 -160 78 -300 Q 0 -320 -78 -300 Z" fill={PERSIA.indigo} seed={seed + 6} />
    <Piece d="M -14 -300 L 14 -300 L 22 -12 L -22 -12 Z" fill={PERSIA.gold} seed={seed + 7} jitter={0.3} />
    <Piece d={rrect(-80, -170, 160, 20, 6)} fill={PERSIA.crimson} seed={seed + 8} jitter={0.3} />
    <Piece d={limb([-70, -280], [-60, -176], 30)} fill={PERSIA.indigoDark} seed={seed + 9} />
    <Piece d={limb([70, -280], [92, -200], 30)} fill={PERSIA.indigoDark} seed={seed + 10} />
    <Piece d={rrect(96, -420, 9, 420, 3)} fill={PERSIA.gold} seed={seed + 11} jitter={0} />
    <Piece d={ellipse(100, -200, 15, 14)} fill="#b9764a" seed={seed + 12} jitter={0.3} />
    {/* head, beard, crown */}
    <Piece d={ellipse(0, -352, 36, 42)} fill="#b9764a" seed={seed + 13} jitter={0.3} />
    <Piece d="M -36 -350 Q -40 -276 -20 -262 L 20 -262 Q 40 -276 36 -350 Q 20 -324 0 -326 Q -20 -324 -36 -350 Z" fill="#1d120b" seed={seed + 14} jitter={0.3} />
    <ellipse cx={-13} cy={-360} rx={4} ry={3} fill="#1a0f08" />
    <ellipse cx={13} cy={-360} rx={4} ry={3} fill="#1a0f08" />
    <Piece d="M -34 -386 L -38 -452 L -22 -440 L -10 -458 L 0 -442 L 10 -458 L 22 -440 L 38 -452 L 34 -386 Z" fill={PERSIA.gold} seed={seed + 15} jitter={0.3} />
  </g>
);

/* --------------------------------------------------------------- Greek line */

/**
 * A row of hoplites seen from the front, far away: round shields, helmets, crests and spears,
 * one shield per man. Cheaper than full figures for the ranks behind the front line.
 */
export const ShieldRow: React.FC<{
  readonly n: number;
  readonly x0: number;
  readonly gap: number;
  readonly y: number;
  readonly scale: number;
  readonly seed?: number;
  readonly sway?: number;
}> = ({ n, x0, gap, y, scale, seed = 800, sway = 0 }) => {
  const frame = useCurrentFrame();
  const k = Math.floor(frame / 4);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = x0 + i * gap + (rand(seed + i) - 0.5) * gap * 0.2;
        const yy = y + (rand(seed + i * 3) - 0.5) * 6 * scale + Math.sin(k * 0.7 + i) * sway * scale;
        const s = scale * (0.95 + rand(seed + i * 5) * 0.1);
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${yy.toFixed(1)}) scale(${s.toFixed(3)})`}>
            <Piece
              d={`M -70 -420 L 70 -420 L ${126 + Math.sin(k * 0.9 + i * 1.7) * 14} -14 L ${-126 + Math.sin(k * 0.8 + i) * 14} -14 Z`}
              fill={i % 2 ? SPARTA.redDark : SPARTA.red}
              seed={seed + i * 7 + 8}
              jitter={0}
            />
            <Piece d={rrect(-46, -150, 30, 146, 12)} fill={SPARTA.bronzeDark} seed={seed + i * 7 + 9} jitter={0} />
            <Piece d={rrect(16, -150, 30, 146, 12)} fill={SPARTA.bronze} seed={seed + i * 7 + 10} jitter={0} />
            <Piece d={rrect(-64, -720, 7, 720, 3)} fill={SPARTA.wood} seed={seed + i * 7} jitter={0} />
            <Piece d="M -60 -780 L -50 -724 L -60 -712 L -70 -724 Z" fill={SPARTA.bronzeLight} seed={seed + i * 7 + 1} jitter={0} />
            <Piece d="M -40 -520 Q -44 -596 0 -604 Q 44 -596 40 -520 Z" fill={SPARTA.crest} seed={seed + i * 7 + 2} jitter={0} />
            <Piece d="M -44 -404 Q -48 -512 0 -514 Q 48 -512 44 -404 Z" fill={SPARTA.bronze} seed={seed + i * 7 + 3} jitter={0} />
            <Piece d={ellipse(0, -270, 128, 128)} fill={SPARTA.bronzeDark} seed={seed + i * 7 + 4} jitter={0} />
            <Piece d={ellipse(0, -270, 110, 110)} fill={i % 3 === 1 ? SPARTA.bronzeLight : SPARTA.bronze} seed={seed + i * 7 + 5} jitter={0} />
            <Piece
              d="M -50 -222 L 0 -330 L 50 -222 L 32 -222 L 0 -296 L -32 -222 Z"
              fill={SPARTA.crest}
              seed={seed + i * 7 + 6}
              jitter={0}
            />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------- lights */

/** A small torch or a far-away campfire: a flickering dot of flame with a soft glow. */
export const FireDot: React.FC<{ readonly x: number; readonly y: number; readonly r?: number; readonly seed?: number; readonly glow?: number }> = ({
  x,
  y,
  r = 6,
  seed = 1,
  glow = 1,
}) => {
  const frame = useCurrentFrame();
  const f = 0.8 + 0.4 * rand(seed * 3.1 + Math.floor(frame / 3));
  return (
    <g>
      {glow > 0 ? <Glow x={x} y={y} r={r * 7 * f} color="warm" opacity={0.7 * glow} /> : null}
      <path d={`M ${x - r} ${y} Q ${x} ${y - r * 3.2 * f} ${x + r} ${y} Q ${x} ${y + r * 0.9} ${x - r} ${y} Z`} fill="#f2a43a" />
      <circle cx={x} cy={y - r * 0.2} r={r * 0.45} fill="#ffe7a8" />
    </g>
  );
};

/** A torch held on a short pole; origin at the bottom of the pole. */
export const Torch: React.FC<{ readonly h?: number; readonly seed?: number }> = ({ h = 120, seed = 1 }) => (
  <g>
    <Piece d={rrect(-4, -h, 8, h, 3)} fill={SPARTA.wood} seed={seed} jitter={0} />
    <FireDot x={0} y={-h} r={13} seed={seed} />
  </g>
);

/* -------------------------------------------------------------------- statue */

/**
 * The stone lion on its pedestal, raised where the Spartans made their stand.
 * Seated, facing left; origin at the middle of the pedestal's base.
 */
export const LionStatue: React.FC<{ readonly seed?: number; readonly tone?: Tone }> = ({ seed = 900, tone = "day" }) => {
  const c = ROCK[tone];
  const stone = tone === "night" ? "#55566a" : tone === "gold" ? "#d2a86c" : "#c3ad8c";
  const stoneLight = tone === "night" ? "#6b6c80" : tone === "gold" ? "#f0c983" : "#ddc9a8";
  const stoneDark = tone === "night" ? "#3d3e4e" : tone === "gold" ? "#9a7148" : "#968066";
  return (
    <g>
      {/* pedestal */}
      <Paper d={rrect(-230, -70, 460, 70, 6)} fill={c.dark} seed={seed} jitter={0} />
      <Paper d={rrect(-190, -300, 380, 240, 6)} fill={c.base} seed={seed + 1} jitter={0} />
      <Paper d={rrect(-190, -300, 60, 240, 6)} fill={c.light} seed={seed + 2} jitter={0} />
      <Paper d={rrect(-212, -330, 424, 40, 6)} fill={c.dark} seed={seed + 3} jitter={0} />
      <Paper d={rrect(-110, -230, 220, 90, 6)} fill={c.dark} opacity={0.5} seed={seed + 4} jitter={0} />
      <g transform="translate(10 -330)">
        {/* tail */}
        <Paper d={limb([150, -20], [215, -40], 18)} fill={stoneDark} seed={seed + 5} jitter={0} />
        <Paper d={ellipse(222, -46, 16, 20)} fill={stoneDark} seed={seed + 6} jitter={0} />
        {/* haunch and back */}
        <Paper d="M -70 -150 Q 30 -210 130 -160 Q 190 -110 170 -10 L -40 -10 Z" fill={stoneDark} seed={seed + 7} jitter={0} />
        <Paper d="M 40 -150 Q 120 -170 160 -110 Q 180 -50 150 -10 L 40 -10 Q 20 -80 40 -150 Z" fill={stone} seed={seed + 8} jitter={0} />
        <Paper d={ellipse(126, -8, 70, 14)} fill={stoneDark} seed={seed + 9} jitter={0} />
        {/* front legs */}
        <Paper d={rrect(-104, -170, 40, 166, 16)} fill={stoneDark} seed={seed + 10} jitter={0} />
        <Paper d={rrect(-56, -160, 40, 156, 16)} fill={stone} seed={seed + 11} jitter={0} />
        <Paper d={ellipse(-92, -6, 36, 12)} fill={stoneDark} seed={seed + 12} jitter={0} />
        <Paper d={ellipse(-40, -6, 36, 12)} fill={stone} seed={seed + 13} jitter={0} />
        {/* mane */}
        <Paper d={star(-70, -250, 104, 14)} fill={stoneDark} seed={seed + 14} jitter={0} />
        <Paper d={ellipse(-70, -246, 82, 88)} fill={stone} seed={seed + 15} jitter={0} />
        {/* head */}
        <Paper d={ellipse(-104, -252, 52, 50)} fill={stoneLight} seed={seed + 16} jitter={0} />
        <Paper d={ellipse(-146, -228, 34, 26)} fill={stoneLight} seed={seed + 17} jitter={0} />
        <Paper d={ellipse(-174, -238, 12, 10)} fill={stoneDark} seed={seed + 18} jitter={0} />
        <Paper d="M -170 -212 Q -150 -200 -128 -210 L -130 -204 Q -150 -194 -170 -206 Z" fill={stoneDark} seed={seed + 19} jitter={0} />
        <Paper d="M -128 -272 L -104 -276 L -106 -266 Z" fill={c.crack} seed={seed + 20} jitter={0} />
        <Paper d={ellipse(-74, -296, 18, 14)} fill={stoneDark} seed={seed + 21} jitter={0} />
      </g>
    </g>
  );
};
