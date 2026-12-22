import React from "react";
import { Easing } from "remotion";
import { bezier, pop, ramp } from "../buku/anim";
import { Far, Near } from "../buku/camera";
import {
  Bubble,
  Butterfly,
  Cloud,
  driftX,
  FarBird,
  Flower,
  flutter,
  jump,
  Ripples,
  Sky,
  Sun,
  Svg,
  talking,
  Tuft,
  Twinkles,
  useUid,
} from "../buku/kit";
import type { SceneProps } from "../buku/types";
import { Bara, baraHump, baraNose } from "./bara";
import { Crab, Fennec, Gull, JumpFish, Lizard, Whale } from "./critters";
import { type Pt, waterPath } from "./geom";
import {
  Footprints,
  HeatShimmer,
  Iceberg,
  Moon,
  Palm,
  Puffs,
  Rock,
  SandSpray,
  Shrub,
  Snowfall,
  Splash,
  ThoughtBubble,
  Zzz,
} from "./nature";
import { Piko } from "./piko";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const deg = (r: number) => (r * 180) / Math.PI;

/** Point and slope angle (degrees) on a cubic curve. */
const onCurve = (c: readonly [number, number][], t: number) => {
  const p = bezier(t, c[0], c[1], c[2], c[3]);
  const q = bezier(Math.min(1, t + 0.01), c[0], c[1], c[2], c[3]);
  const r = bezier(Math.max(0, t - 0.01), c[0], c[1], c[2], c[3]);
  return { x: p.x, y: p.y, a: deg(Math.atan2(q.y - r.y, q.x - r.x)) };
};

/** A slide that runs out on flat ground: the slope at the foot of the curve levels off between u0 and u1. */
const levelling = (c: readonly [number, number][], u: number, u0: number, u1: number) =>
  onCurve(c, 1).a * (1 - ramp(u, u0, u1));

/** A jump along an arc from a to b between frames start and start + len (k = 0..1). */
const arc = (a: Pt, b: Pt, height: number, f: number, start: number, len: number) => {
  const k = clamp01((f - start) / len);
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) - 4 * height * k * (1 - k), k };
};

/** Piko riding on Bara's hump, bouncing a moment after each step. */
const riding = (x: number, y: number, s: number, f: number, walk: number, seed: number) => {
  const h = baraHump(x, y, s, f, { walk, seed });
  const ph = f * walk + seed * 0.7;
  return { x: h.x, y: h.y + 6 * s, lift: walk > 0 ? 5 * Math.max(0, Math.sin(2 * ph - 1)) : 0 };
};

// ======================================================================== cover

export const CoverScene: React.FC<{ readonly f: number }> = ({ f }) => {
  const ride = riding(380, 584, 0.8, f, 0, 3);
  return (
    <Svg w={800}>
      <Sky w={800} stops={["#8fd0ec", "#cdeaf2", "#ffe6bd"]} />
      <Far>
        <Sun x={690} y={262} f={f} r={34} color="#ffe07a" />
        <Cloud x={driftX(100, f, 0.2, 1000)} y={250} s={0.45} />
        <path d="M -60 470 C 120 400 260 410 380 452 C 500 404 680 384 860 430 L 860 700 L -60 700 Z" fill="#f2cf98" />
      </Far>
      <path d="M -60 520 C 150 476 380 482 520 502 C 640 484 760 476 860 494 L 860 700 L -60 700 Z" fill="#e9b979" />
      <HeatShimmer f={f} area={[40, 440, 760, 520]} n={4} />
      <Palm x={700} y={566} f={f} s={0.72} lean={-24} seed={2} />
      <path d="M -60 560 C 200 544 500 548 860 562 L 860 700 L -60 700 Z" fill="#f4d29a" />
      <Footprints pts={Array.from({ length: 6 }, (_, i) => ({ x: 120 - i * 48, y: 596 + (i % 2) * 8 }))} />
      <Bara x={380} y={584} f={f} s={0.8} seed={3} gaze={{ x: 0.4, y: 0.2 }} />
      <Piko x={ride.x} y={ride.y} f={f} s={0.56} wave={1} gaze={{ x: 0.2, y: 0.3 }} shadow={false} seed={2} />
      <Near>
        <Shrub x={70} y={612} f={f} s={0.9} />
        <Rock x={620} y={618} s={0.5} />
      </Near>
    </Svg>
  );
};

// ======================================================================== s1 ice

const MOUND: [number, number][] = [
  [210, 340],
  [330, 350],
  [460, 520],
  [650, 556],
];

export const IceScene: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const s0 = cue(10) - 6;
  const slideT = (fr: number) => ramp(fr, s0 + 8, s0 + 92, Easing.inOut(Easing.quad));
  const slidePos = (fr: number) => {
    const u = slideT(fr);
    if (u < 0.6) return onCurve(MOUND, u / 0.6);
    return { x: lerp(650, 930, (u - 0.6) / 0.4), y: 556, a: levelling(MOUND, u, 0.6, 0.72) };
  };
  const standUp = s0 + 100;
  const walkTo = ramp(f, standUp + 14, standUp + 54);
  let piko: React.ReactNode;
  if (f < s0) {
    const hop = jump(f, cue(8) - 4, 34, 18);
    piko = (
      <Piko
        x={210}
        y={340}
        f={f}
        s={0.8}
        wave={ramp(f, cue(1) - 8, cue(1) + 2) * (1 - ramp(f, cue(3), cue(4)))}
        mood={f > cue(7) ? "squint" : "happy"}
        gaze={f < cue(4) ? { x: 0.1, y: 0.2 } : undefined}
        lift={hop.lift}
        squash={hop.squash}
        flap={f > cue(7) && f < cue(10) ? 0.6 : 0}
        seed={2}
      />
    );
  } else if (f < standUp) {
    const sp = slidePos(f);
    const flop = jump(f, s0, 26, 10);
    const lie = ramp(f, s0, s0 + 10);
    piko = <Piko x={sp.x} y={sp.y} f={f} s={0.8} lie={lie} lean={sp.a * lie} lift={flop.lift} mood="squint" flap={0.6 - 0.3 * lie} seed={2} />;
  } else {
    const up = jump(f, standUp, 30, 14);
    const looking = f > cue(14);
    piko = (
      <Piko
        x={lerp(930, 1010, walkTo)}
        y={556}
        f={f}
        s={0.8}
        lie={1 - ramp(f, standUp, standUp + 10)}
        lift={up.lift}
        squash={up.squash}
        waddle={walkTo > 0 && walkTo < 1 ? 0.3 : 0}
        gaze={looking ? { x: 1, y: -0.5 } : undefined}
        flap={f > cue(16) ? 0.55 * (1 - ramp(f, cue(18) + 20, cue(18) + 40)) : 0.3 * (1 - ramp(f, standUp, standUp + 12))}
        mood={f > cue(16) ? "squint" : "happy"}
        seed={2}
      />
    );
  }
  const cheer = f > cue(11) - 4 && f < cue(12) + 10;
  return (
    <Svg>
      <Sky stops={["#9fd3f0", "#d6eef8", "#fbe9e4"]} />
      <Far>
        <Sun x={1360} y={150} f={f} r={42} color="#fff1b8" glow="rgba(255,240,200,0.4)" />
        <Cloud x={driftX(620, f, 0.18)} y={120} s={0.5} opacity={0.9} />
        <Cloud x={driftX(1000, f, 0.12)} y={200} s={0.35} opacity={0.85} />
        <path d="M -100 360 L -40 300 L 30 330 L 110 262 L 190 320 L 260 290 L 340 340 L 420 300 L 520 350 L 600 320 L 700 360 Z" fill="#e3f1fa" stroke="#a9cbe3" strokeWidth={3} strokeLinejoin="round" />
        <path d="M 110 262 L 130 320 L 190 320 Z M 420 300 L 430 340 L 520 350 Z" fill="#c4def0" />
        <rect x={-100} y={358} width={1800} height={300} fill="#5aa0d0" />
        <Iceberg x={1380} y={378} s={0.75} f={f} />
        <Iceberg x={1200} y={372} s={0.32} f={f} flip />
      </Far>
      {[0, 1, 2].map((k) => (
        <path key={k} d={waterPath(980, 1700, 400 + k * 60, 4, 180, f / 14 + k, 412 + k * 60)} fill="rgba(255,255,255,0.12)" />
      ))}
      <JumpFish x={1150} y={430} f={f} start={150} s={0.55} color="#9ec7e6" />
      <JumpFish x={1330} y={480} f={f} start={cue(15)} s={0.6} dist={-110} color="#f4a259" />
      {/* the ice shelf, its edge, and the snow mound Piko slides down */}
      <path d="M -100 420 L 960 432 C 1040 440 1078 470 1066 506 C 1056 538 1092 580 1120 640 L -100 640 Z" fill="#eef7fd" />
      <path d="M 1066 506 C 1056 538 1092 580 1120 640 L 1060 640 C 1040 590 1020 540 1040 500 Z" fill="#bcdaef" />
      <path d="M -100 420 L 960 432 C 1040 440 1078 470 1066 506" fill="none" stroke="#b6d4ea" strokeWidth={3} />
      <Piko x={730} y={468} f={f} s={0.46} scarf="#4f86c6" waddle={0.2} flap={cheer ? 0.8 : 0} seed={5} shadow />
      <Piko x={800} y={474} f={f} s={0.5} scarf="#5aa864" flap={cheer ? 0.8 : 0} mood={cheer ? "squint" : "happy"} seed={7} />
      <Piko x={770} y={482} f={f} s={0.34} scarf="#f2b84b" lift={cheer ? jump(f, cue(11), 24, 14).lift : 0} seed={9} />
      <path d="M -100 640 L -100 372 C 0 352 130 336 210 340 C 330 350 460 520 650 556 C 690 562 730 564 780 564 L 780 640 Z" fill="#eef7fd" />
      <path d="M -100 384 C 0 364 130 350 210 354 C 320 364 440 520 620 560" stroke="#dbeaf6" strokeWidth={16} fill="none" strokeLinecap="round" opacity={0.7} />
      <path d="M -100 372 C 0 352 130 336 210 340 C 330 350 460 520 650 556 C 690 562 730 564 780 564" stroke="#b9d6ec" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M -100 368 C 0 349 130 333 210 337 C 300 344 380 400 440 450" stroke="#ffffff" strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M 40 470 C 120 462 200 470 270 486 M 90 560 C 190 552 300 560 400 582" stroke="#d7e9f5" strokeWidth={4} fill="none" strokeLinecap="round" />
      <Twinkles f={f} n={10} area={[40, 440, 1000, 600]} seed={4} color="#ffffff" size={0.8} />
      <SandSpray f={f} at={(fr) => slidePos(fr)} from={s0 + 10} to={s0 + 86} color="#ffffff" />
      {piko}
      <Snowfall f={f} n={46} area={[-60, -40, 1660, 640]} seed={1} opacity={0.85} />
    </Svg>
  );
};

// ======================================================================== s2 sea

const Floe: React.FC<{ readonly s: number }> = ({ s }) => (
  <g transform={`scale(${s} ${0.85 + 0.15 * s})`}>
    <path d="M -150 -10 L -100 8 L 120 6 L 160 -6 L 156 18 L 110 30 L -96 32 L -148 12 Z" fill="#a9d2ee" stroke="#7fb3d8" strokeWidth={3} strokeLinejoin="round" />
    <path d="M -150 -10 L -122 -30 L -40 -40 L 60 -38 L 140 -26 L 160 -6 L 120 6 L -100 8 Z" fill="#f4fbff" stroke="#8fbadb" strokeWidth={3} strokeLinejoin="round" />
    <path d="M -100 -22 L -20 -30 L 40 -26" stroke="#d3e8f6" strokeWidth={5} fill="none" strokeLinecap="round" />
  </g>
);

export const SeaScene: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const id = useUid();
  const fx = 820;
  const fy = 478;
  const bob = 4 * Math.sin(f / 20);
  const rockA = 2 * Math.sin(f / 27);
  const melt = 1 - 0.12 * ramp(f, cue(15), cue(17)) - 0.16 * pop(f, cue(17) + 2, 200, 14) - 0.16 * pop(f, cue(19) + 2, 200, 14);
  const wake = cue(9) - 3;
  const startle = jump(f, wake, 40, 14);
  const awake = f >= wake;
  const look = f > wake + 14 && f < cue(14) ? Math.sin((f - wake) / 9) : 0.3;
  const worried = f >= cue(14);
  const gull = { x: driftX(-200, f, 3.6, 2100), y: 262 + 12 * Math.sin(f / 25) };
  return (
    <Svg>
      <Sky stops={["#7fc4ea", "#bfe4f4", "#f6efd9"]} />
      <Far>
        <Sun x={1340} y={110} f={f} r={52} color="#ffdb6e" glow="rgba(255,210,110,0.45)" />
        <Cloud x={driftX(580, f, 0.22)} y={140} s={0.55} />
        <Cloud x={driftX(900, f, 0.15)} y={230} s={0.4} opacity={0.9} />
        <path d="M -100 316 L 40 306 L 70 292 L 120 300 L 180 296 L 220 316 Z" fill="#f4fbff" stroke="#a9cbe3" strokeWidth={2} />
      </Far>
      <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4f9dcf" />
        <stop offset="1" stopColor="#2f78b0" />
      </linearGradient>
      <rect x={-100} y={314} width={1800} height={400} fill={`url(#${id}-sea)`} />
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={waterPath(-100, 1700, 345 + k * 55, 3 + k, 150 + k * 30, f / (12 - k) + k * 2, 352 + k * 55)} fill="rgba(255,255,255,0.1)" />
      ))}
      <Gull x={gull.x} y={gull.y} f={f} s={0.6} tilt={4 * Math.sin(f / 25)} />
      <JumpFish x={fx + 190} y={fy + 14} f={f} start={cue(13) - 6} s={0.6} height={70} />
      <JumpFish x={300} y={420} f={f} start={90} s={0.45} dist={-90} color="#9ec7e6" />
      <g transform={`translate(${fx} ${fy + bob}) rotate(${rockA})`}>
        <Floe s={melt} />
        {f > cue(15)
          ? [0, 1, 2, 3].map((k) => {
              const u = ((f + k * 13) % 26) / 26;
              const ex = (k % 2 ? 1 : -1) * (100 + k * 12) * melt;
              return <circle key={k} cx={ex} cy={20 + u * 30} r={3.5} fill="#e6f6ff" opacity={1 - u} />;
            })
          : null}
        {awake ? (
          <Piko
            x={-8}
            y={-30 * melt}
            f={f}
            s={0.72}
            lie={1 - ramp(f, wake, wake + 9)}
            wind={0}
            lift={startle.lift}
            squash={startle.squash}
            mood={worried ? "worried" : "surprised"}
            gaze={{ x: look, y: worried ? 0.3 : -0.1 }}
            flap={f > cue(14) - 4 && f < cue(15) + 10 ? 0.8 : 0}
            sweat={ramp(f, cue(15), cue(16))}
            lean={-2 * Math.sin(f / 13)}
            seed={2}
          />
        ) : (
          <Piko x={-8} y={-30} f={f} s={0.72} pose="slide" mood="sleepy" wind={0} seed={2} />
        )}
      </g>
      {awake ? null : <Zzz f={f} x={fx + 50} y={fy - 70} until={wake - 10} />}
      <clipPath id={`${id}-front`}>
        <rect x={-100} y={fy + 10} width={1800} height={300} />
      </clipPath>
      <path d={waterPath(-100, 1700, fy + 16, 6, 170, f / 9, 700)} fill="rgba(47,120,176,0.55)" />
      <path d={waterPath(-100, 1700, fy + 16, 6, 170, f / 9, fy + 22)} fill="rgba(255,255,255,0.35)" />
      <Near>
        <path d={waterPath(-100, 1700, 590, 7, 210, f / 8 + 1, 700)} fill="rgba(36,98,150,0.6)" />
      </Near>
    </Svg>
  );
};

// ======================================================================== s3 beach

export const BeachScene: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  // Piko is washed up by a wave
  const arrive = arc({ x: 250, y: 470 }, { x: 530, y: 548 }, 60, f, 36, 60);
  const landed = f >= 96;
  const hotFrom = cue(5) - 6;
  const shadeAt = cue(13) - 12;
  const hot = ramp(f, hotFrom, hotFrom + 8) * (1 - ramp(f, shadeAt, shadeAt + 12));
  const hopX = lerp(530, 610, ramp(f, hotFrom, shadeAt, Easing.linear));
  // Bara walks in from the right and stops by Piko
  const barS = 0.82;
  const enter = cue(11) - 70;
  const stopAt = cue(15) + 6;
  const speed = (1800 - 870) / (stopAt - enter);
  const walking = f >= enter && f < stopAt;
  const bx = f < enter ? 1900 : walking ? 1800 - speed * (f - enter) : 870;
  const bend = ramp(f, stopAt - 4, cue(16) - 2);
  const baraTalk = talking(p, 16, 21);
  const pikoTalk = talking(p, 5, 8);
  const happy = f > cue(21);
  const hop2 = jump(f, cue(21) + 4, 24, 14);
  const crabX = lerp(270, 430, ramp(f, 110, 260, Easing.linear));
  return (
    <Svg>
      <Sky stops={["#86c9ec", "#c6e8f4", "#fdf0d0"]} />
      <Far>
        <Sun x={1470} y={150} f={f} r={46} color="#ffe07a" glow="rgba(255,220,120,0.5)" />
        <Cloud x={driftX(640, f, 0.2)} y={130} s={0.5} />
      </Far>
      {/* the land right of the shore: far dunes on the horizon, a dune band, then the beach */}
      <path d="M 720 300 C 780 298 800 296 840 290 C 920 262 980 252 1050 262 C 1140 276 1200 246 1320 240 C 1460 236 1560 262 1700 272 L 1700 700 L 60 700 L 110 640 C 180 560 260 500 360 440 C 460 390 600 340 720 300 Z" fill="#f1cf98" />
      <path d="M 640 480 C 760 400 860 376 960 372 C 1060 368 1150 344 1260 350 C 1400 330 1560 336 1700 346 L 1700 700 L 640 700 Z" fill="#e9bd7f" />
      <Palm x={1420} y={460} f={f} s={0.85} lean={30} seed={1} />
      <Palm x={1545} y={474} f={f} s={0.65} lean={-26} seed={2} />
      {/* beach sand, then the sea washing in and out */}
      <path d="M 100 700 C 300 520 560 440 800 426 C 1000 418 1300 424 1700 434 L 1700 700 Z" fill="#f4d6a0" />
      <path
        d={`M -100 300 L 760 300 C 640 340 ${500 + 14 * Math.sin(f / 18)} 390 ${400 + 16 * Math.sin(f / 18)} 440 C ${300 + 14 * Math.sin(f / 18)} 500 220 560 150 640 L -100 640 Z`}
        fill="#5aa8d6"
      />
      <path
        d={`M 760 300 C 640 340 ${500 + 14 * Math.sin(f / 18)} 390 ${400 + 16 * Math.sin(f / 18)} 440 C ${300 + 14 * Math.sin(f / 18)} 500 220 560 150 640`}
        stroke="#ffffff"
        strokeWidth={9}
        fill="none"
        strokeLinecap="round"
        opacity={0.85}
      />
      {[0, 1].map((k) => (
        <path key={k} d={waterPath(-100, 700, 340 + k * 70, 3, 140, f / 10 + k, 350 + k * 70)} fill="rgba(255,255,255,0.14)" />
      ))}
      <Gull x={driftX(1500, f, -2.4, 2100)} y={318 + 8 * Math.sin(f / 20)} f={f} s={0.55} flip />
      <HeatShimmer f={f} area={[700, 360, 1600, 470]} n={7} />
      <Crab x={crabX} y={600} f={f} s={0.8} walking={f > 110 && f < 260} />
      <Footprints pts={Array.from({ length: 18 }, (_, i) => ({ x: bx + 120 + i * 52, y: 574 + (i % 2) * 8 })).filter((q) => q.x < 1700)} />
      {/* the big shadow reaches Piko first */}
      <ellipse cx={bx - 230} cy={566} rx={250} ry={26} fill="rgba(110,70,30,0.22)" />
      <Bara
        x={bx}
        y={566}
        f={f}
        s={barS}
        flip
        walk={walking ? speed / (27 * barS) : 0}
        neck={34 * bend}
        head={16 * bend}
        talk={baraTalk}
        gaze={f > stopAt ? { x: 0.8, y: 0.8 } : undefined}
        seed={4}
      />
      {landed ? (
        <Piko
          x={hopX}
          y={548}
          f={f}
          s={0.72}
          hot={hot}
          sweat={hot}
          mood={hot > 0.5 ? "worried" : happy ? "squint" : f > shadeAt ? "surprised" : "happy"}
          talk={pikoTalk}
          gaze={f > shadeAt ? { x: 0.9, y: -0.9 } : undefined}
          lift={hop2.lift}
          squash={hop2.squash}
          seed={2}
        />
      ) : (
        <g transform={`rotate(${-360 * arrive.k} ${arrive.x} ${arrive.y - 40})`}>
          <Piko x={arrive.x} y={arrive.y} f={f} s={0.72} mood="surprised" flap={1} shadow={false} seed={2} />
        </g>
      )}
      <Puffs f={f} at={{ x: hopX - 10, y: 548 }} from={hotFrom} to={shadeAt} every={7} dx={0.2} />
      <Bubble x={470} y={400} f={f} show={cue(5) - 3} hide={cue(8) + 16} text="Panas!" color="#d9534f" w={140} />
      <Bubble x={770} y={200} f={f} show={cue(16) - 3} hide={cue(21) + 20} text="Halo!" color="#a0522d" w={130} tail="left" />
      <Near>
        <Shrub x={1300} y={640} f={f} s={1.1} />
        <Rock x={1560} y={640} s={0.7} />
      </Near>
    </Svg>
  );
};

// ======================================================================== s4 desert

/** A repeating strip of dunes scrolling left: offset in px, period in px. */
const duneStrip = (y: number, amp: number, period: number, offset: number) => {
  const o = ((offset % period) + period) % period;
  let d = `M ${-200 - o} 700 L ${-200 - o} ${y}`;
  for (let x = -200 - o; x < 1800; x += period) {
    d += ` C ${x + period * 0.3} ${y - amp} ${x + period * 0.45} ${y - amp} ${x + period * 0.6} ${y - amp * 0.4} S ${x + period * 0.85} ${y} ${x + period} ${y}`;
  }
  return `${d} L 1800 700 Z`;
};

export const DesertScene: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const bx = 900;
  const by = 562;
  const s = 0.85;
  const walk = 0.11;
  const ground = 27 * walk * s;
  const ride = riding(bx, by, s, f, walk, 5);
  const pikoTalk = talking(p, 5, 9);
  const baraTalk = talking(p, 11, 16);
  const asking = f > cue(5) - 6 && f < cue(10);
  const answering = f > cue(11) - 4 && f < cue(17);
  const battery = ramp(f, cue(13), cue(16));
  const lizardX = 2100 - f * (ground * 1.15);
  const prints = Array.from({ length: 22 }, (_, j) => {
    const g = f * ground;
    const x = 800 - j * 44 - (g % 44);
    return { x, y: 574 + ((j + Math.floor(g / 44)) % 2) * 8 };
  });
  return (
    <Svg>
      <Sky stops={["#7fc0e6", "#c3e3f1", "#fbe6b9"]} />
      <Far>
        <Sun x={1420} y={108} f={f} r={50} color="#ffe27a" glow="rgba(255,220,120,0.5)" />
        <Cloud x={driftX(500, f, 0.1)} y={150} s={0.4} opacity={0.85} />
        <path d={duneStrip(330, 70, 700, f * 0.35)} fill="#f3d6a4" />
      </Far>
      <path d={duneStrip(400, 80, 560, f * 1.1 + 200)} fill="#ecc58a" />
      <HeatShimmer f={f} area={[100, 330, 1500, 450]} n={8} />
      <path d="M -100 470 C 300 456 900 462 1700 470 L 1700 700 L -100 700 Z" fill="#f4d39c" />
      {[0, 1, 2, 3].map((k) => {
        const x = ((((1700 + k * 520 - f * ground * 0.8) % 2080) + 2080) % 2080) - 200;
        return <Shrub key={k} x={x} y={492 + (k % 2) * 10} f={f} s={0.7} />;
      })}
      <Footprints pts={prints} />
      <Bara x={bx} y={by} f={f} s={s} walk={walk} talk={baraTalk} mood={f > cue(11) - 4 && f < cue(11) + 10 ? "squint" : "happy"} gaze={answering ? { x: -1, y: -0.7 } : undefined} head={answering ? -12 : 0} wag={answering ? 0.5 : 0} seed={5} />
      <Piko
        x={ride.x}
        y={ride.y}
        f={f}
        s={0.6}
        lift={ride.lift}
        talk={pikoTalk}
        gaze={asking ? { x: -0.2, y: 1 } : answering ? { x: 1, y: 0.4 } : undefined}
        lean={asking ? 10 : 0}
        flap={asking ? 0.25 : f > cue(18) ? 0.3 : 0}
        mood={f > cue(15) ? "squint" : "happy"}
        shadow={false}
        seed={2}
      />
      <ThoughtBubble x={1080} y={150} f={f} show={cue(5) - 2} hide={cue(10) + 6} to={{ x: ride.x + 20, y: ride.y - 90 }}>
        <path d="M -18 -30 C -6 -14 6 0 6 12 C 6 26 -36 26 -36 12 C -36 0 -26 -14 -18 -30 Z" fill="#7cc6fe" stroke="#3b8fd0" strokeWidth={3} transform="translate(-6 0)" />
        <text x={30} y={16} textAnchor="middle" fontFamily="Fredoka" fontWeight={700} fontSize={44} fill="#3b8fd0">
          ?
        </text>
      </ThoughtBubble>
      <ThoughtBubble x={1310} y={170} f={f} show={cue(12) - 3} hide={cue(17) + 12} to={{ x: 1075, y: 290 }}>
        <rect x={-40} y={-26} width={74} height={40} rx={8} fill="#fffdf5" stroke="#5a4a3a" strokeWidth={4} />
        <rect x={34} y={-14} width={8} height={16} rx={2} fill="#5a4a3a" />
        {[0, 1, 2, 3].map((k) => (
          <rect key={k} x={-34 + k * 17} y={-20} width={13} height={28} rx={3} fill="#5cc26b" opacity={clamp01(battery * 4 - k)} />
        ))}
      </ThoughtBubble>
      <Near>
        <g transform={`translate(${lizardX} 0)`}>
          <Rock x={0} y={640} s={0.75} />
          <Lizard x={-4} y={608} f={f} s={0.8} />
        </g>
        {[0, 1].map((k) => {
          const x = ((((300 + k * 1100 - f * ground * 1.15) % 2200) + 2200) % 2200) - 200;
          return <Rock key={k} x={x} y={650} s={0.5 + 0.2 * k} color="#c9a882" />;
        })}
      </Near>
    </Svg>
  );
};

// ======================================================================== s5 oasis

const POOL = "M 540 522 C 556 482 700 462 900 462 C 1100 462 1290 478 1302 514 C 1314 558 1120 592 900 594 C 680 596 524 568 540 522 Z";

export const OasisScene: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const id = useUid();
  const s = 0.8;
  const by = 560;
  const walkRate = 0.12;
  const bx = Math.min(430, -130 + 27 * walkRate * s * f);
  const walking = bx < 430;
  const jumpStart = cue(9) - 26;
  const entry = { x: 760, y: 506 };
  const swimFrom = cue(9) + 14;
  const ride = riding(bx, by, s, f, walking ? walkRate : 0, 6);
  const drink = ramp(f, cue(14) - 6, cue(14) + 14) * (1 - 0.5 * ramp(f, cue(21) + 18, cue(21) + 40));
  const neck = 118 * drink;
  const head = 70 * drink;
  const stretch = 1 + 0.25 * drink;
  const nose = baraNose(bx, by, s, neck, head, false, stretch);
  const gulps = [19, 20, 21].map((w) => cue(w));
  const gulp = gulps.reduce((m, g) => m + Math.max(0, Math.sin((Math.PI * (f - g)) / 10)) * (f > g && f < g + 10 ? 1 : 0), 0);
  // Piko swims back and forth
  const sw = (fr: number) => 920 + 150 * Math.sin((fr - swimFrom) / 48 - Math.PI / 2);
  const swimX = sw(f);
  const dir = sw(f + 0.5) - sw(f - 0.5);
  const face = Math.sin((Math.PI / 2) * Math.max(-1, Math.min(1, dir / 0.4)));
  const happy = f > cue(13) - 6;
  const leap = jump(f, cue(13) - 2, 34, 18);
  let piko: React.ReactNode = null;
  if (f < jumpStart) {
    piko = <Piko x={ride.x} y={ride.y} f={f} s={0.6} lift={ride.lift} shadow={false} gaze={f > cue(4) ? { x: 1, y: 0.6 } : undefined} flap={f > cue(5) ? 0.4 : 0} seed={2} />;
  } else if (f < jumpStart + 26) {
    const a = arc({ x: ride.x, y: ride.y }, entry, 90, f, jumpStart, 26);
    const crouch = jump(f, jumpStart - 4, 0, 4);
    piko = (
      <g transform={`rotate(${100 * Easing.in(Easing.quad)(a.k)} ${a.x} ${a.y - 40})`}>
        <Piko x={a.x} y={a.y} f={f} s={0.6} squash={crouch.squash} mood="squint" flap={0.7} shadow={false} seed={2} />
      </g>
    );
  } else if (f >= swimFrom) {
    // he comes up out of the water: what is still below the surface stays hidden
    piko = (
      <g clipPath={f < swimFrom + 30 ? `url(#${id}-above)` : undefined}>
        <clipPath id={`${id}-above`}>
          <rect x={0} y={0} width={1600} height={526} />
        </clipPath>
        <Piko x={swimX} y={510 + 46 * (1 - pop(f, swimFrom, 150, 13))} f={f} s={0.6} pose="slide" face={face} mood={happy ? "squint" : "happy"} flap={1} wind={0.3} lift={leap.lift} shadow={false} seed={2} />
      </g>
    );
  }
  return (
    <Svg>
      <Sky stops={["#86c8ea", "#c8e8f3", "#fbe8c0"]} />
      <Far>
        <Sun x={1450} y={110} f={f} r={44} color="#ffe07a" />
        <Cloud x={driftX(790, f, 0.16)} y={150} s={0.5} />
        <path d="M -100 400 C 200 330 400 340 600 380 C 800 330 1100 320 1300 360 C 1450 330 1600 330 1700 350 L 1700 700 L -100 700 Z" fill="#f2d3a0" />
      </Far>
      <FarBird x={driftX(300, f, 1.3)} y={240} f={f} s={0.8} />
      <FarBird x={driftX(340, f, 1.3) + 10} y={256} f={f + 9} s={0.6} />
      <path d="M -100 470 C 200 450 500 446 800 450 C 1100 440 1400 446 1700 460 L 1700 700 L -100 700 Z" fill="#efcd93" />
      <path d="M 480 520 C 480 450 720 424 900 426 C 1100 426 1360 440 1370 506 C 1380 590 1150 630 900 632 C 650 634 480 600 480 520 Z" fill="#8ccf6e" />
      <Palm x={1000} y={452} f={f} s={0.82} lean={40} seed={1} />
      <Palm x={1190} y={460} f={f} s={1} lean={-34} seed={2} />
      <Palm x={1420} y={470} f={f} s={0.78} lean={24} seed={3} />
      <clipPath id={`${id}-pool`}>
        <path d={POOL} />
      </clipPath>
      <path d={POOL} fill="#3fa9c9" />
      <g clipPath={`url(#${id}-pool)`}>
        <ellipse cx={1050} cy={470} rx={260} ry={22} fill="#2a8db0" opacity={0.6} />
        {[0, 1, 2].map((k) => (
          <path key={k} d={waterPath(520, 1320, 490 + k * 30, 2.5, 90, f / 8 + k * 2, 494 + k * 30)} fill="rgba(255,255,255,0.22)" />
        ))}
        {f >= swimFrom ? <Ripples x={swimX} y={514} f={f} color="rgba(255,255,255,0.8)" /> : null}
        {drink > 0.8 ? <Ripples x={nose.x} y={nose.y + 6} f={f} offset={30} color="rgba(255,255,255,0.8)" /> : null}
        {gulps.map((g) => (f > g && f < g + 40 ? <ellipse key={g} cx={nose.x} cy={nose.y + 6} rx={6 + (f - g) * 1.8} ry={2 + (f - g) * 0.4} fill="none" stroke="#fff" strokeWidth={3} opacity={1 - (f - g) / 40} /> : null))}
      </g>
      <path d={POOL} fill="none" stroke="#2c8aa8" strokeWidth={4} />
      <Bara x={bx} y={by} f={f} s={s} walk={walking ? walkRate : 0} neck={neck} head={head - 6 * gulp} stretch={stretch} mood={gulp > 0.2 || f > cue(21) + 10 ? "squint" : "happy"} chew={drink < 0.1} seed={6} />
      {piko}
      {f >= swimFrom ? (
        <g clipPath={`url(#${id}-pool)`}>
          <rect x={swimX - 90} y={512} width={180} height={40} fill="#3fa9c9" opacity={0.72} />
        </g>
      ) : null}
      <Splash f={f} x={entry.x} y={entry.y} at={jumpStart + 26} s={1.1} />
      <Splash f={f} x={swimX} y={512} at={cue(13) + 14} s={0.6} />
      <Butterfly x={1330 + flutter(f, 4).x} y={420 + flutter(f, 4).y} f={f} s={0.8} color="#ff8fa3" />
      <Near>
        <Tuft x={520} y={600} f={f} s={1.2} color="#5f9e4b" seed={1} />
        <Tuft x={1300} y={590} f={f} s={1.1} color="#5f9e4b" seed={2} />
        <Tuft x={600} y={624} f={f} s={1} color="#4f8e3b" seed={3} />
        <Flower x={1360} y={606} f={f} color="#f7a6b8" seed={1} />
        <Flower x={480} y={612} f={f} color="#ffd166" s={0.9} seed={2} />
        <Palm x={110} y={640} f={f} s={0.62} lean={20} dates={false} seed={4} />
      </Near>
    </Svg>
  );
};

// ======================================================================== s6 night dune

const SLOPE: [number, number][] = [
  [330, 296],
  [440, 296],
  [700, 424],
  [1080, 548],
];

export const NightScene: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const id = useUid();
  const pStart = cue(11) - 4;
  const pT = (fr: number) => ramp(fr, pStart, cue(15) + 10, Easing.inOut(Easing.quad));
  const pikoAt = (fr: number) => {
    const u = pT(fr);
    if (u < 0.85) return onCurve(SLOPE, 0.3 + (0.7 * u) / 0.85);
    return { x: lerp(1080, 1380, (u - 0.85) / 0.15), y: 550, a: levelling(SLOPE, u, 0.85, 0.93) };
  };
  const couch = ramp(f, cue(17) - 24, cue(17) - 6, Easing.out(Easing.back(1.4)));
  const bStart = cue(17) - 6;
  const bT = (fr: number) => ramp(fr, bStart, cue(18) + 16, Easing.inOut(Easing.quad));
  const baraAt = (fr: number) => {
    const u = bT(fr);
    if (u < 0.9) return onCurve(SLOPE, 0.02 + (0.98 * u) / 0.9);
    return { x: 1080, y: 550, a: levelling(SLOPE, u, 0.9, 1) };
  };
  const bp = f < bStart ? onCurve(SLOPE, 0.02) : baraAt(f);
  const pp = f < pStart ? onCurve(SLOPE, 0.3) : pikoAt(f);
  // Piko flops onto the belly, and at the foot of the dune stands up and turns around to watch Bara
  const pStop = cue(15) + 10;
  const waiting = f > pStop + 12;
  const lie = ramp(f, pStart - 3, pStart + 8) * (1 - ramp(f, pStop, pStop + 10));
  const face = Math.cos(Math.PI * ramp(f, pStop + 11, pStop + 20, Easing.inOut(Easing.sin)));
  const flop = jump(f, pStart - 3, 22, 11);
  const getUp = jump(f, pStop, 26, 12);
  const turnHop = jump(f, pStop + 12, 12, 9);
  const laughing = f > cue(18) + 10;
  const hops = jump(f, cue(7) - 2, 30, 14);
  const hops2 = jump(f, cue(9) - 2, 30, 14);
  const laughHop = laughing ? jump(f, cue(18) + 14 + 18 * Math.floor((f - cue(18) - 14) / 18), 14, 14) : { lift: 0, squash: 1 };
  const nose = baraNose(bp.x, bp.y, 0.75, 0, 0);
  const shooting = ramp(f, cue(9), cue(9) + 24, Easing.linear);
  return (
    <Svg>
      <Sky stops={["#152346", "#2c3f78", "#5b5d9c"]} />
      <Far>
        <Twinkles f={f} n={46} area={[0, 0, 1600, 320]} seed={7} color="#fff7cf" />
        <Moon x={1480} y={352} f={f} r={44} />
        {shooting > 0 && shooting < 1 ? (
          <path
            d={`M ${200 + 600 * shooting} ${60 + 90 * shooting} l -90 -14`}
            stroke="#fff7cf"
            strokeWidth={4}
            strokeLinecap="round"
            opacity={Math.sin(Math.PI * shooting)}
          />
        ) : null}
        <path d={duneStrip(420, 70, 640, 120)} fill="#3e3f72" />
      </Far>
      <path d="M -100 470 C 300 430 700 440 1100 470 C 1300 450 1500 440 1700 450 L 1700 700 L -100 700 Z" fill="#5b5287" />
      <Fennec x={150} y={344} f={f} s={0.7} peek={ramp(f, cue(17) + 6, cue(17) + 24)} />
      {/* the big dune: crest on the left, a long slope down to the right */}
      <linearGradient id={`${id}-dune`} x1="0" y1="0" x2="0.35" y2="1">
        <stop offset="0" stopColor="#b29bb0" />
        <stop offset="1" stopColor="#7f6d8a" />
      </linearGradient>
      <path d="M -100 640 L -100 430 C 60 380 220 300 330 296 C 440 296 700 424 1080 548 C 1150 556 1700 552 1700 552 L 1700 640 Z" fill={`url(#${id}-dune)`} />
      <path d="M 480 400 q 50 -6 96 12 M 640 470 q 60 -8 120 14 M 260 420 q 50 -10 100 4 M 860 530 q 70 -6 130 10 M 120 500 q 60 -12 120 2" stroke="#c3afc0" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.55} />
      <path d="M -100 430 C 60 380 220 300 330 296 C 440 296 700 424 1080 548" fill="none" stroke="#d3c1cf" strokeWidth={4} />
      <SandSpray f={f} at={(fr) => pikoAt(fr)} from={pStart + 4} to={cue(15) + 6} color="#cdb8c6" seed={2} />
      <SandSpray f={f} at={(fr) => baraAt(fr)} from={bStart + 2} to={cue(18) + 12} color="#cdb8c6" seed={5} />
      <Puffs f={f} at={nose} from={cue(6) - 4} to={cue(6) + 50} every={12} dx={0.9} color="rgba(255,255,255,0.8)" size={0.9} />
      <Bara
        x={bp.x}
        y={bp.y}
        f={f}
        s={0.75}
        couch={couch}
        tilt={bp.a}
        mood={laughing ? "squint" : f > cue(17) - 6 && f < cue(18) ? "surprised" : "happy"}
        wag={laughing ? 1 : 0}
        gaze={f < bStart ? { x: 1, y: 0.6 } : undefined}
        seed={7}
      />
      <Piko
        x={pp.x}
        y={pp.y}
        f={f}
        s={0.66}
        lie={lie}
        lean={pp.a * lie}
        mood={f > cue(7) - 4 ? "squint" : "happy"}
        lift={hops.lift + hops2.lift + laughHop.lift + flop.lift + getUp.lift + turnHop.lift}
        squash={hops.squash * hops2.squash * laughHop.squash}
        face={face}
        flap={(f > cue(7) - 4 && f < cue(10)) || laughing ? 0.7 : 0}
        gaze={waiting && !laughing ? { x: 1, y: -0.5 } : undefined}
        seed={2}
      />
    </Svg>
  );
};

// ======================================================================== s7 farewell

export const FarewellScene: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const rise = pop(f, cue(2) - 14, 90, 12);
  const leave = ramp(f, cue(21) - 4, cue(21) + 110, Easing.inOut(Easing.quad));
  const wx = 900 + 560 * leave;
  const wy = 500 + 160 * (1 - Math.min(1, rise)) - 46 * leave;
  const ws = 0.75 - 0.24 * leave;
  const back = { x: wx - 10 * ws, y: wy - 114 * ws + 4 * Math.sin(f / 22 + 3) * ws };
  const hopStart = cue(7) - 6;
  const onWhale = f >= hopStart + 28;
  const hop = arc({ x: 560, y: 588 }, back, 150, f, hopStart, 28);
  const land = jump(f, hopStart + 28, 0, 6);
  const baraTalk = talking(p, 10, 14);
  const pikoTalk = talking(p, 16, 19);
  const lookUp = ramp(f, cue(10) - 4, cue(12)) * (1 - ramp(f, cue(15) + 10, cue(16) + 10));
  const moonGlow = 0.35 + 0.65 * ramp(f, cue(12), cue(13) + 10);
  const waving = ramp(f, cue(16) - 8, cue(16));
  // two gulls circling over the sea, away from Bara and the text
  const gull = (cx: number, r: number, period: number, phase: number) => {
    const a = f / period + phase;
    return { x: cx + r * Math.cos(a), y: 262 + 26 * Math.sin(a), left: Math.sin(a) > 0 };
  };
  const gull1 = gull(1120, 250, 70, 0);
  const gull2 = gull(1260, 160, 55, 2.4);
  return (
    <Svg>
      <Sky stops={["#9cc6ea", "#f3cbc8", "#ffdcae"]} />
      <Far>
        <Moon x={760} y={110} f={f} r={34} glow={moonGlow} />
        <Twinkles f={f} n={5} area={[700, 60, 820, 160]} seed={3} color="#fffbe0" size={0.9 * lookUp} />
        <Sun x={1470} y={330} f={f} r={56} color="#ffd27a" glow="rgba(255,200,140,0.5)" />
        <Cloud x={driftX(1000, f, 0.15)} y={210} s={0.45} color="#fff6f0" shade="#f2d9d4" />
        <rect x={-100} y={326} width={1800} height={400} fill="#5d9fcf" />
        <path d={waterPath(-100, 1700, 330, 2, 120, f / 14, 340)} fill="rgba(255,225,190,0.45)" />
      </Far>
      {[0, 1, 2].map((k) => (
        <path key={k} d={waterPath(500, 1700, 380 + k * 70, 3, 150, f / 11 + k, 390 + k * 70)} fill="rgba(255,255,255,0.13)" />
      ))}
      <Gull x={gull1.x} y={gull1.y} f={f} s={0.55} flip={gull1.left} tilt={3 * Math.sin(f / 21)} />
      <Gull x={gull2.x} y={gull2.y} f={f + 11} s={0.42} flip={gull2.left} />
      {rise > 0 ? <Whale x={wx} y={wy} f={f} s={ws} spout={f < cue(15) ? cue(3) - 4 : cue(20) - 4} mood={f > cue(16) ? "squint" : "happy"} /> : null}
      {onWhale ? (
        <Piko
          x={back.x}
          y={back.y}
          f={f}
          s={(0.6 * ws) / 0.75}
          flip
          talk={pikoTalk}
          wave={waving}
          squash={land.squash}
          mood={pikoTalk > 0.05 || f > cue(19) ? "squint" : "happy"}
          gaze={{ x: 1, y: 0.2 }}
          shadow={false}
          seed={2}
        />
      ) : null}
      <path d={waterPath(500, 1700, 512, 5, 160, f / 9, 700)} fill="#5d9fcf" opacity={0.92} />
      <path d={waterPath(500, 1700, 512, 5, 160, f / 9, 518)} fill="rgba(255,255,255,0.3)" />
      {/* the beach */}
      <path d="M -100 400 C 200 392 420 400 560 432 C 660 456 720 540 770 640 L -100 640 Z" fill="#f3d4a4" />
      <path d={`M 560 432 C 660 456 720 540 770 640`} stroke="#ffffff" strokeWidth={8} fill="none" opacity={0.8} transform={`translate(${8 * Math.sin(f / 18)} 0)`} />
      <Footprints pts={Array.from({ length: 5 }, (_, i) => ({ x: 200 + i * 40, y: 600 + (i % 2) * 7 }))} />
      <Bara
        x={300}
        y={596}
        f={f}
        s={0.8}
        talk={baraTalk}
        neck={-16 * lookUp}
        head={-28 * lookUp}
        gaze={lookUp > 0.5 ? { x: 0.6, y: -1 } : f > cue(16) - 10 ? { x: 1, y: 0.1 } : undefined}
        wag={f > cue(19) ? 1 : 0}
        mood={f > cue(19) ? "squint" : "happy"}
        seed={8}
      />
      {!onWhale ? (
        f < hopStart ? (
          <Piko x={560} y={588} f={f} s={0.6} gaze={f > cue(2) - 10 ? { x: 1, y: 0.2 } : undefined} flap={f > cue(3) && f < cue(5) ? 0.6 : 0} mood={f > cue(3) ? "squint" : "happy"} seed={2} />
        ) : (
          <Piko x={hop.x} y={hop.y} f={f} s={0.6} flap={1} mood="squint" shadow={false} seed={2} />
        )
      ) : null}
      <Crab x={120} y={612} f={f} s={0.7} />
    </Svg>
  );
};

// ======================================================================== end

export const EndScene: React.FC<SceneProps> = ({ f, cue }) => {
  const id = useUid();
  const tamat = pop(f, cue(5) - 6, 160, 10);
  const cx = 1200;
  const cy = 320;
  const r = 215;
  return (
    <Svg>
      <rect x={-100} y={-100} width={1800} height={820} fill="#fbf4e2" />
      <Twinkles f={f} n={9} area={[100, 80, 700, 560]} seed={2} color="#f2c14e" size={1.1} />
      <g opacity={0.5}>
        <Footprints pts={Array.from({ length: 7 }, (_, i) => ({ x: 150 + i * 70, y: 470 + (i % 2) * 16 }))} color="rgba(190,140,80,0.5)" r={11} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} transform={`translate(${170 + i * 54} ${520 + (i % 2) * 10})`} d="M 0 0 l -6 -10 M 0 0 l 0 -12 M 0 0 l 6 -10" stroke="rgba(90,120,170,0.7)" strokeWidth={3} strokeLinecap="round" />
        ))}
      </g>
      <clipPath id={`${id}-vig`}>
        <circle cx={cx} cy={cy} r={r} />
      </clipPath>
      <g clipPath={`url(#${id}-vig)`}>
        <rect x={cx - r} y={cy - r} width={r} height={2 * r} fill="#23396b" />
        <rect x={cx} y={cy - r} width={r} height={2 * r} fill="#3a2f6b" />
        <Twinkles f={f} n={22} area={[cx - r, cy - r, cx + r, cy + 40]} seed={9} color="#fff7cf" size={0.8} />
        <Moon x={cx} y={cy - 120} f={f} r={38} />
        <path d={`M ${cx - r} ${cy + 110} C ${cx - 150} ${cy + 96} ${cx - 60} ${cy + 100} ${cx} ${cy + 112} L ${cx} ${cy + r} L ${cx - r} ${cy + r} Z`} fill="#e9f4fb" />
        <Iceberg x={cx - 150} y={cy + 104} s={0.35} f={f} />
        <path d={`M ${cx} ${cy + 116} C ${cx + 60} ${cy + 80} ${cx + 140} ${cy + 80} ${cx + r} ${cy + 104} L ${cx + r} ${cy + r} L ${cx} ${cy + r} Z`} fill="#a08aa0" />
        <Palm x={cx + 170} y={cy + 100} f={f} s={0.45} lean={-20} dark seed={5} />
        <Piko x={cx - 90} y={cy + 150} f={f} s={0.62} gaze={{ x: 0.8, y: -1 }} mood={f > cue(4) ? "squint" : "happy"} seed={2} />
        <Bara x={cx + 100} y={cy + 170} f={f} s={0.4} flip neck={-14} head={-24} gaze={{ x: 0.6, y: -1 }} mood={f > cue(4) ? "squint" : "happy"} seed={9} />
        <path d={`M ${cx} ${cy - r} L ${cx} ${cy + r}`} stroke="rgba(255,255,255,0.35)" strokeWidth={3} strokeDasharray="4 10" />
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e7b75f" strokeWidth={8} strokeDasharray="2 14" strokeLinecap="round" strokeDashoffset={-f * 0.4} />
      <g opacity={Math.min(1, tamat * 2)} transform={`translate(${cx} 590) scale(${tamat}) rotate(${(1 - Math.min(1, tamat)) * -8})`}>
        <path d="M -150 -46 L 150 -46 L 130 -16 L 150 14 L -150 14 L -130 -16 Z" fill="#5b8fd1" />
        <path d="M -150 -46 L 150 -46 L 130 -16 L 150 14 L -150 14 L -130 -16 Z" fill="none" stroke="#3a6aa8" strokeWidth={3} />
        <text x={0} y={-2} textAnchor="middle" fontFamily="Fredoka" fontWeight={700} fontSize={40} letterSpacing={6} fill="#fff8ea">
          TAMAT
        </text>
      </g>
    </Svg>
  );
};
