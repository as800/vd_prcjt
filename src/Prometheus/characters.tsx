import React from "react";
import { interpolateColors } from "remotion";
import { EARTH, OLYMPUS, Paper, ellipse, star, useJitter, useTint } from "./paper";

/* Every character is drawn with the origin at the bottom centre (their feet).
   Place them with <g transform="translate() scale()">. */

type P = [number, number];

/** A rounded limb from a to b, w wide. */
export const limb = (a: P, b: P, w: number) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (w / 2);
  const ny = (dx / len) * (w / 2);
  const r = w / 2;
  return [
    `M ${a[0] + nx} ${a[1] + ny}`,
    `L ${b[0] + nx} ${b[1] + ny}`,
    `A ${r} ${r} 0 0 0 ${b[0] - nx} ${b[1] - ny}`,
    `L ${a[0] - nx} ${a[1] - ny}`,
    `A ${r} ${r} 0 0 0 ${a[0] + nx} ${a[1] + ny} Z`,
  ].join(" ");
};

export const rrect = (x: number, y: number, w: number, h: number, r: number) =>
  `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;

/* ================================================================= humans */

export type HumanPose =
  | "stand"
  | "huddle"
  | "crouch"
  | "reach"
  | "cheer"
  | "hold"
  | "work";

const ARMS: Record<HumanPose, [P, P, P, P]> = {
  // [left elbow, left hand, right elbow, right hand]
  stand: [
    [-54, -150],
    [-58, -104],
    [54, -150],
    [58, -104],
  ],
  huddle: [
    [-40, -148],
    [24, -172],
    [40, -150],
    [-22, -176],
  ],
  crouch: [
    [-52, -120],
    [-6, -96],
    [52, -120],
    [6, -96],
  ],
  reach: [
    [-20, -160],
    [70, -168],
    [80, -182],
    [128, -170],
  ],
  cheer: [
    [-78, -246],
    [-84, -306],
    [78, -246],
    [84, -306],
  ],
  hold: [
    [-54, -150],
    [-58, -104],
    [86, -176],
    [118, -206],
  ],
  work: [
    [-56, -130],
    [-26, -92],
    [56, -130],
    [26, -92],
  ],
};

/**
 * A person from the human world. `lit` goes from a dark silhouette (0)
 * to warm, firelit paper with a face (1).
 */
export const Human: React.FC<{
  readonly kind?: "man" | "woman" | "child";
  readonly pose?: HumanPose;
  readonly lit?: number;
  readonly happy?: boolean;
  readonly shiver?: number;
  readonly seed?: number;
  readonly tunic?: string;
}> = ({
  kind = "man",
  pose = "stand",
  lit = 0,
  happy = false,
  shiver = 0,
  seed = 1,
  tunic,
}) => {
  const tint = useTint();
  const sh = useJitter(seed * 11, shiver, 2);
  const c = (warm: string) =>
    interpolateColors(lit, [0, 1], [EARTH.silhouette, warm]);
  const skin = c(kind === "child" ? "#d79562" : "#c98653");
  const hair = c("#3a2318");
  const cloth = c(
    tunic ??
      (kind === "man" ? "#8a4b2a" : kind === "woman" ? "#a2552e" : "#c07a3a"),
  );
  const clothDark = c("#5e301b");
  const sc = kind === "man" ? 1 : kind === "woman" ? 0.94 : 0.62;
  const headR = kind === "child" ? 46 : 32;
  const seated = pose === "crouch" || pose === "work";
  const neckY = seated ? -168 : -205;
  const headY = neckY - headR * 0.82 + (pose === "huddle" ? 10 : 0);
  const [le, lh, re, rh] = ARMS[pose];
  const shoulderL: P = [-40, neckY + 7];
  const shoulderR: P = [40, neckY + 7];
  const face = !tint && lit > 0.05;
  const s = seed * 10;
  return (
    <g transform={`translate(${sh.dx} ${sh.dy * 0.4}) scale(${sc})`}>
      {/* long hair behind */}
      {kind === "woman" ? (
        <Paper
          d={`M ${-headR - 4} ${headY} Q ${-headR - 12} ${neckY + 40} ${-34} ${neckY + 52} L 34 ${neckY + 52} Q ${headR + 12} ${neckY + 40} ${headR + 4} ${headY} Z`}
          fill={hair}
          seed={s + 1}
        />
      ) : null}
      {seated ? (
        <>
          <Paper
            d={`M -42 ${neckY + 4} L 42 ${neckY + 4} L 54 -40 L -54 -40 Z`}
            fill={cloth}
            seed={s + 2}
          />
          <Paper d={rrect(-62, -112, 124, 74, 34)} fill={clothDark} seed={s + 3} />
          <Paper d={rrect(-56, -62, 44, 62, 14)} fill={skin} seed={s + 4} />
          <Paper d={rrect(12, -62, 44, 62, 14)} fill={skin} seed={s + 5} />
          {pose === "work" ? (
            <>
              <Paper
                d="M -44 -118 Q -52 -60 -30 -40 L 30 -40 Q 52 -60 44 -118 Z"
                fill={c("#b5643a")}
                seed={s + 6}
              />
              <Paper
                d={ellipse(0, -118, 44, 10)}
                fill={c("#7a3d22")}
                seed={s + 7}
              />
            </>
          ) : null}
        </>
      ) : (
        <>
          <Paper d={limb([-24, -112], [-28, -8], 26)} fill={skin} seed={s + 2} />
          <Paper d={limb([24, -112], [28, -8], 26)} fill={skin} seed={s + 3} />
          <Paper
            d={`M -40 ${neckY + 2} L 40 ${neckY + 2} L ${pose === "huddle" ? 52 : 60} -92 L ${pose === "huddle" ? -52 : -60} -92 Z`}
            fill={cloth}
            seed={s + 4}
          />
          <Paper
            d={`M -50 -132 L 50 -132 L 52 -120 L -52 -120 Z`}
            fill={clothDark}
            seed={s + 5}
          />
        </>
      )}
      {/* arms */}
      <Paper d={limb(shoulderL, le, 24)} fill={skin} seed={s + 8} />
      <Paper d={limb(le, lh, 22)} fill={skin} seed={s + 9} />
      <Paper d={limb(shoulderR, re, 24)} fill={skin} seed={s + 10} />
      <Paper d={limb(re, rh, 22)} fill={skin} seed={s + 11} />
      {/* head */}
      <Paper d={limb([0, neckY + 8], [0, headY + 10], 22)} fill={skin} seed={s + 12} />
      <Paper d={ellipse(0, headY, headR, headR * 1.04)} fill={skin} seed={s + 13} />
      <Paper
        d={
          kind === "child"
            ? `M ${-headR} ${headY - 4} Q ${-headR} ${headY - headR * 1.25} 0 ${headY - headR * 1.12} Q ${headR} ${headY - headR * 1.25} ${headR} ${headY - 4} Q ${headR * 0.4} ${headY - headR * 0.55} 0 ${headY - headR * 0.6} Q ${-headR * 0.4} ${headY - headR * 0.55} ${-headR} ${headY - 4} Z`
            : `M ${-headR - 2} ${headY + 2} Q ${-headR} ${headY - headR * 1.3} 0 ${headY - headR * 1.12} Q ${headR} ${headY - headR * 1.3} ${headR + 2} ${headY + 2} Q ${headR * 0.6} ${headY - headR * 0.6} 0 ${headY - headR * 0.62} Q ${-headR * 0.6} ${headY - headR * 0.6} ${-headR - 2} ${headY + 2} Z`
        }
        fill={hair}
        seed={s + 14}
      />
      {kind === "man" ? (
        <Paper
          d={`M ${-headR * 0.8} ${headY + 8} Q 0 ${headY + headR * 1.6} ${headR * 0.8} ${headY + 8} Q 0 ${headY + headR * 0.75} ${-headR * 0.8} ${headY + 8} Z`}
          fill={hair}
          seed={s + 15}
        />
      ) : null}
      {face ? (
        <g opacity={Math.min(1, lit * 1.3)}>
          {happy ? (
            <>
              <path
                d={`M ${-headR * 0.5} ${headY} q ${headR * 0.17} ${-headR * 0.2} ${headR * 0.34} 0`}
                stroke="#2a160c"
                strokeWidth={4}
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={`M ${headR * 0.16} ${headY} q ${headR * 0.17} ${-headR * 0.2} ${headR * 0.34} 0`}
                stroke="#2a160c"
                strokeWidth={4}
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={`M ${-headR * 0.32} ${headY + headR * 0.35} Q 0 ${headY + headR * 0.75} ${headR * 0.32} ${headY + headR * 0.35} Z`}
                fill="#5a1e10"
              />
            </>
          ) : (
            <>
              <circle cx={-headR * 0.33} cy={headY + 2} r={4} fill="#2a160c" />
              <circle cx={headR * 0.33} cy={headY + 2} r={4} fill="#2a160c" />
              <path
                d={`M ${-headR * 0.25} ${headY + headR * 0.5} q ${headR * 0.25} ${-headR * 0.12} ${headR * 0.5} 0`}
                stroke="#2a160c"
                strokeWidth={3.5}
                fill="none"
                strokeLinecap="round"
              />
            </>
          )}
          <circle
            cx={-headR * 0.62}
            cy={headY + headR * 0.3}
            r={headR * 0.16}
            fill="#e0704a"
            opacity={0.45}
          />
          <circle
            cx={headR * 0.62}
            cy={headY + headR * 0.3}
            r={headR * 0.16}
            fill="#e0704a"
            opacity={0.45}
          />
        </g>
      ) : null}
    </g>
  );
};

/* =================================================================== Zeus */

const ZSKIN = "#e8c7a8";
const ZSKIN_SHADE = "#c9a283";
const ZHAIR = "#eef2f8";
const ZHAIR_SHADE = "#b7c5da";

/** A lightning bolt in gold paper, from the origin pointing up. */
export const Bolt: React.FC<{
  readonly scale?: number;
  readonly seed?: number;
  readonly glow?: number;
}> = ({ scale = 1, seed = 1, glow = 1 }) => (
  <g transform={`scale(${scale})`}>
    {glow > 0 ? (
      <circle
        cx={0}
        cy={-90}
        r={150}
        fill="url(#glowGold)"
        opacity={glow}
        style={{ mixBlendMode: "screen" }}
      />
    ) : null}
    <Paper
      d="M 8 0 L -10 -70 L 14 -74 L -6 -150 L 34 -60 L 10 -58 L 26 0 Z"
      fill={OLYMPUS.goldLight}
      seed={seed}
    />
  </g>
);

export const Zeus: React.FC<{
  readonly seated?: boolean;
  readonly angry?: number;
  readonly arm?: "rest" | "raise" | "point";
  readonly boltGlow?: number;
  readonly seed?: number;
}> = ({ seated = false, angry = 0, arm = "raise", boltGlow = 0.6, seed = 300 }) => {
  const tint = useTint();
  // Head centre; seated, the whole upper body sits 150px lower.
  const hy = seated ? -328 : -478;
  const shoulderY = hy + 62;
  const s = seed;
  const handR: P =
    arm === "raise" ? [150, hy - 40] : arm === "point" ? [210, hy + 70] : [118, shoulderY + 150];
  const elbowR: P =
    arm === "raise" ? [140, shoulderY + 40] : arm === "point" ? [150, shoulderY + 40] : [110, shoulderY + 80];
  return (
    <g>
      {/* hair mass behind the head */}
      <Paper
        d={`M -70 ${hy - 10} Q -80 ${hy - 80} 0 ${hy - 82} Q 80 ${hy - 80} 70 ${hy - 10} Q 78 ${hy + 50} 56 ${hy + 70} L -56 ${hy + 70} Q -78 ${hy + 50} -70 ${hy - 10} Z`}
        fill={ZHAIR_SHADE}
        seed={s + 1}
      />
      {/* lower body */}
      {seated ? (
        <>
          <Paper d="M -118 -175 L 118 -175 L 128 -110 L -128 -110 Z" fill={OLYMPUS.blue} seed={s + 2} />
          <Paper d="M -112 -122 L -30 -122 L -40 0 L -118 0 Z" fill={OLYMPUS.blue} seed={s + 3} />
          <Paper d="M 112 -122 L 30 -122 L 40 0 L 118 0 Z" fill={OLYMPUS.blue} seed={s + 4} />
          <Paper d="M -122 -14 L -36 -14 L -36 4 L -122 4 Z" fill={OLYMPUS.gold} seed={s + 5} />
          <Paper d="M 122 -14 L 36 -14 L 36 4 L 122 4 Z" fill={OLYMPUS.gold} seed={s + 6} />
        </>
      ) : (
        <>
          <Paper d="M -96 -300 L 96 -300 L 132 0 L -132 0 Z" fill={OLYMPUS.blue} seed={s + 2} />
          <Paper d="M -132 -22 L 132 -22 L 134 2 L -134 2 Z" fill={OLYMPUS.gold} seed={s + 5} />
          <Paper d="M -20 -290 L 10 -290 L -6 -24 L -40 -24 Z" fill={OLYMPUS.deep} seed={s + 6} />
        </>
      )}
      {/* torso: bare chest with a blue drape over the left shoulder */}
      <Paper
        d={`M -86 ${shoulderY} L 86 ${shoulderY} L 96 ${shoulderY + 122} L -96 ${shoulderY + 122} Z`}
        fill={ZSKIN}
        seed={s + 7}
      />
      <Paper
        d={`M -88 ${shoulderY - 2} L -30 ${shoulderY - 2} L 98 ${shoulderY + 96} L 98 ${shoulderY + 130} L -98 ${shoulderY + 130} Z`}
        fill={OLYMPUS.mid}
        seed={s + 8}
      />
      <Paper
        d={`M -100 ${shoulderY + 112} L 100 ${shoulderY + 112} L 102 ${shoulderY + 134} L -102 ${shoulderY + 134} Z`}
        fill={OLYMPUS.gold}
        seed={s + 9}
      />
      {/* left arm, resting */}
      <Paper d={limb([-80, shoulderY + 10], [-112, shoulderY + 90], 40)} fill={ZSKIN_SHADE} seed={s + 10} />
      <Paper d={limb([-112, shoulderY + 90], [-100, shoulderY + 160], 36)} fill={ZSKIN} seed={s + 11} />
      <Paper d={`M -128 ${shoulderY + 84} L -94 ${shoulderY + 84} L -94 ${shoulderY + 98} L -128 ${shoulderY + 98} Z`} fill={OLYMPUS.gold} seed={s + 12} />
      {/* right arm with the bolt */}
      <Paper d={limb([80, shoulderY + 10], elbowR, 40)} fill={ZSKIN_SHADE} seed={s + 13} />
      <Paper d={limb(elbowR, handR, 36)} fill={ZSKIN} seed={s + 14} />
      <g transform={`translate(${handR[0]} ${handR[1] + 30}) rotate(${arm === "point" ? 70 : 8})`}>
        <Bolt scale={1.6} glow={boltGlow} seed={s + 15} />
      </g>
      <Paper d={ellipse(handR[0], handR[1], 24, 22)} fill={ZSKIN} seed={s + 16} />
      {/* neck and head */}
      <Paper d={limb([0, shoulderY + 4], [0, hy + 30], 40)} fill={ZSKIN_SHADE} seed={s + 17} />
      <Paper d={ellipse(0, hy, 50, 56)} fill={ZSKIN} seed={s + 18} />
      {/* hair top */}
      <Paper
        d={`M -56 ${hy + 4} Q -60 ${hy - 70} 0 ${hy - 64} Q 60 ${hy - 70} 56 ${hy + 4} Q 40 ${hy - 30} 0 ${hy - 32} Q -40 ${hy - 30} -56 ${hy + 4} Z`}
        fill={ZHAIR}
        seed={s + 19}
      />
      {/* beard */}
      <Paper
        d={`M -54 ${hy - 2} Q -66 ${hy + 100} 0 ${hy + 128} Q 66 ${hy + 100} 54 ${hy - 2} Q 44 ${hy + 34} 0 ${hy + 36} Q -44 ${hy + 34} -54 ${hy - 2} Z`}
        fill={ZHAIR}
        seed={s + 20}
      />
      <Paper
        d={`M -34 ${hy + 30} Q 0 ${hy + 14} 34 ${hy + 30} Q 18 ${hy + 40} 0 ${hy + 34} Q -18 ${hy + 40} -34 ${hy + 30} Z`}
        fill={ZHAIR_SHADE}
        seed={s + 21}
      />
      {/* mouth: closed, or open in anger */}
      {!tint ? (
        <path
          d={
            angry > 0.5
              ? `M -16 ${hy + 46} Q 0 ${hy + 38} 16 ${hy + 46} Q 0 ${hy + 64} -16 ${hy + 46} Z`
              : `M -12 ${hy + 46} Q 0 ${hy + 50} 12 ${hy + 46}`
          }
          fill={angry > 0.5 ? "#3b1a14" : "none"}
          stroke="#3b1a14"
          strokeWidth={4}
          strokeLinecap="round"
        />
      ) : null}
      {/* eyes and brows */}
      {!tint ? (
        <g>
          <ellipse cx={-19} cy={hy + 2} rx={9} ry={9 - angry * 3} fill="#fbf6ee" />
          <ellipse cx={19} cy={hy + 2} rx={9} ry={9 - angry * 3} fill="#fbf6ee" />
          <circle cx={-18} cy={hy + 3} r={5} fill="#1d2b45" />
          <circle cx={18} cy={hy + 3} r={5} fill="#1d2b45" />
          <path
            d={`M -34 ${hy - 12 - 4 * (1 - angry)} L -8 ${hy - 12 + 8 * angry}`}
            stroke={ZHAIR_SHADE}
            strokeWidth={8}
            strokeLinecap="round"
          />
          <path
            d={`M 34 ${hy - 12 - 4 * (1 - angry)} L 8 ${hy - 12 + 8 * angry}`}
            stroke={ZHAIR_SHADE}
            strokeWidth={8}
            strokeLinecap="round"
          />
        </g>
      ) : null}
      {/* golden laurel crown */}
      {[-48, -32, -16, 16, 32, 48].map((x, i) => (
        <Paper
          key={i}
          d={ellipse(x, hy - 40 - (16 - Math.abs(x) * 0.25), 9, 15)}
          fill={OLYMPUS.gold}
          seed={s + 30 + i}
        />
      ))}
      <Paper d={star(0, hy - 64, 16)} fill={OLYMPUS.goldLight} seed={s + 40} />
    </g>
  );
};

/* ============================================================= Prometheus */

const PSKIN = "#b9693f";
const PSKIN_SHADE = "#99522f";
const PHAIR = "#2e1a12";
const PTUNIC = "#c9822f";
const PTUNIC_DARK = "#9c5a22";
const PCLOAK = "#7a2c1e";

export type PromPose = "stand" | "look" | "sneak" | "reach" | "hold" | "chained";

/**
 * Prometheus, a sturdy Titan with sharp eyes, in warm earth colours.
 * `eyes`: "sharp" (open, keen), "down" (looking down), "closed" (pain).
 */
export const Prometheus: React.FC<{
  readonly pose?: PromPose;
  readonly eyes?: "sharp" | "down" | "closed" | "side";
  readonly step?: number;
  readonly seed?: number;
  readonly children?: React.ReactNode;
}> = ({ pose = "stand", eyes = "sharp", step = 0, seed = 500, children }) => {
  const tint = useTint();
  const s = seed;
  const crouch = pose === "sneak" ? 40 : 0;
  const hy = -440 + crouch; // head centre
  const sy = hy + 70; // shoulders
  const lean = pose === "sneak" ? -7 : pose === "look" ? 4 : 0;
  // arms: [left elbow, left hand, right elbow, right hand]
  const arms: Record<PromPose, [P, P, P, P]> = {
    stand: [[-96, sy + 80], [-100, sy + 160], [96, sy + 80], [100, sy + 160]],
    look: [[-96, sy + 80], [-100, sy + 160], [60, sy + 90], [-10, sy + 70]],
    sneak: [[-110, sy + 40], [-160, sy + 90], [110, sy + 60], [170, sy + 40]],
    reach: [[-96, sy + 80], [-100, sy + 160], [140, sy + 10], [215, sy - 10]],
    hold: [[-96, sy + 80], [-100, sy + 160], [120, sy + 70], [96, sy + 10]],
    chained: [[-150, sy - 40], [-205, sy - 110], [150, sy - 40], [205, sy - 110]],
  };
  const [le, lh, re, rh] = arms[pose];
  const legSpread = pose === "chained" ? 16 : 0;
  const stepA = Math.sin(step * Math.PI) * 14;
  return (
    <g transform={`rotate(${lean} 0 ${-200 + crouch})`}>
      {/* cloak behind */}
      <Paper
        d={`M -78 ${sy} Q -140 ${sy + 200} ${-150 - (pose === "sneak" ? 40 : 0)} -30 L 150 -30 Q 140 ${sy + 200} 78 ${sy} Z`}
        fill={PCLOAK}
        seed={s + 1}
      />
      {/* legs */}
      <Paper
        d={limb([-34 - legSpread, -150 + crouch], [-40 - legSpread * 2 - stepA, -10], 40)}
        fill={PSKIN_SHADE}
        seed={s + 2}
      />
      <Paper
        d={limb([34 + legSpread, -150 + crouch], [40 + legSpread * 2 + stepA, -10], 40)}
        fill={PSKIN}
        seed={s + 3}
      />
      <Paper d={rrect(-70 - legSpread * 2 - stepA, -20, 54, 22, 8)} fill="#4a2c18" seed={s + 4} />
      <Paper d={rrect(16 + legSpread * 2 + stepA, -20, 54, 22, 8)} fill="#4a2c18" seed={s + 5} />
      {/* tunic (exomis, over one shoulder) */}
      <Paper
        d={`M -76 ${sy} L 30 ${sy} L 84 ${sy + 30} L 98 ${-130 + crouch} L -98 ${-130 + crouch} Z`}
        fill={PTUNIC}
        seed={s + 6}
      />
      <Paper
        d={`M 30 ${sy} L 80 ${sy} L 84 ${sy + 30} Z`}
        fill={PSKIN}
        seed={s + 7}
      />
      <Paper
        d={`M -92 ${sy + 120} L 92 ${sy + 120} L 94 ${sy + 140} L -94 ${sy + 140} Z`}
        fill="#5a3418"
        seed={s + 8}
      />
      <Paper
        d={`M -98 ${-150 + crouch} L 98 ${-150 + crouch} L 100 ${-130 + crouch} L -100 ${-130 + crouch} Z`}
        fill={PTUNIC_DARK}
        seed={s + 9}
      />
      {children}
      {/* arms */}
      <Paper d={limb([-70, sy + 12], le, 44)} fill={PSKIN_SHADE} seed={s + 10} />
      <Paper d={limb(le, lh, 38)} fill={PSKIN} seed={s + 11} />
      <Paper d={limb([70, sy + 12], re, 44)} fill={PSKIN_SHADE} seed={s + 12} />
      <Paper d={limb(re, rh, 38)} fill={PSKIN} seed={s + 13} />
      <Paper d={ellipse(lh[0], lh[1], 22, 22)} fill={PSKIN} seed={s + 14} />
      <Paper d={ellipse(rh[0], rh[1], 22, 22)} fill={PSKIN} seed={s + 15} />
      {pose === "chained" ? (
        <>
          <Paper d={rrect(lh[0] - 26, lh[1] + 8, 52, 22, 6)} fill="#5b6470" seed={s + 16} />
          <Paper d={rrect(rh[0] - 26, rh[1] + 8, 52, 22, 6)} fill="#5b6470" seed={s + 17} />
        </>
      ) : null}
      {/* neck, head */}
      <Paper d={limb([0, sy + 6], [0, hy + 30], 46)} fill={PSKIN_SHADE} seed={s + 18} />
      <g transform={pose === "look" ? `rotate(10 0 ${hy + 40})` : undefined}>
        <Paper d={ellipse(0, hy, 48, 54)} fill={PSKIN} seed={s + 19} />
        {/* hair */}
        <Paper
          d={`M -54 ${hy + 6} Q -62 ${hy - 72} 0 ${hy - 66} Q 62 ${hy - 72} 54 ${hy + 6} Q 46 ${hy - 26} 10 ${hy - 30} Q -20 ${hy - 20} -54 ${hy + 6} Z`}
          fill={PHAIR}
          seed={s + 20}
        />
        {/* short beard */}
        <Paper
          d={`M -48 ${hy + 6} Q -50 ${hy + 70} 0 ${hy + 80} Q 50 ${hy + 70} 48 ${hy + 6} Q 40 ${hy + 34} 22 ${hy + 32} Q 0 ${hy + 26} -22 ${hy + 32} Q -40 ${hy + 34} -48 ${hy + 6} Z`}
          fill={PHAIR}
          seed={s + 21}
        />
        {!tint ? (
          <g>
            {/* mouth line */}
            <path
              d={`M -12 ${hy + 46} L 12 ${hy + 46}`}
              stroke="#5a2414"
              strokeWidth={4}
              strokeLinecap="round"
            />
            {/* nose */}
            <path
              d={`M 0 ${hy + 4} L -5 ${hy + 26} L 4 ${hy + 28}`}
              stroke={PSKIN_SHADE}
              strokeWidth={3.5}
              fill="none"
              strokeLinecap="round"
            />
            {eyes === "closed" ? (
              <>
                <path d={`M -30 ${hy - 2} Q -19 ${hy + 4} -8 ${hy - 2}`} stroke="#1c0f08" strokeWidth={4.5} fill="none" strokeLinecap="round" />
                <path d={`M 30 ${hy - 2} Q 19 ${hy + 4} 8 ${hy - 2}`} stroke="#1c0f08" strokeWidth={4.5} fill="none" strokeLinecap="round" />
              </>
            ) : (
              <>
                {/* sharp almond eyes */}
                <path d={`M -32 ${hy} Q -19 ${hy - 11} -6 ${hy - 2} Q -19 ${hy + 7} -32 ${hy} Z`} fill="#f6ead2" />
                <path d={`M 32 ${hy} Q 19 ${hy - 11} 6 ${hy - 2} Q 19 ${hy + 7} 32 ${hy} Z`} fill="#f6ead2" />
                {(() => {
                  const ox = eyes === "side" ? 5 : 0;
                  const oy = eyes === "down" ? 3 : 0;
                  return (
                    <>
                      <circle cx={-18 + ox} cy={hy - 2 + oy} r={5.2} fill="#1c0f08" />
                      <circle cx={18 + ox} cy={hy - 2 + oy} r={5.2} fill="#1c0f08" />
                      <circle cx={-16.5 + ox} cy={hy - 4 + oy} r={1.6} fill="#ffffff" />
                      <circle cx={19.5 + ox} cy={hy - 4 + oy} r={1.6} fill="#ffffff" />
                    </>
                  );
                })()}
              </>
            )}
            {/* strong brows */}
            <path
              d={`M -36 ${hy - 14} L -8 ${hy - 10}`}
              stroke={PHAIR}
              strokeWidth={8}
              strokeLinecap="round"
            />
            <path
              d={`M 36 ${hy - 14} L 8 ${hy - 10}`}
              stroke={PHAIR}
              strokeWidth={8}
              strokeLinecap="round"
            />
          </g>
        ) : null}
      </g>
    </g>
  );
};

/* ================================================================= Eagle */

/** A great eagle seen from the front, wings spread. `wing` 0 = up, 1 = down. */
export const Eagle: React.FC<{
  readonly wing?: number;
  readonly seed?: number;
}> = ({ wing = 0.5, seed = 700 }) => {
  const a = -38 + wing * 70; // wing angle in degrees
  const s = seed;
  const wingPath =
    "M 0 0 L 120 -40 L 260 -50 L 330 -30 L 300 -8 L 320 10 L 286 22 L 300 40 L 262 46 L 270 66 L 226 64 L 160 50 L 60 40 Z";
  return (
    <g>
      <g transform={`rotate(${a} 20 -10)`}>
        <g transform="translate(20 -10)">
          <Paper d={wingPath} fill="#3a2416" seed={s + 1} />
          <Paper d="M 10 4 L 120 -26 L 230 -30 L 160 22 L 50 26 Z" fill="#5b3a22" seed={s + 2} />
        </g>
      </g>
      <g transform={`scale(-1 1) rotate(${a} 20 -10)`}>
        <g transform="translate(20 -10)">
          <Paper d={wingPath} fill="#3a2416" seed={s + 3} />
          <Paper d="M 10 4 L 120 -26 L 230 -30 L 160 22 L 50 26 Z" fill="#5b3a22" seed={s + 4} />
        </g>
      </g>
      {/* tail */}
      <Paper d="M -34 60 L 34 60 L 56 150 L 0 140 L -56 150 Z" fill="#3a2416" seed={s + 5} />
      {/* body */}
      <Paper d={ellipse(0, 20, 52, 84)} fill="#4a2e1b" seed={s + 6} />
      {/* talons */}
      <Paper d={limb([-18, 90], [-26, 132], 14)} fill="#d4a53a" seed={s + 7} />
      <Paper d={limb([18, 90], [26, 132], 14)} fill="#d4a53a" seed={s + 8} />
      {/* head with golden nape and hooked beak */}
      <Paper d={ellipse(0, -76, 34, 38)} fill="#b9893a" seed={s + 9} />
      <Paper d="M -12 -64 Q 0 -70 12 -64 Q 10 -40 0 -34 Q -4 -44 -12 -64 Z" fill="#e2b43c" seed={s + 10} />
      <Paper d={ellipse(-14, -84, 5, 5)} fill="#1a0f08" seed={s + 11} jitter={0} />
      <Paper d={ellipse(14, -84, 5, 5)} fill="#1a0f08" seed={s + 12} jitter={0} />
    </g>
  );
};

