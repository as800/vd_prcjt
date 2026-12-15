import React from "react";
import { useCurrentFrame } from "remotion";
import { limb, rrect } from "../Prometheus/characters";
import { Paper, ellipse, rand } from "../Prometheus/paper";
import { PERSIA, Piece, SPARTA } from "./look";

/* Characters are drawn with the origin at their feet; about 600 units from feet to crest.
   Place them with <g transform="translate() scale()">. */

type P = [number, number];

/** Paper animation moves in small steps, a new pose every 3 frames. */
const useStepTime = () => Math.floor(useCurrentFrame() / 3) * (3 / 30);

const lambda = (cx: number, cy: number, s: number, sx = 1) =>
  `M ${cx - 46 * s * sx} ${cy + 46 * s} L ${cx} ${cy - 52 * s} L ${cx + 46 * s * sx} ${cy + 46 * s} L ${cx + 30 * s * sx} ${cy + 46 * s} L ${cx} ${cy - 22 * s} L ${cx - 30 * s * sx} ${cy + 46 * s} Z`;

/** A round bronze shield (aspis) with the Spartan lambda. rx < r gives a three-quarter view. */
export const Shield: React.FC<{ cx: number; cy: number; r: number; rx?: number; seed: number }> = ({ cx, cy, r, rx = r, seed }) => {
  const k = rx / r;
  return (
    <g>
      <Piece d={ellipse(cx, cy, rx, r)} fill={SPARTA.bronzeDark} seed={seed} jitter={0.4} />
      <Piece d={ellipse(cx, cy, rx * 0.87, r * 0.87)} fill={SPARTA.bronze} seed={seed + 1} jitter={0.4} />
      <Piece d={ellipse(cx - rx * 0.22, cy - r * 0.22, rx * 0.42, r * 0.42)} fill={SPARTA.bronzeLight} seed={seed + 2} jitter={0.4} opacity={0.55} />
      <Piece d={lambda(cx, cy, r / 110, k)} fill={SPARTA.crest} seed={seed + 3} jitter={0.4} />
    </g>
  );
};

/** Crest of horsehair on a bronze stand. */
const crestFront = (w: number) =>
  `M ${-w} -520 Q ${-w - 8} -600 0 -608 Q ${w + 8} -600 ${w} -520 Q 0 -532 ${-w} -520 Z`;

/** A closed Corinthian helmet, seen from the front. */
const HelmetFront: React.FC<{ seed: number; king?: boolean; dy?: number }> = ({ seed, king, dy = 0 }) => (
  <g transform={`translate(0 ${dy})`}>
    <Piece d="M -9 -506 L 9 -506 L 7 -524 L -7 -524 Z" fill={SPARTA.bronzeDark} seed={seed} jitter={0.3} />
    <Piece d={crestFront(40)} fill={king ? "#c8321f" : SPARTA.crest} seed={seed + 1} jitter={0.5} />
    <Piece d="M -8 -524 Q -11 -598 0 -604 Q 11 -598 8 -524 Z" fill={king ? SPARTA.bronzeLight : SPARTA.crestDark} seed={seed + 2} jitter={0.5} />
    <Piece
      d="M -46 -446 Q -50 -510 0 -512 Q 50 -510 46 -446 L 46 -404 Q 36 -392 14 -396 L 14 -410 L -14 -410 L -14 -396 Q -36 -392 -46 -404 Z"
      fill={SPARTA.bronze}
      seed={seed + 3}
      jitter={0.4}
    />
    <Piece d="M -38 -448 Q -22 -456 -8 -447 L -8 -436 Q -22 -441 -36 -436 Z" fill="#20140c" seed={seed + 4} jitter={0.3} />
    <Piece d="M 38 -448 Q 22 -456 8 -447 L 8 -436 Q 22 -441 36 -436 Z" fill="#20140c" seed={seed + 5} jitter={0.3} />
    <Piece d={rrect(-11, -432, 22, 30, 6)} fill="#20140c" seed={seed + 6} jitter={0.3} />
    <Piece d={rrect(-5, -460, 10, 34, 4)} fill={SPARTA.bronzeLight} seed={seed + 7} jitter={0.3} />
    <Piece d="M -46 -470 Q 0 -486 46 -470 L 46 -462 Q 0 -476 -46 -462 Z" fill={SPARTA.bronzeDark} seed={seed + 8} jitter={0.3} />
  </g>
);

/** A bearded face for open-helmet heads (front view). */
const FaceFront: React.FC<{ seed: number; eyes?: "front" | "side" | "down" | "closed" }> = ({ seed, eyes = "front" }) => {
  const ex = eyes === "side" ? 4 : 0;
  const ey = eyes === "down" ? 3 : 0;
  return (
    <g>
      <Piece d={ellipse(0, -442, 38, 46)} fill={SPARTA.skin} seed={seed} jitter={0.3} />
      <Piece
        d="M -38 -446 Q -42 -392 0 -382 Q 42 -392 38 -446 Q 32 -416 0 -414 Q -32 -416 -38 -446 Z"
        fill={SPARTA.hair}
        seed={seed + 1}
        jitter={0.3}
      />
      <Piece d="M -18 -424 Q 0 -432 18 -424 Q 0 -420 -18 -424 Z" fill={SPARTA.hair} seed={seed + 2} jitter={0.2} />
      {eyes === "closed" ? (
        <>
          <path d="M -22 -452 Q -15 -448 -8 -452" stroke="#2a160c" strokeWidth={3} fill="none" />
          <path d="M 8 -452 Q 15 -448 22 -452" stroke="#2a160c" strokeWidth={3} fill="none" />
        </>
      ) : (
        <>
          <ellipse cx={-15} cy={-452} rx={7} ry={4.5} fill="#f4ead6" />
          <ellipse cx={15} cy={-452} rx={7} ry={4.5} fill="#f4ead6" />
          <circle cx={-15 + ex} cy={-451 + ey} r={3.4} fill="#24150c" />
          <circle cx={15 + ex} cy={-451 + ey} r={3.4} fill="#24150c" />
        </>
      )}
      <path d="M -25 -463 L -7 -465" stroke={SPARTA.hair} strokeWidth={5} strokeLinecap="round" />
      <path d="M 25 -463 L 7 -465" stroke={SPARTA.hair} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

/**
 * A Spartan hoplite seen from the front: red cloak, bronze cuirass, greaves, the big round
 * shield on his left arm and a spear upright in his right hand.
 * `open`: helmet pushed up so the face shows (Leonidas). `king`: a golden crest stripe.
 */
export const Hoplite: React.FC<{
  readonly open?: boolean;
  readonly king?: boolean;
  readonly wind?: number;
  readonly seed?: number;
  readonly eyes?: "front" | "side" | "down" | "closed";
  readonly shield?: boolean;
  readonly cloak?: string;
}> = ({ open = false, king = false, wind = 1, seed = 1, eyes = "front", shield = true, cloak = SPARTA.red }) => {
  const f = useStepTime();
  const s = seed * 40;
  const fl1 = (Math.sin(f * 3.1 + seed) * 14 + Math.sin(f * 5.3 + seed * 2) * 5) * wind;
  const fl2 = (Math.sin(f * 2.7 + seed + 1.3) * 16 + Math.sin(f * 4.9 + seed) * 5) * wind;
  return (
    <g>
      {/* cloak behind */}
      <Piece
        d={`M -78 -378 C -100 -300 ${-118 + fl1 * 0.3} -160 ${-130 + fl1} -26 Q -60 ${-12 + fl1 * 0.3} 0 -24 Q 60 ${-12 + fl2 * 0.3} ${130 + fl2} -26 C ${118 + fl2 * 0.3} -160 100 -300 78 -378 Z`}
        fill={cloak}
        seed={s}
      />
      {/* spear */}
      <Piece d={rrect(-104, -720, 8, 740, 3)} fill={SPARTA.wood} seed={s + 1} jitter={0.3} />
      <Piece d="M -100 -796 L -87 -734 L -100 -716 L -113 -734 Z" fill={SPARTA.bronzeLight} seed={s + 2} jitter={0.3} />
      {/* legs, greaves, sandals */}
      <Piece d={limb([-26, -205], [-30, -14], 32)} fill={SPARTA.skin} seed={s + 3} />
      <Piece d={limb([26, -205], [30, -14], 32)} fill={SPARTA.skin} seed={s + 4} />
      <Piece d={rrect(-47, -124, 34, 112, 12)} fill={SPARTA.bronze} seed={s + 5} />
      <Piece d={rrect(13, -124, 34, 112, 12)} fill={SPARTA.bronze} seed={s + 6} />
      <Piece d={ellipse(-32, -6, 22, 9)} fill={SPARTA.leather} seed={s + 7} />
      <Piece d={ellipse(32, -6, 22, 9)} fill={SPARTA.leather} seed={s + 8} />
      {/* tunic skirt and leather strips */}
      <Piece d="M -60 -244 L 60 -244 L 72 -174 L -72 -174 Z" fill={SPARTA.redDark} seed={s + 9} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Piece key={i} d={rrect(-57 + i * 16.5, -244, 14, 56, 4)} fill={SPARTA.leather} seed={s + 10 + i} jitter={0.3} />
      ))}
      {/* cuirass */}
      <Piece
        d="M -74 -382 Q -88 -310 -64 -240 L 64 -240 Q 88 -310 74 -382 Q 0 -398 -74 -382 Z"
        fill={SPARTA.bronze}
        seed={s + 20}
      />
      <Piece d="M -52 -344 Q -27 -324 -3 -342 L -3 -334 Q -27 -314 -52 -336 Z" fill={SPARTA.bronzeDark} seed={s + 21} jitter={0.3} />
      <Piece d="M 52 -344 Q 27 -324 3 -342 L 3 -334 Q 27 -314 52 -336 Z" fill={SPARTA.bronzeDark} seed={s + 22} jitter={0.3} />
      <Piece d={rrect(-66, -252, 132, 12, 4)} fill={SPARTA.bronzeDark} seed={s + 23} jitter={0.3} />
      {/* right arm (spear hand) */}
      <Piece d={limb([-70, -368], [-100, -302], 30)} fill={SPARTA.skinShade} seed={s + 24} />
      <Piece d={limb([-100, -302], [-100, -256], 28)} fill={SPARTA.skin} seed={s + 25} />
      <Piece d={ellipse(-100, -252, 17, 15)} fill={SPARTA.skin} seed={s + 26} />
      {/* left arm behind the shield */}
      <Piece d={limb([70, -368], [96, -300], 30)} fill={SPARTA.skinShade} seed={s + 27} />
      {/* head */}
      <Piece d={limb([0, -376], [0, -406], 30)} fill={SPARTA.skinShade} seed={s + 28} />
      {open ? (
        <>
          <FaceFront seed={s + 29} eyes={eyes} />
          <HelmetFront seed={s + 33} king={king} dy={-58} />
        </>
      ) : (
        <HelmetFront seed={s + 33} king={king} />
      )}
      {/* cloak pins */}
      <Piece d={ellipse(-62, -376, 10, 10)} fill={SPARTA.bronzeLight} seed={s + 45} jitter={0.2} />
      <Piece d={ellipse(62, -376, 10, 10)} fill={SPARTA.bronzeLight} seed={s + 46} jitter={0.2} />
      {shield ? <Shield cx={48} cy={-282} r={126} seed={s + 50} /> : null}
    </g>
  );
};

/**
 * A hoplite in profile, facing right. `thrust` pushes the spear forward, `step` swings the
 * legs for walking, `spearUp` holds the spear upright, `inspect` lifts the shield to look at it.
 */
export const HopliteSide: React.FC<{
  readonly thrust?: number;
  readonly step?: number;
  readonly spearUp?: boolean;
  readonly inspect?: number;
  readonly open?: boolean;
  readonly king?: boolean;
  readonly wind?: number;
  readonly seed?: number;
  readonly cloak?: string;
}> = ({ thrust = 0, step = 0, spearUp = false, inspect = 0, open = false, king = false, wind = 1, seed = 1, cloak = SPARTA.red }) => {
  const f = useStepTime();
  const s = seed * 40 + 7;
  const fl = (Math.sin(f * 3.3 + seed) * 16 + Math.sin(f * 5.7 + seed) * 6) * wind;
  const swing = Math.sin(step * Math.PI * 2) * 34;
  const lift = Math.max(0, Math.cos(step * Math.PI * 2)) * 8;
  const back: P = [-24 - swing, -12];
  const front: P = [30 + swing, -12 - lift];
  const sx = 62;
  const sy = -282 - inspect * 60;
  const tilt = inspect * -14;
  const hx = 40 + thrust * 70;
  return (
    <g>
      {/* cloak flowing back */}
      <Piece d={`M -22 -380 C -50 -300 ${-92 + fl * 0.4} -160 ${-126 + fl} -30 L -10 -26 Q -12 -200 18 -380 Z`} fill={cloak} seed={s} />
      {/* spear */}
      {spearUp ? (
        <g>
          <Piece d={rrect(-74, -720, 8, 740, 3)} fill={SPARTA.wood} seed={s + 1} jitter={0.3} />
          <Piece d="M -70 -796 L -57 -734 L -70 -716 L -83 -734 Z" fill={SPARTA.bronzeLight} seed={s + 2} jitter={0.3} />
        </g>
      ) : (
        <g transform={`translate(${thrust * 70} ${thrust * 8}) rotate(14 ${hx - thrust * 70} -420)`}>
          <Piece d={rrect(-170, -424, 420, 8, 3)} fill={SPARTA.wood} seed={s + 1} jitter={0.3} />
          <Piece d="M 316 -420 L 254 -407 L 236 -420 L 254 -433 Z" fill={SPARTA.bronzeLight} seed={s + 2} jitter={0.3} />
        </g>
      )}
      {/* legs */}
      <Piece d={limb([-6, -205], back, 32)} fill={SPARTA.skinShade} seed={s + 3} />
      <Piece d={limb([8, -205], front, 32)} fill={SPARTA.skin} seed={s + 4} />
      <Piece d={limb([(-6 + back[0]) / 2 + back[0] * 0.15, -108], [back[0], -24], 30)} fill={SPARTA.bronzeDark} seed={s + 5} />
      <Piece d={limb([(8 + front[0]) / 2 + front[0] * 0.15, -108 - lift / 2], [front[0], -24 - lift], 30)} fill={SPARTA.bronze} seed={s + 6} />
      <Piece d={ellipse(back[0] + 8, -6, 22, 8)} fill={SPARTA.leather} seed={s + 7} />
      <Piece d={ellipse(front[0] + 8, -6 - lift, 22, 8)} fill={SPARTA.leather} seed={s + 8} />
      {/* skirt */}
      <Piece d="M -38 -244 L 42 -244 L 52 -176 L -46 -176 Z" fill={SPARTA.redDark} seed={s + 9} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Piece key={i} d={rrect(-36 + i * 16, -244, 14, 52, 4)} fill={SPARTA.leather} seed={s + 10 + i} jitter={0.3} />
      ))}
      {/* cuirass */}
      <Piece d="M -34 -386 Q -50 -310 -38 -240 L 42 -240 Q 58 -300 38 -386 Q 0 -396 -34 -386 Z" fill={SPARTA.bronze} seed={s + 20} />
      <Piece d={rrect(-40, -252, 84, 12, 4)} fill={SPARTA.bronzeDark} seed={s + 21} jitter={0.3} />
      {/* spear arm */}
      {spearUp ? (
        <Piece d={limb([-10, -370], [-70, -290], 28)} fill={SPARTA.skinShade} seed={s + 22} />
      ) : (
        <>
          <Piece d={limb([-10, -372], [-30 + thrust * 30, -440], 28)} fill={SPARTA.skinShade} seed={s + 22} />
          <Piece d={limb([-30 + thrust * 30, -440], [hx, -428], 26)} fill={SPARTA.skin} seed={s + 23} />
        </>
      )}
      {/* head */}
      <Piece d={limb([4, -380], [8, -410], 30)} fill={SPARTA.skinShade} seed={s + 24} />
      {open ? (
        <g transform={`rotate(${inspect * 12} 8 -440)`}>
          {/* face in profile */}
          <Piece d="M -30 -440 Q -32 -488 6 -490 Q 40 -488 42 -452 L 50 -436 L 40 -430 Q 42 -400 22 -392 Q -18 -388 -30 -420 Z" fill={SPARTA.skin} seed={s + 25} jitter={0.3} />
          <Piece d="M -6 -436 Q 8 -420 36 -426 Q 44 -400 24 -386 Q -4 -380 -20 -400 Q -14 -420 -6 -436 Z" fill={SPARTA.hair} seed={s + 26} jitter={0.3} />
          <ellipse cx={28} cy={-458} rx={5} ry={3.5} fill="#24150c" />
          <path d="M 18 -470 L 38 -468" stroke={SPARTA.hair} strokeWidth={5} strokeLinecap="round" />
          <g transform="translate(-6 -50)">
            <HelmetSide seed={s + 30} king={king} />
          </g>
        </g>
      ) : (
        <HelmetSide seed={s + 30} king={king} />
      )}
      {/* shield, three-quarter view */}
      <g transform={`rotate(${tilt} ${sx} ${sy})`}>
        <Shield cx={sx} cy={sy} r={122} rx={70} seed={s + 50} />
      </g>
    </g>
  );
};

const HelmetSide: React.FC<{ seed: number; king?: boolean }> = ({ seed, king }) => (
  <g>
    <Piece d="M 34 -500 Q 14 -592 -64 -566 Q -92 -546 -86 -500 Q -44 -540 2 -500 Z" fill={king ? "#c8321f" : SPARTA.crest} seed={seed} jitter={0.5} />
    <Piece d="M 22 -508 Q 6 -572 -56 -552 Q -40 -548 -26 -530 Z" fill={king ? SPARTA.bronzeLight : SPARTA.crestDark} seed={seed + 1} jitter={0.5} />
    <Piece
      d="M -42 -440 Q -40 -508 6 -510 Q 50 -508 50 -452 L 54 -404 Q 46 -394 32 -398 L 30 -430 L 20 -440 L -10 -446 Q -16 -420 -30 -404 L -42 -406 Z"
      fill={SPARTA.bronze}
      seed={seed + 2}
      jitter={0.4}
    />
    <Piece d="M 16 -452 L 50 -454 L 50 -444 L 18 -442 Z" fill="#20140c" seed={seed + 3} jitter={0.3} />
    <Piece d="M -42 -470 Q 4 -486 50 -470 L 50 -462 Q 4 -478 -42 -462 Z" fill={SPARTA.bronzeDark} seed={seed + 4} jitter={0.3} />
  </g>
);

/** A Persian soldier in profile, facing left: soft cap, long tunic, wicker shield, spear. */
export const Persian: React.FC<{
  readonly thrust?: number;
  readonly step?: number;
  readonly seed?: number;
  readonly tunic?: string;
}> = ({ thrust = 0, step = 0, seed = 1, tunic = PERSIA.indigo }) => {
  const s = seed * 37 + 900;
  const swing = Math.sin(step * Math.PI * 2) * 30;
  return (
    <g>
      <g transform={`translate(${-thrust * 70} ${thrust * 6}) rotate(-10 -30 -400)`}>
        <Piece d={rrect(-250, -404, 380, 7, 3)} fill={SPARTA.wood} seed={s} jitter={0.3} />
        <Piece d="M -300 -400 L -246 -411 L -232 -400 L -246 -389 Z" fill="#9a9a8a" seed={s + 1} jitter={0.3} />
      </g>
      <Piece d={limb([8, -200], [26 - swing, -12], 30)} fill={PERSIA.saffron} seed={s + 2} />
      <Piece d={limb([-8, -200], [-28 + swing, -12], 30)} fill={PERSIA.saffron} seed={s + 3} />
      <Piece d="M -44 -382 L 40 -382 Q 56 -260 66 -150 L -62 -150 Q -52 -260 -44 -382 Z" fill={tunic} seed={s + 4} />
      <Piece d={rrect(-62, -162, 128, 12, 4)} fill={PERSIA.gold} seed={s + 5} jitter={0.3} />
      <Piece d={rrect(-46, -268, 92, 10, 4)} fill={PERSIA.gold} seed={s + 6} jitter={0.3} />
      <Piece d={limb([0, -370], [-40 - thrust * 40, -404], 26)} fill={tunic} seed={s + 7} />
      <Piece d={ellipse(-4, -432, 33, 38)} fill="#b9764a" seed={s + 8} jitter={0.3} />
      <Piece d="M -36 -430 Q -40 -386 -10 -382 Q 10 -392 6 -418 Z" fill="#1d120b" seed={s + 9} jitter={0.3} />
      <Piece
        d="M -38 -440 Q -46 -500 -10 -514 Q 30 -520 38 -470 L 40 -420 Q 30 -398 18 -400 L 18 -440 Z"
        fill={PERSIA.cream}
        seed={s + 10}
        jitter={0.4}
      />
      <Piece d="M -10 -514 Q -42 -540 -58 -526 Q -32 -520 -26 -504 Z" fill={PERSIA.cream} seed={s + 11} jitter={0.4} />
      <Piece d={rrect(-112, -392, 44, 250, 12)} fill={PERSIA.wicker} seed={s + 12} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Piece key={i} d={rrect(-110, -370 + i * 48, 40, 6, 3)} fill="#7d6538" seed={s + 13 + i} jitter={0.2} />
      ))}
    </g>
  );
};

/** Ephialtes: a man in a dark hooded cloak, walking right; `point` raises his arm ahead. */
export const Ephialtes: React.FC<{ readonly step?: number; readonly point?: number; readonly look?: number; readonly seed?: number }> = ({
  step = 0,
  point = 0,
  look = 0,
  seed = 1,
}) => {
  const s = seed * 31 + 700;
  const swing = Math.sin(step * Math.PI * 2) * 22;
  const hand: P = [40 + point * 80, -330 - point * 70];
  return (
    <g>
      <Piece d={limb([-10, -150], [-20 - swing, -10], 26)} fill="#2a211d" seed={s} />
      <Piece d={limb([10, -150], [24 + swing, -10], 26)} fill="#2a211d" seed={s + 1} />
      <Piece d={`M -52 -420 Q -84 -230 ${-98 - swing * 0.3} -60 L ${92 + swing * 0.3} -60 Q 70 -230 46 -420 Z`} fill="#3b2f2a" seed={s + 2} />
      <Piece d={`M -30 -400 Q -50 -250 -60 -80 L -20 -80 Q -20 -250 0 -400 Z`} fill="#2e2420" seed={s + 3} jitter={0.4} />
      <Piece d={limb([24, -370], hand, 26)} fill="#3b2f2a" seed={s + 4} />
      <Piece d={ellipse(hand[0] + 8, hand[1] - 2, 13, 11)} fill="#b77a52" seed={s + 5} jitter={0.3} />
      <Piece d={limb([hand[0] + 12, hand[1] - 4], [hand[0] + 34, hand[1] - 12], 8)} fill="#b77a52" seed={s + 6} jitter={0.3} />
      <g transform={`rotate(${look * -10} 0 -440)`}>
        <Piece d="M -48 -420 Q -54 -506 2 -514 Q 56 -506 56 -440 Q 46 -398 12 -404 Z" fill="#2b221e" seed={s + 7} jitter={0.4} />
        <Piece d={ellipse(26, -452, 17, 24)} fill="#b77a52" seed={s + 8} jitter={0.3} />
        <ellipse cx={34} cy={-458} rx={3.5} ry={2.5} fill="#1a0f08" />
        <Piece d="M 12 -440 Q 28 -424 42 -436 Q 40 -416 24 -414 Z" fill="#1c140f" seed={s + 9} jitter={0.3} />
      </g>
    </g>
  );
};

/**
 * Leonidas, close up: calm eyes, a neat beard, the bronze helmet pushed back on his head
 * with its red crest, the red cloak over his shoulders. Head centre at the origin.
 */
export const LeonidasPortrait: React.FC<{
  readonly gaze?: "front" | "right" | "left" | "down";
  readonly blink?: boolean;
  readonly wind?: number;
  readonly seed?: number;
}> = ({ gaze = "front", blink = false, wind = 1, seed = 1 }) => {
  const f = useStepTime();
  const s = seed * 50 + 400;
  const gx = gaze === "right" ? 7 : gaze === "left" ? -7 : 0;
  const gy = gaze === "down" ? 5 : 0;
  const crestSway = Math.sin(f * 2.4) * 6 * wind;
  const breath = Math.sin(f * 1.6) * 3;
  return (
    <g>
      {/* shoulders: cloak and cuirass */}
      <g transform={`translate(0 ${breath})`}>
        <Paper d="M -380 1100 L -366 470 Q -350 270 -170 196 L 170 196 Q 350 270 366 470 L 380 1100 Z" fill={SPARTA.red} seed={s} jitter={0.4} />
        <Paper d="M -320 1100 L -300 470 Q -300 330 -190 250 Q -230 400 -226 1100 Z" fill={SPARTA.redDark} seed={s + 1} jitter={0.4} />
        <Paper d="M -156 210 Q 0 262 156 210 L 186 1100 L -186 1100 Z" fill={SPARTA.bronze} seed={s + 2} jitter={0.4} />
        <Paper d="M -170 640 Q 0 676 170 640 L 172 664 Q 0 700 -172 664 Z" fill={SPARTA.bronzeDark} seed={s + 24} jitter={0.3} />
        <Paper d="M -120 330 Q -60 370 -6 334 L -6 350 Q -60 388 -120 346 Z" fill={SPARTA.bronzeDark} seed={s + 3} jitter={0.3} />
        <Paper d="M 120 330 Q 60 370 6 334 L 6 350 Q 60 388 120 346 Z" fill={SPARTA.bronzeDark} seed={s + 4} jitter={0.3} />
        <Paper d={ellipse(-170, 226, 24, 24)} fill={SPARTA.bronzeLight} seed={s + 5} jitter={0.3} />
        <Paper d={ellipse(170, 226, 24, 24)} fill={SPARTA.bronzeLight} seed={s + 6} jitter={0.3} />
      </g>
      {/* neck and ears */}
      <Paper d={rrect(-58, 70, 116, 150, 40)} fill={SPARTA.skinShade} seed={s + 7} jitter={0.3} />
      <Paper d={ellipse(-118, -4, 22, 34)} fill={SPARTA.skinShade} seed={s + 8} jitter={0.3} />
      <Paper d={ellipse(118, -4, 22, 34)} fill={SPARTA.skinShade} seed={s + 9} jitter={0.3} />
      {/* face */}
      <Paper d={ellipse(0, -12, 116, 140)} fill={SPARTA.skin} seed={s + 10} jitter={0.3} />
      <Paper d="M -116 -60 Q -124 -150 -60 -170 Q -100 -120 -104 -40 Z" fill={SPARTA.hair} seed={s + 11} jitter={0.3} />
      <Paper d="M 116 -60 Q 124 -150 60 -170 Q 100 -120 104 -40 Z" fill={SPARTA.hair} seed={s + 12} jitter={0.3} />
      {/* beard and moustache */}
      <Paper
        d="M -114 -14 Q -120 122 -58 172 Q 0 204 58 172 Q 120 122 114 -14 Q 98 58 58 70 Q 0 86 -58 70 Q -98 58 -114 -14 Z"
        fill={SPARTA.hair}
        seed={s + 13}
        jitter={0.3}
      />
      <Paper d="M -60 140 Q 0 170 60 140 Q 30 176 0 180 Q -30 176 -60 140 Z" fill="#4a3424" seed={s + 14} jitter={0.3} />
      <Paper d="M -58 52 Q -30 32 0 46 Q 30 32 58 52 Q 30 52 0 64 Q -30 52 -58 52 Z" fill={SPARTA.hair} seed={s + 15} jitter={0.3} />
      <path d="M -22 80 Q 0 86 22 80" stroke="#5a2e1a" strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* nose */}
      <Paper d="M -8 -40 Q -18 22 -26 34 Q 0 48 26 34 Q 18 22 8 -40 Z" fill={SPARTA.skinShade} seed={s + 16} jitter={0.2} />
      {/* eyes: calm and steady */}
      {[-46, 46].map((x, i) => (
        <g key={i}>
          {blink ? (
            <path d={`M ${x - 22} -30 Q ${x} -22 ${x + 22} -30`} stroke="#2a160c" strokeWidth={5} fill="none" strokeLinecap="round" />
          ) : (
            <>
              <ellipse cx={x} cy={-30} rx={22} ry={11} fill="#f4ead6" />
              <circle cx={x + gx} cy={-29 + gy} r={9} fill="#3a2414" />
              <circle cx={x + gx - 3} cy={-32 + gy} r={2.6} fill="#fff6e6" />
              <path d={`M ${x - 24} -32 Q ${x} -46 ${x + 24} -32 L ${x + 24} -36 Q ${x} -50 ${x - 24} -36 Z`} fill={SPARTA.skinShade} />
            </>
          )}
          <path
            d={i === 0 ? `M ${x - 32} -68 L ${x + 26} -64 L ${x + 26} -53 L ${x - 32} -56 Z` : `M ${x + 32} -68 L ${x - 26} -64 L ${x - 26} -53 L ${x + 32} -56 Z`}
            fill={SPARTA.hair}
          />
        </g>
      ))}
      {/* helmet pushed back on the head, with its crest */}
      <g transform={`translate(${crestSway} 0)`}>
        <Paper d="M -60 -240 Q -160 -280 -156 -372 Q -128 -470 0 -478 Q 128 -470 156 -372 Q 160 -280 60 -240 Z" fill="#c8321f" seed={s + 17} jitter={0.5} />
        <Paper d="M -60 -250 Q -120 -300 -110 -380 Q -80 -440 0 -446 Q -50 -400 -54 -250 Z" fill={SPARTA.crestDark} opacity={0.6} seed={s + 25} jitter={0.4} />
        <Paper d="M -20 -250 Q -26 -440 0 -470 Q 26 -440 20 -250 Z" fill={SPARTA.bronzeLight} seed={s + 18} jitter={0.4} />
      </g>
      <Paper d="M -132 -110 Q -146 -276 0 -286 Q 146 -276 132 -110 Q 66 -136 0 -134 Q -66 -136 -132 -110 Z" fill={SPARTA.bronze} seed={s + 19} jitter={0.4} />
      <Paper d="M -96 -176 Q -62 -190 -22 -178 Q -60 -166 -96 -176 Z" fill="#3a2410" seed={s + 20} jitter={0.3} />
      <Paper d="M 96 -176 Q 62 -190 22 -178 Q 60 -166 96 -176 Z" fill="#3a2410" seed={s + 21} jitter={0.3} />
      <Paper d={rrect(-12, -200, 24, 84, 10)} fill={SPARTA.bronzeLight} seed={s + 22} jitter={0.3} />
      <Paper d="M -132 -214 Q 0 -250 132 -214 L 132 -198 Q 0 -232 -132 -198 Z" fill={SPARTA.bronzeDark} seed={s + 23} jitter={0.3} />
    </g>
  );
};

/* ------------------------------------------------------------ armies far away */

/**
 * A row of tiny marching soldiers, drawn as one paper piece so hundreds stay cheap.
 * Soldiers loop across the row as they march.
 */
export const ArmyRow: React.FC<{
  readonly y: number;
  readonly scale: number;
  readonly gap: number;
  readonly x0?: number;
  readonly x1?: number;
  readonly t: number;
  readonly speed?: number;
  readonly color: string;
  readonly seed?: number;
  readonly kind?: "cut" | "none";
  readonly persian?: boolean;
}> = ({ y, scale, gap, x0 = -300, x1 = 1380, t, speed = 30, color, seed = 1, kind = "cut", persian = true }) => {
  const w = x1 - x0;
  const n = Math.ceil(w / gap);
  const k = Math.floor(t * 10);
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((((i * gap + t * speed + rand(seed + i) * gap * 0.4) % w) + w) % w);
    const bob = (rand(seed + i * 5 + k) - 0.5) * 6 * scale;
    const yy = y + bob + (rand(seed + i * 9) - 0.5) * 10 * scale;
    const s = scale * (0.9 + rand(seed + i * 3) * 0.2);
    // body, head, cap, spear
    parts.push(`M ${x - 13 * s} ${yy} L ${x - 9 * s} ${yy - 52 * s} L ${x + 9 * s} ${yy - 52 * s} L ${x + 13 * s} ${yy} Z`);
    parts.push(ellipse(x, yy - 60 * s, 8 * s, 9 * s));
    parts.push(
      persian
        ? `M ${x - 9 * s} ${yy - 64 * s} Q ${x - 6 * s} ${yy - 84 * s} ${x + 4 * s} ${yy - 86 * s} Q ${x + 10 * s} ${yy - 74 * s} ${x + 9 * s} ${yy - 64 * s} Z`
        : `M ${x - 9 * s} ${yy - 62 * s} L ${x + 9 * s} ${yy - 62 * s} L ${x} ${yy - 82 * s} Z`,
    );
    if (i % 2 === 0) parts.push(rrect(x + 11 * s, yy - 120 * s, 2.6 * s, 112 * s, 1));
  }
  return <Paper d={parts.join(" ")} fill={color} kind={kind} jitter={0} seed={seed} />;
};
