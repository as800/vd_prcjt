import React from "react";
import { useCurrentFrame } from "remotion";
import { limb, rrect } from "../Prometheus/characters";
import { Flame } from "../Prometheus/fire";
import { Glow, Paper, ellipse, rand, star, useTint } from "../Prometheus/paper";
import { DEMETER, HADES, PERSEPHONE, SPRING } from "./look";

/* Characters of "Persephone dan Musim". Each is drawn with the origin at its feet. */

type P = [number, number];
/** Screen-left elbow and hand, then screen-right elbow and hand. */
export type Arms = [P, P, P, P];

export const ARM_POSES = {
  down: [
    [-70, -312],
    [-76, -228],
    [70, -312],
    [76, -228],
  ],
  // the right hand reaches down to the flowers
  pick: [
    [-70, -312],
    [-76, -228],
    [92, -318],
    [128, -246],
  ],
  // a bouquet held at the chest
  bouquet: [
    [-74, -318],
    [-16, -336],
    [70, -312],
    [76, -228],
  ],
  // the torch held high in the right hand
  torch: [
    [-70, -312],
    [-76, -228],
    [98, -396],
    [108, -470],
  ],
  // calling out, a hand beside the mouth; the torch stays high
  call: [
    [-84, -372],
    [-40, -440],
    [98, -396],
    [108, -470],
  ],
  plead: [
    [-62, -318],
    [-10, -352],
    [62, -318],
    [10, -352],
  ],
  startled: [
    [-98, -392],
    [-88, -478],
    [98, -392],
    [88, -478],
  ],
  open: [
    [-118, -360],
    [-190, -398],
    [118, -360],
    [190, -398],
  ],
  // arms wrapped around someone standing in front
  hug: [
    [-96, -326],
    [-20, -300],
    [96, -326],
    [20, -312],
  ],
  // reaching back, to the left
  reachBack: [
    [-118, -392],
    [-200, -420],
    [70, -312],
    [76, -228],
  ],
  // the right hand out, to take something
  take: [
    [-70, -312],
    [-76, -228],
    [100, -352],
    [168, -366],
  ],
  // the right hand at the mouth
  eat: [
    [-70, -312],
    [-76, -228],
    [70, -350],
    [16, -432],
  ],
  // looking at the hands held in front
  palms: [
    [-66, -318],
    [-30, -330],
    [66, -318],
    [30, -330],
  ],
  // arms spread wide with joy
  joy: [
    [-112, -404],
    [-170, -490],
    [112, -404],
    [170, -490],
  ],
} satisfies Record<string, Arms>;
export type ArmPose = keyof typeof ARM_POSES;

/** Blend two arm poses (k from 0 to 1). */
export const mixArms = (a: ArmPose | Arms, b: ArmPose | Arms, k: number): Arms => {
  const pa = typeof a === "string" ? ARM_POSES[a] : a;
  const pb = typeof b === "string" ? ARM_POSES[b] : b;
  return pa.map((p, i) => [p[0] + (pb[i][0] - p[0]) * k, p[1] + (pb[i][1] - p[1]) * k]) as Arms;
};

export type Face = "smile" | "laugh" | "calm" | "sad" | "shock" | "worry";

/** A five-petal flower as one path (petals only). */
export const petalsPath = (cx: number, cy: number, r: number, turn = 0, n = 5) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    d += ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.46, r * 0.46) + " ";
  }
  return d;
};

const INK = "#3a1d14";

/** Eyes, brows and mouth of a front-facing paper face centred on (0, hy). */
const FaceMarks: React.FC<{
  readonly hy: number;
  readonly face: Face;
  readonly look: number;
  readonly lookUp: number;
  readonly blink: boolean;
  readonly glint?: number;
  readonly lash?: boolean;
}> = ({ hy, face, look, lookUp, blink, glint = 0, lash = true }) => {
  const lx = look * 7;
  const ly = -lookUp * 5;
  const ey = hy + ly;
  const happyEyes = face === "laugh";
  const wide = face === "shock";
  const sadBrow = face === "sad" || face === "worry";
  const eye = (x: number) => {
    if (blink) {
      return <path d={`M ${x - 7} ${ey} q 7 4 14 0`} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />;
    }
    if (happyEyes) {
      return <path d={`M ${x - 8} ${ey + 2} q 8 -10 16 0`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />;
    }
    return (
      <g>
        {wide ? <ellipse cx={x} cy={ey} rx={8.5} ry={10} fill="#fbf6ee" /> : null}
        <ellipse cx={x + (wide ? lx * 0.3 : 0)} cy={ey + (wide ? 1 : 0)} rx={wide ? 4 : 4.6} ry={wide ? 4.5 : 5.6} fill={INK} />
        <circle cx={x + 1.6} cy={ey - 2} r={1.5} fill="#fff" opacity={0.85} />
        {glint > 0 ? (
          <>
            <circle cx={x} cy={ey} r={13} fill="#ff2a3c" opacity={0.25 * glint} />
            <ellipse cx={x} cy={ey + 0.5} rx={2.6} ry={3.4} fill="#ff4d5c" opacity={glint} />
          </>
        ) : null}
        {lash ? <path d={`M ${x - 7} ${ey - 5} q 7 -5 14 -1`} stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" /> : null}
      </g>
    );
  };
  const brow = (side: -1 | 1) => {
    const x = side * 15 + lx;
    const y = hy - 15 + ly * 0.5 - (wide ? 6 : 0);
    // sad brows rise towards the middle
    const inner = sadBrow ? -5 : 0;
    return (
      <path
        d={`M ${x - side * 9} ${y + inner} Q ${x} ${y - 4 + inner * 0.5} ${x + side * 9} ${y + 1}`}
        stroke={INK}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
        opacity={0.8}
      />
    );
  };
  const mx = lx * 0.6;
  const my = hy + 22;
  const mouth =
    face === "laugh" ? (
      <path d={`M ${mx - 11} ${my - 3} Q ${mx} ${my + 14} ${mx + 11} ${my - 3} Z`} fill="#7a2b22" />
    ) : face === "shock" ? (
      <ellipse cx={mx} cy={my + 2} rx={5.5} ry={7.5} fill="#7a2b22" />
    ) : face === "sad" ? (
      <path d={`M ${mx - 8} ${my + 3} q 8 -6 16 0`} stroke="#7a2b22" strokeWidth={3.2} fill="none" strokeLinecap="round" />
    ) : face === "worry" ? (
      <path d={`M ${mx - 7} ${my + 1} q 7 -2 14 0`} stroke="#7a2b22" strokeWidth={3.2} fill="none" strokeLinecap="round" />
    ) : face === "calm" ? (
      <path d={`M ${mx - 6} ${my} q 6 3 12 0`} stroke="#7a2b22" strokeWidth={3.2} fill="none" strokeLinecap="round" />
    ) : (
      <path d={`M ${mx - 10} ${my - 2} q 10 9 20 0`} stroke="#7a2b22" strokeWidth={3.4} fill="none" strokeLinecap="round" />
    );
  return (
    <g>
      {eye(-15 + lx)}
      {eye(15 + lx)}
      {brow(-1)}
      {brow(1)}
      {mouth}
      <circle cx={-25 + lx * 0.5} cy={hy + 12} r={7} fill="#e8766a" opacity={face === "sad" ? 0.2 : 0.38} />
      <circle cx={25 + lx * 0.5} cy={hy + 12} r={7} fill="#e8766a" opacity={face === "sad" ? 0.2 : 0.38} />
    </g>
  );
};

/** A small bunch of meadow flowers held at the hand. */
const Bouquet: React.FC<{ readonly x: number; readonly y: number; readonly seed: number }> = ({ x, y, seed }) => (
  <g transform={`translate(${x} ${y})`}>
    <Paper d={limb([0, 22], [-14, -40], 5)} fill={SPRING.leaf} seed={seed} jitter={0} />
    <Paper d={limb([0, 22], [10, -46], 5)} fill={SPRING.leaf} seed={seed + 1} jitter={0} />
    <Paper d={limb([0, 22], [26, -30], 5)} fill={SPRING.leaf} seed={seed + 2} jitter={0} />
    <Paper d={petalsPath(-14, -44, 20, 0.3)} fill={SPRING.pink} seed={seed + 3} jitter={0.4} />
    <Paper d={petalsPath(10, -52, 18, 0.9)} fill={SPRING.white} seed={seed + 4} jitter={0.4} />
    <Paper d={petalsPath(28, -34, 16, 0.1)} fill={SPRING.yellow} seed={seed + 5} jitter={0.4} />
    <circle cx={-14} cy={-44} r={5} fill={SPRING.center} />
    <circle cx={10} cy={-52} r={5} fill={SPRING.center} />
    <circle cx={28} cy={-34} r={4} fill={SPRING.center} />
  </g>
);

/**
 * Demeter or Persephone, facing us. `sit` (0..1) lowers her to her knees, `lean` tilts the
 * upper body (degrees), `step` is the walk cycle. `part` draws only the body or only the arms,
 * so an embrace can put one woman's arms around the other.
 */
export const Goddess: React.FC<{
  readonly who: "demeter" | "persephone";
  readonly arms?: ArmPose | Arms;
  readonly face?: Face;
  readonly look?: number;
  readonly lookUp?: number;
  readonly blink?: boolean;
  readonly step?: number;
  readonly walking?: boolean;
  readonly sit?: number;
  readonly lean?: number;
  readonly wind?: number;
  readonly part?: "all" | "body" | "arms";
  readonly torch?: number;
  readonly bouquet?: boolean;
  readonly glint?: number;
  readonly crown?: boolean;
  readonly seed?: number;
}> = ({
  who,
  arms = "down",
  face = "smile",
  look = 0,
  lookUp = 0,
  blink = false,
  step = 0,
  walking = false,
  sit = 0,
  lean = 0,
  wind = 0,
  part = "all",
  torch = 0,
  bouquet = false,
  glint = 0,
  crown = true,
  seed = 500,
}) => {
  const tint = useTint();
  const isD = who === "demeter";
  const sc = isD ? 1 : 0.9;
  const skin = isD ? DEMETER.skin : PERSEPHONE.skin;
  const skinShade = isD ? DEMETER.skinShade : PERSEPHONE.skinShade;
  const hair = isD ? DEMETER.hair : PERSEPHONE.hair;
  const hairDark = isD ? DEMETER.hairDark : PERSEPHONE.hairDark;
  const dress = isD ? DEMETER.dress : PERSEPHONE.dress;
  const dressShade = isD ? DEMETER.dressDark : PERSEPHONE.dressShade;
  const bodice = isD ? DEMETER.dressLight : PERSEPHONE.dress;
  const belt = isD ? DEMETER.gold : PERSEPHONE.sash;
  const s = seed;
  const ph = step * Math.PI * 2;
  const bob = walking ? -Math.abs(Math.sin(ph)) * 7 : 0;
  const sway = (walking ? Math.sin(ph) * 9 : 0) + wind * 8;
  const W = -300 + sit * 130;
  const hemW = 112 + sit * 50;
  const [le, lh, re, rh] = typeof arms === "string" ? ARM_POSES[arms] : arms;
  const upper = `translate(0 ${sit * 130}) rotate(${lean} 0 -300)`;
  const hy = -462;
  const showFace = !tint;

  const body = (
    <>
      {/* hair behind */}
      <g transform={upper}>
        {isD ? (
          <Paper
            d={`M -48 -472 Q -66 -404 ${-60 + wind * 8} -350 Q -30 -336 0 -344 Q 30 -336 ${60 + wind * 8} -350 Q 66 -404 48 -472 Z`}
            fill={hairDark}
            seed={s + 1}
          />
        ) : (
          <Paper
            d={`M -46 -472 Q -70 -400 ${-64 + wind * 14} -318 Q ${-34 + wind * 10} -300 ${wind * 10} -308 Q ${34 + wind * 10} -300 ${64 + wind * 14} -318 Q 70 -400 46 -472 Z`}
            fill={hairDark}
            seed={s + 1}
          />
        )}
        {isD && crown
          ? [-62, -40, -20, 0, 20, 40, 62].map((a, i) => (
              <g key={i} transform={`translate(0 ${hy}) rotate(${a}) translate(0 -54)`}>
                <Paper d={ellipse(0, -10, 9, 22)} fill={i % 2 ? DEMETER.goldDark : DEMETER.gold} seed={s + 40 + i} jitter={0.3} />
              </g>
            ))
          : null}
      </g>
      {/* skirt */}
      <Paper
        d={`M -46 ${W} L 46 ${W} Q 74 ${W * 0.48} ${hemW + sway} -6 Q ${sway * 0.5} 8 ${-hemW + sway} -6 Q -74 ${W * 0.48} -46 ${W} Z`}
        fill={dress}
        seed={s + 2}
      />
      <Paper
        d={`M 14 ${W} L 46 ${W} Q 74 ${W * 0.48} ${hemW + sway} -6 L ${hemW + sway - 46} -2 Q 46 ${W * 0.5} 14 ${W} Z`}
        fill={dressShade}
        seed={s + 3}
      />
      <Paper
        d={`M ${-hemW + sway} -6 Q ${sway * 0.5} 8 ${hemW + sway} -6 L ${hemW + sway - 4} -26 Q ${sway * 0.5} -12 ${-hemW + sway + 4} -26 Z`}
        fill={isD ? DEMETER.gold : PERSEPHONE.sash}
        seed={s + 4}
      />
      {sit < 0.5 ? (
        <>
          <Paper d={ellipse(-30 + (walking ? Math.sin(ph) * 14 : 0), 2 - Math.max(0, Math.sin(ph)) * (walking ? 6 : 0), 22, 9)} fill={skinShade} seed={s + 5} />
          <Paper d={ellipse(30 - (walking ? Math.sin(ph) * 14 : 0), 2 - Math.max(0, -Math.sin(ph)) * (walking ? 6 : 0), 22, 9)} fill={skinShade} seed={s + 6} />
        </>
      ) : null}
      <g transform={upper}>
        {/* bodice and belt */}
        <Paper d={`M -56 -398 Q 0 -410 56 -398 L 47 -298 L -47 -298 Z`} fill={bodice} seed={s + 7} />
        {isD ? (
          <Paper d="M 56 -400 L 24 -400 L -50 -306 L -30 -296 L 58 -366 Z" fill={DEMETER.gold} seed={s + 8} />
        ) : (
          <Paper d="M -30 -402 Q 0 -380 30 -402 L 24 -390 Q 0 -372 -24 -390 Z" fill={PERSEPHONE.dressShade} seed={s + 8} />
        )}
        <Paper d={rrect(-50, -314, 100, 18, 6)} fill={belt} seed={s + 9} />
        {/* neck and head */}
        <Paper d={limb([0, -392], [0, -432], 26)} fill={skinShade} seed={s + 10} />
        <Paper d={ellipse(0, hy, 40, 45)} fill={skin} seed={s + 11} />
        {/* hair in front */}
        {isD ? (
          <Paper
            d={`M -44 ${hy + 8} Q -48 ${hy - 52} 0 ${hy - 50} Q 48 ${hy - 52} 44 ${hy + 8} Q 38 ${hy - 22} 4 ${hy - 30} Q -36 ${hy - 22} -44 ${hy + 8} Z`}
            fill={hair}
            seed={s + 12}
          />
        ) : (
          <Paper
            d={`M -44 ${hy + 14} Q -48 ${hy - 54} 2 ${hy - 50} Q 48 ${hy - 50} 44 ${hy + 10} Q 34 ${hy - 26} 12 ${hy - 24} Q -10 ${hy - 30} -26 ${hy - 14} Q -36 ${hy - 4} -44 ${hy + 14} Z`}
            fill={hair}
            seed={s + 12}
          />
        )}
        {isD && crown ? (
          <Paper d={`M -42 ${hy - 26} Q 0 ${hy - 46} 42 ${hy - 26} L 42 ${hy - 16} Q 0 ${hy - 36} -42 ${hy - 16} Z`} fill={DEMETER.gold} seed={s + 13} />
        ) : null}
        {!isD && crown
          ? [-38, -19, 0, 19, 38].map((x, i) => {
              const y = hy - 38 + (x / 40) ** 2 * 16;
              const r = i === 2 ? 15 : 12;
              return (
                <g key={i}>
                  <Paper
                    d={petalsPath(x, y, r, i * 0.7)}
                    fill={[SPRING.pink, SPRING.white, SPRING.pink, SPRING.yellow, SPRING.white][i]}
                    seed={s + 20 + i}
                    jitter={0.3}
                  />
                  <circle cx={x} cy={y} r={r * 0.28} fill={SPRING.center} />
                </g>
              );
            })
          : null}
        {showFace ? <FaceMarks hy={hy} face={face} look={look} lookUp={lookUp} blink={blink} glint={glint} /> : null}
      </g>
    </>
  );

  const armsEl = (
    <g transform={upper}>
      {(
        [
          [[-52, -390] as P, le, lh, 0],
          [[52, -390] as P, re, rh, 1],
        ] as const
      ).map(([sh, e, h, i]) => (
        <g key={i}>
          <Paper d={limb(sh, e, 22)} fill={skin} seed={s + 30 + i * 4} />
          <Paper d={limb(e, h, 19)} fill={skin} seed={s + 31 + i * 4} />
          <Paper d={ellipse(h[0], h[1], 11, 12)} fill={skin} seed={s + 32 + i * 4} />
          <Paper d={ellipse(sh[0] + (i ? -4 : 4), sh[1] + 4, 22, 17)} fill={isD ? DEMETER.dressLight : PERSEPHONE.dressShade} seed={s + 33 + i * 4} />
        </g>
      ))}
      {torch > 0 ? (
        <g transform={`translate(${rh[0]} ${rh[1]})`}>
          <Paper d={rrect(-6, -60, 12, 120, 4)} fill="#6e4a2c" seed={s + 50} />
          <Paper d={rrect(-10, -66, 20, 16, 4)} fill="#4a3020" seed={s + 51} />
          <g transform="translate(0 -62)">
            <Flame size={86} intensity={torch} seed={s + 52} />
          </g>
          <Paper d={ellipse(0, 0, 11, 12)} fill={skin} seed={s + 53} />
        </g>
      ) : null}
      {bouquet ? <Bouquet x={lh[0]} y={lh[1]} seed={s + 60} /> : null}
    </g>
  );

  return (
    <g transform={`translate(0 ${bob}) scale(${sc})`}>
      {part !== "arms" ? body : null}
      {part !== "body" ? armsEl : null}
    </g>
  );
};

/* ================================================================== Hades */

export type HadesArms = "rest" | "reins" | "offer" | "reach";
const HADES_ARMS: Record<HadesArms, Arms> = {
  rest: [
    [-86, -350],
    [-78, -270],
    [86, -350],
    [78, -270],
  ],
  reins: [
    [-92, -360],
    [-48, -330],
    [92, -360],
    [52, -326],
  ],
  offer: [
    [-86, -350],
    [-78, -270],
    [118, -386],
    [186, -398],
  ],
  reach: [
    [-86, -350],
    [-78, -270],
    [130, -440],
    [214, -452],
  ],
};

/** Hades, lord of the underworld: pale, dark-robed, a purple-lined cloak and an iron crown. */
export const Hades: React.FC<{
  readonly arms?: HadesArms | Arms;
  readonly look?: number;
  readonly soft?: number;
  readonly wind?: number;
  readonly blink?: boolean;
  readonly seed?: number;
}> = ({ arms = "rest", look = 0, soft = 0, wind = 0, blink = false, seed = 700 }) => {
  const tint = useTint();
  const s = seed;
  const [le, lh, re, rh] = typeof arms === "string" ? HADES_ARMS[arms] : arms;
  const hy = -506;
  const lx = look * 7;
  const w = wind * 20;
  return (
    <g>
      {/* cloak behind */}
      <Paper d={`M -76 -446 L 76 -446 L ${158 + w} -4 L ${-158 + w * 0.6} -4 Z`} fill={HADES.lining} seed={s + 1} />
      <Paper d={`M -70 -448 L 70 -448 L ${140 + w} -14 L ${-140 + w * 0.6} -14 Z`} fill={HADES.cloak} seed={s + 2} />
      {/* hair behind */}
      <Paper d={`M -50 ${hy - 6} Q -58 -440 -44 -424 L 44 -424 Q 58 -440 50 ${hy - 6} Z`} fill={HADES.hair} seed={s + 3} />
      {/* robe */}
      <Paper d="M -66 -438 L 66 -438 L 106 -4 L -106 -4 Z" fill={HADES.robe} seed={s + 4} />
      <Paper d="M -16 -430 L 16 -430 L 28 -6 L -28 -6 Z" fill={HADES.robeLight} seed={s + 5} />
      <Paper d={rrect(-70, -318, 140, 18, 5)} fill="#7d6a3e" seed={s + 6} />
      <Paper d={star(0, -309, 14, 4)} fill={HADES.gem} seed={s + 7} />
      {/* shoulders */}
      <Paper d={ellipse(-62, -426, 30, 20)} fill={HADES.robeLight} seed={s + 8} />
      <Paper d={ellipse(62, -426, 30, 20)} fill={HADES.robeLight} seed={s + 9} />
      {/* neck and head */}
      <Paper d={limb([0, -440], [0, hy + 30], 28)} fill={HADES.skinShade} seed={s + 10} />
      <Paper d={ellipse(0, hy, 42, 49)} fill={HADES.skin} seed={s + 11} />
      <Paper
        d={`M -46 ${hy + 6} Q -50 ${hy - 58} 0 ${hy - 54} Q 50 ${hy - 58} 46 ${hy + 6} Q 40 ${hy - 26} 0 ${hy - 34} Q -40 ${hy - 26} -46 ${hy + 6} Z`}
        fill={HADES.hair}
        seed={s + 12}
      />
      {/* short pointed beard */}
      <Paper
        d={`M -38 ${hy + 10} Q -38 ${hy + 62} 0 ${hy + 80} Q 38 ${hy + 62} 38 ${hy + 10} Q 24 ${hy + 36} 0 ${hy + 36} Q -24 ${hy + 36} -38 ${hy + 10} Z`}
        fill={HADES.hair}
        seed={s + 13}
      />
      {/* iron crown */}
      <Paper
        d={`M -44 ${hy - 30} L -44 ${hy - 70} L -30 ${hy - 48} L -18 ${hy - 82} L -6 ${hy - 50} L 0 ${hy - 92} L 6 ${hy - 50} L 18 ${hy - 82} L 30 ${hy - 48} L 44 ${hy - 70} L 44 ${hy - 30} Q 0 ${hy - 44} -44 ${hy - 30} Z`}
        fill={HADES.crown}
        seed={s + 14}
      />
      <Glow x={0} y={hy - 52} r={46} color="cold" opacity={0.8} />
      <Paper d={star(0, hy - 52, 11, 4)} fill={HADES.gem} seed={s + 15} />
      {!tint ? (
        <g>
          {blink ? (
            <>
              <path d={`M ${-24 + lx} ${hy + 2} h 16`} stroke="#141220" strokeWidth={3.5} strokeLinecap="round" />
              <path d={`M ${8 + lx} ${hy + 2} h 16`} stroke="#141220" strokeWidth={3.5} strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx={-16 + lx} cy={hy + 2} rx={5} ry={5.5} fill="#141220" />
              <ellipse cx={16 + lx} cy={hy + 2} rx={5} ry={5.5} fill="#141220" />
              <circle cx={-15 + lx} cy={hy} r={1.8} fill={HADES.gem} />
              <circle cx={17 + lx} cy={hy} r={1.8} fill={HADES.gem} />
            </>
          )}
          {/* stern brows that soften */}
          <path
            d={`M ${-30 + lx} ${hy - 16 + soft * 2} L ${-6 + lx} ${hy - 10 - soft * 6}`}
            stroke={HADES.hair}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d={`M ${30 + lx} ${hy - 16 + soft * 2} L ${6 + lx} ${hy - 10 - soft * 6}`}
            stroke={HADES.hair}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <path
            d={`M ${-9 + lx * 0.5} ${hy + 26} q 9 ${soft * 4} 18 0`}
            stroke="#5a4a66"
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ) : null}
      {/* arms */}
      {(
        [
          [[-62, -424] as P, le, lh, 0],
          [[62, -424] as P, re, rh, 1],
        ] as const
      ).map(([sh, e, h, i]) => (
        <g key={i}>
          <Paper d={limb(sh, e, 34)} fill={HADES.robeLight} seed={s + 20 + i * 3} />
          <Paper d={limb(e, h, 30)} fill={HADES.robe} seed={s + 21 + i * 3} />
          <Paper d={ellipse(h[0], h[1], 13, 14)} fill={HADES.skin} seed={s + 22 + i * 3} />
        </g>
      ))}
    </g>
  );
};

/* ========================================================= horses, chariot */

/** One black horse galloping to the right. `phase` runs the gallop; `rear` lifts the front. */
export const Horse: React.FC<{
  readonly phase: number;
  readonly rear?: number;
  readonly color?: string;
  readonly mane?: string;
  readonly seed?: number;
}> = ({ phase, rear = 0, color = "#16131f", mane = "#3a2456", seed = 800 }) => {
  const s = seed;
  const a = phase * Math.PI * 2;
  const lift = Math.sin(a * 2) * 6;
  const leg = (hip: P, off: number, front: boolean, k: number) => {
    const p = a + off;
    const t1 = Math.sin(p) * 0.55;
    const bend = Math.max(0, Math.sin(p + 1.2)) * (front ? -1.3 : 1.1);
    const knee: P = [hip[0] + Math.sin(t1) * 84, hip[1] + Math.cos(t1) * 84];
    const t2 = t1 + bend;
    const hoof: P = [knee[0] + Math.sin(t2) * 88, knee[1] + Math.cos(t2) * 88];
    return (
      <g key={k}>
        <Paper d={limb(hip, knee, 30)} fill={color} seed={s + 10 + k * 3} jitter={0.4} />
        <Paper d={limb(knee, hoof, 20)} fill={color} seed={s + 11 + k * 3} jitter={0.4} />
        <Paper d={ellipse(hoof[0] + 3, hoof[1] + 4, 13, 9)} fill="#2b2a3a" seed={s + 12 + k * 3} jitter={0.4} />
      </g>
    );
  };
  const tailWave = Math.sin(a) * 18;
  return (
    <g transform={`translate(0 ${lift}) rotate(${-rear * 24} -90 -190)`}>
      {/* far legs */}
      <g opacity={0.85}>
        {leg([86, -186], 0.6, true, 0)}
        {leg([-96, -190], Math.PI + 0.6, false, 1)}
      </g>
      {/* tail */}
      <Paper
        d={`M -140 -250 Q -210 ${-250 + tailWave} -250 ${-150 + tailWave} Q -214 ${-200 + tailWave * 0.6} -160 -212 Z`}
        fill={mane}
        seed={s + 1}
      />
      {/* body */}
      <Paper d={ellipse(-96, -222, 64, 62)} fill={color} seed={s + 2} />
      <Paper d={ellipse(0, -214, 124, 58)} fill={color} seed={s + 3} />
      <Paper d={ellipse(98, -222, 62, 66)} fill={color} seed={s + 4} />
      <Paper d="M 60 -262 L 120 -180 L 196 -320 L 150 -380 Z" fill={color} seed={s + 5} />
      <Paper
        d="M 138 -388 Q 172 -408 206 -374 L 250 -318 Q 256 -298 236 -294 L 206 -300 Q 162 -318 140 -340 Z"
        fill={color}
        seed={s + 6}
      />
      <Paper d="M 150 -380 L 160 -420 L 172 -384 Z" fill={color} seed={s + 7} />
      {/* mane like smoke */}
      <Paper
        d="M 146 -396 L 120 -392 L 128 -370 L 100 -362 L 110 -340 L 80 -330 L 92 -306 L 62 -298 L 74 -276 L 60 -264 L 150 -380 Z"
        fill={mane}
        seed={s + 8}
      />
      {/* harness */}
      <Paper d="M 132 -232 Q 120 -196 96 -160 L 108 -152 Q 134 -190 146 -230 Z" fill="#7d6a3e" seed={s + 9} />
      <circle cx={190} cy={-352} r={5.5} fill="#b79cf0" />
      {/* near legs */}
      {leg([100, -180], 0, true, 2)}
      {leg([-86, -186], Math.PI, false, 3)}
    </g>
  );
};

/**
 * Hades' black chariot and two horses, racing to the right. Origin: the ground under the
 * wheel. `withPersephone` puts her in the car behind Hades, reaching back.
 */
export const Chariot: React.FC<{
  readonly t: number;
  readonly speed?: number;
  readonly rear?: number;
  readonly withPersephone?: boolean;
  readonly hadesLook?: number;
  readonly wisps?: boolean;
  readonly seed?: number;
}> = ({ t, speed = 1, rear = 0, withPersephone = false, hadesLook = 0.6, wisps = false, seed = 840 }) => {
  const frame = useCurrentFrame();
  const s = seed;
  const spin = t * speed * 300;
  const ph = t * speed * 1.6;
  return (
    <g>
      <Glow x={140} y={-200} r={460} color="cold" opacity={0.55} />
      {/* far horse */}
      <g transform="translate(372 -16) scale(0.92)">
        <Horse phase={ph + 0.3} rear={rear} color="#0f0d18" seed={s + 100} />
      </g>
      {/* pole and yoke */}
      <Paper d={limb([96, -150], [380, -226], 12)} fill="#2b2a3a" seed={s + 1} />
      {withPersephone ? (
        <g transform="translate(-74 -120) scale(0.54)">
          <Goddess who="persephone" arms="reachBack" face="shock" look={-1} lean={-10} wind={-1.5} seed={s + 200} />
        </g>
      ) : null}
      <g transform="translate(-6 -118) scale(0.6)">
        <Hades arms="reins" look={hadesLook} wind={-1.2} seed={s + 300} />
      </g>
      {/* reins */}
      <path d="M 26 -320 Q 260 -270 560 -312" stroke="#7d6a3e" strokeWidth={4} fill="none" />
      {/* the car */}
      <Paper d="M -112 -96 L 92 -96 Q 150 -176 124 -306 L 100 -306 Q 104 -214 58 -194 L -112 -194 Z" fill="#1c1928" seed={s + 2} />
      <Paper d="M -112 -194 L 58 -194 Q 104 -214 100 -306 L 112 -306 Q 118 -206 64 -180 L -112 -180 Z" fill={HADES.lining} seed={s + 3} />
      <Paper d="M -112 -120 L 100 -120 L 96 -106 L -112 -106 Z" fill="#7d6a3e" seed={s + 4} />
      <Paper d={star(10, -150, 16, 6)} fill={HADES.gem} seed={s + 5} />
      {/* wheel */}
      <g transform={`translate(0 -95) rotate(${spin})`}>
        <path
          d={`${ellipse(0, 0, 95, 95)} ${ellipse(0, 0, 78, 78)}`}
          fill="#2b2a3a"
          fillRule="evenodd"
          filter="url(#cut)"
        />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={limb([0, 0], [Math.cos((i * Math.PI) / 3) * 80, Math.sin((i * Math.PI) / 3) * 80], 9)} fill="#2b2a3a" />
        ))}
        <circle r={20} fill="#7d6a3e" />
        <circle r={7} fill="#1c1928" />
      </g>
      {/* shadowy wisps trailing behind */}
      {(wisps ? [0, 1, 2, 3, 4] : []).map((i) => {
        const k = ((frame * 0.03 * speed + i / 5) % 1 + 1) % 1;
        return (
          <ellipse
            key={i}
            cx={-120 - k * 320}
            cy={-60 - rand(s + i) * 160 - k * 40}
            rx={40 + k * 70}
            ry={22 + k * 30}
            fill="#1c1430"
            opacity={(1 - k) * 0.45}
          />
        );
      })}
      {/* near horse */}
      <g transform="translate(330 0)">
        <Horse phase={ph} rear={rear} seed={s + 120} />
      </g>
    </g>
  );
};

/* ================================================================= Helios */

/** Helios, the sun with a gentle face, looking down with pity. Origin at the sun's centre. */
export const HeliosSun: React.FC<{
  readonly r?: number;
  readonly t: number;
  readonly pity?: number;
  readonly look?: number;
  readonly blink?: boolean;
  readonly seed?: number;
}> = ({ r = 200, t, pity = 1, look = 0, blink = false, seed = 900 }) => {
  const tint = useTint();
  const s = seed;
  const lx = look * r * 0.06;
  const ly = r * 0.08;
  return (
    <g>
      <Glow x={0} y={0} r={r * 3.4} color="gold" opacity={0.9} />
      <g transform={`rotate(${t * 6})`}>
        <Paper d={star(0, 0, r * 1.5, 14)} fill="#f0a63c" seed={s} jitter={0.4} />
      </g>
      <g transform={`rotate(${-t * 4 + 13})`}>
        <Paper d={star(0, 0, r * 1.28, 14)} fill="#f6c252" seed={s + 1} jitter={0.4} />
      </g>
      <Paper d={ellipse(0, 0, r, r)} fill="#fbd96e" seed={s + 2} jitter={0.4} />
      <Paper d={ellipse(r * 0.18, r * 0.16, r * 0.8, r * 0.8)} fill="#f8cd5c" seed={s + 3} kind="flat" jitter={0} opacity={0.6} />
      {!tint ? (
        <g stroke="#8a4b1c" strokeLinecap="round" fill="none">
          {/* brows that rise in the middle: pity */}
          <path d={`M ${-r * 0.5 + lx} ${-r * 0.16} Q ${-r * 0.32 + lx} ${-r * 0.24 - pity * r * 0.06} ${-r * 0.12 + lx} ${-r * 0.22 - pity * r * 0.1}`} strokeWidth={r * 0.045} />
          <path d={`M ${r * 0.5 + lx} ${-r * 0.16} Q ${r * 0.32 + lx} ${-r * 0.24 - pity * r * 0.06} ${r * 0.12 + lx} ${-r * 0.22 - pity * r * 0.1}`} strokeWidth={r * 0.045} />
          {blink ? (
            <>
              <path d={`M ${-r * 0.42 + lx} ${ly} h ${r * 0.22}`} strokeWidth={r * 0.04} />
              <path d={`M ${r * 0.2 + lx} ${ly} h ${r * 0.22}`} strokeWidth={r * 0.04} />
            </>
          ) : (
            <>
              <path d={`M ${-r * 0.44 + lx} ${ly - r * 0.02} Q ${-r * 0.31 + lx} ${ly + r * 0.08} ${-r * 0.18 + lx} ${ly - r * 0.02}`} strokeWidth={r * 0.04} />
              <path d={`M ${r * 0.18 + lx} ${ly - r * 0.02} Q ${r * 0.31 + lx} ${ly + r * 0.08} ${r * 0.44 + lx} ${ly - r * 0.02}`} strokeWidth={r * 0.04} />
              <circle cx={-r * 0.31 + lx} cy={ly + r * 0.04} r={r * 0.045} fill="#5a2c10" stroke="none" />
              <circle cx={r * 0.31 + lx} cy={ly + r * 0.04} r={r * 0.045} fill="#5a2c10" stroke="none" />
            </>
          )}
          <path d={`M ${-r * 0.14 + lx * 0.5} ${r * 0.44} Q ${lx * 0.5} ${r * 0.4 - (1 - pity) * r * 0.1} ${r * 0.14 + lx * 0.5} ${r * 0.44}`} strokeWidth={r * 0.04} />
          <circle cx={-r * 0.55} cy={r * 0.3} r={r * 0.1} fill="#f29a5a" stroke="none" opacity={0.45} />
          <circle cx={r * 0.55} cy={r * 0.3} r={r * 0.1} fill="#f29a5a" stroke="none" opacity={0.45} />
        </g>
      ) : null}
    </g>
  );
};
