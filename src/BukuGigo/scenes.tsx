import React from "react";
import { bezier, noise, pop, ramp, rand, wave } from "../buku/anim";
import { Twinkles } from "../buku/kit";
import { Card, Layer } from "../buku/popup";
import type { SceneProps } from "../buku/types";
import { FishBone, Toothbrush } from "./parts";
import { gigoBack, GigoHead, GigoSide, MouthCard } from "./gigo";
import {
  Banana,
  Blossom,
  Bush,
  ButterflyCard,
  FallingLeaves,
  Fern,
  FloorSvg,
  HangingCloud,
  Meadow,
  Mushroom,
  Parrot,
  Reeds,
  Rings,
  Rock,
  SplashCard,
  Tree,
  treeBranch,
  Water,
  WaveCard,
} from "./jungle";
import { during, hold, hops, leaping, talking } from "./moves";
import { Nila } from "./nila";
import { Timo } from "./timo";

const UP: readonly [{ x: number; y: number }, { x: number; y: number }] = [
  { x: -84, y: -186 },
  { x: 84, y: -186 },
];
const mixPt = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** Timo's hands: hanging down (0) … thrown up in the air (1), with a wave of the right one. */
const arms = (up: number, waving = 0) =>
  [
    mixPt({ x: -56, y: -62 }, UP[0], up),
    mixPt({ x: 56, y: -62 }, { x: UP[1].x + 16 * waving, y: UP[1].y + 6 * Math.abs(waving) }, up),
  ] as const;

// ------------------------------------------------------------------ cover

export const Cover: React.FC<{ readonly f: number }> = ({ f }) => (
  <>
    <FloorSvg>
      <rect width={800} height={900} fill="#bfe9f2" />
      <circle cx={650} cy={170} r={74} fill="#ffe28a" />
      <circle cx={650} cy={170} r={106} fill="#ffe28a" opacity={0.35} />
      <path d="M 0 470 Q 180 380 380 450 T 800 420 L 800 900 L 0 900 Z" fill="#8ccb6b" />
      <path d="M 0 560 Q 220 500 420 560 T 800 540 L 800 900 L 0 900 Z" fill="#5fc0df" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M ${((i * 173 + f * 0.7) % 940) - 90} ${590 + ((i * 37) % 90)} q 18 -9 36 0 t 36 0`} stroke="#d9f6fc" strokeWidth={5} fill="none" strokeLinecap="round" />
      ))}
      <path d="M 0 740 Q 200 690 420 725 T 800 700 L 800 900 L 0 900 Z" fill="#a9dc7c" stroke="#f0dca6" strokeWidth={16} />
    </FloorSvg>
    <Tree x={92} y={572} f={f} s={0.76} fruit />
    <Banana x={730} y={520} f={f} s={0.9} />
    <Nila x={560} y={622} f={f} sink={64} s={1.02} mood="surprised" wiggle={0.8} />
    <GigoSide x={400} y={836} f={f} s={1.06} bandage mood="sad" tail={10} />
    <Timo x={352} y={682} f={f} s={0.86} gaze={{ x: 1, y: 0.3 }} hands={[{ x: -52, y: -70 }, { x: 58, y: -150 }]} hold={<Toothbrush />} holdAngle={14 + 8 * wave(f, 26)} />
  </>
);

// ------------------------------------------------------------------ 1: Timo leaps from tree to tree

const S1_RIVER = "M 900 -60 C 930 140 1000 330 960 560 C 940 720 900 800 900 960 L 1160 960 C 1170 800 1220 660 1200 500 C 1180 330 1100 160 1110 -60 Z";

export const S1Ground: React.FC<SceneProps> = ({ f }) => (
  <FloorSvg>
    <Meadow seed={3} />
    <Water d={S1_RIVER} f={f} />
  </FloorSvg>
);

export const S1Pops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const t1 = { x: 230, y: 190 };
  const t2 = { x: 800, y: 130 };
  const t3 = { x: 1390, y: 200 };
  const b1 = treeBranch(1);
  const b2 = treeBranch(-1);
  const on1 = { x: t1.x + b1.x + 8, y: t1.y - 4, lift: b1.y };
  const on2 = { x: t2.x + b2.x - 8, y: t2.y - 4, lift: b2.y };
  const on3 = { x: t3.x + b2.x - 8, y: t3.y - 4, lift: b2.y };
  const j = leaping(f, { x: 470, y: 520, lift: 0 }, [
    { ...on1, at: cue(9), high: 90, len: 24 },
    { ...on2, at: cue(10), high: 78, len: 24 },
    { ...on3, at: cue(11), high: 84, len: 27 },
    { ...on2, at: cue(13), high: 80, len: 25 },
    { ...on1, at: cue(15), high: 74, len: 23 },
  ]);
  const hello = hold(f, cue(4), cue(7) + 6, 9);
  const up = Math.max(hello * 0.95, j.air);
  const land = (i: number) => (j.index === i || (i === 1 && j.index === 5) || (i === 2 && j.index === 4) ? 14 * (j.land + (j.air ? 0 : 0.45)) : 0);
  const legs = j.air;
  return (
    <>
      <HangingCloud x={520} y={30} lift={330} f={f} seed={1} s={0.9} />
      <HangingCloud x={1090} y={24} lift={345} f={f} seed={5} s={0.75} />
      <Tree {...t1} f={f} branch={1} dip={land(1)} fruit seed={1} />
      <Tree {...t2} f={f} branch={-1} dip={land(2)} seed={6} />
      <Tree {...t3} f={f} branch={-1} dip={land(3)} fruit seed={11} />
      <Banana x={1130 + 440} y={330} f={f} seed={2} s={0.9} />
      <Banana x={520} y={90} f={f} seed={3} s={0.85} bunch={false} />
      <FallingLeaves x={t1.x + 90} y={t1.y + 30} h={300} f={f} start={cue(9) + 24} seed={2} />
      <FallingLeaves x={t2.x - 90} y={t2.y + 30} h={300} f={f} start={cue(10) + 24} seed={5} />
      <FallingLeaves x={t3.x - 90} y={t3.y + 30} h={300} f={f} start={cue(11) + 27} seed={8} />
      <FallingLeaves x={t2.x - 90} y={t2.y + 30} h={300} f={f} start={cue(13) + 25} seed={12} n={4} />
      <Timo
        f={f}
        x={j.x}
        y={j.y}
        lift={j.lift}
        s={1.06}
        squash={j.squash}
        tilt={j.dir * 12 * Math.sin(j.air * 1.4)}
        mood={j.air > 0.25 ? "squint" : "happy"}
        gaze={f < cue(9) - 12 ? undefined : { x: j.dir || -0.4, y: 0 }}
        hands={arms(up, j.air ? 0 : wave(f, 15))}
        feet={[
          { x: -25 - 18 * legs, y: -5 - 10 * legs },
          { x: 25 + 18 * legs, y: -5 - 26 * legs },
        ]}
        hip={56 - 10 * legs}
        wag={0.4 + 0.6 * j.air}
      />
      <Bush x={100} y={330} f={f} blossom="#ff9db4" seed={4} />
      <Reeds x={840} y={430} f={f} seed={3} s={0.95} />
      <Reeds x={1268} y={560} f={f} seed={7} s={0.8} />
      <Fern x={660} y={400} f={f} seed={2} />
      <Rock x={1440} y={560} seed={2} s={0.85} />
      <Mushroom x={270} y={560} s={0.9} />
      <Mushroom x={330} y={596} s={0.65} color="#f2a33c" />
      <Blossom x={720} y={610} f={f} seed={1} />
      <Blossom x={1340} y={640} f={f} color="#ffd45e" seed={3} s={0.9} />
      <ButterflyCard x={680} y={600} h={110} f={f} seed={3} color="#ffb84d" />
      <Parrot x={-120 + ((f * 4.2) % 2300)} y={40} lift={330 + 16 * noise(f, 4)} f={f} s={0.9} />
    </>
  );
};

// ------------------------------------------------------------------ the river of pages 2 to 6

const RIVER = "M 1700 40 C 1400 -10 1130 70 900 60 C 720 50 640 130 610 260 C 580 420 640 560 820 606 C 1010 650 1200 640 1290 545 C 1350 480 1440 440 1700 436 Z";

/** The jungle around the river: the same on every river page, so the place stays the same. */
const Bank: React.FC<{ readonly f: number; readonly bush?: boolean }> = ({ f, bush = true }) => (
  <>
    <Tree x={190} y={130} f={f} seed={1} branch={1} fruit />
    <Banana x={455} y={96} f={f} seed={3} s={0.95} />
    {bush ? <Bush x={250} y={390} f={f} blossom="#ff9db4" seed={4} s={1.1} /> : null}
    <Fern x={80} y={350} f={f} seed={6} />
    <Tree x={1500} y={40} f={f} seed={9} s={0.86} />
    <Bush x={1240} y={36} f={f} seed={8} s={0.95} />
    <Fern x={900} y={44} f={f} seed={3} s={1.1} />
  </>
);

const LilyPads: React.FC<{ readonly f: number }> = ({ f }) => (
  <g>
    {[
      [1450, 250, 46],
      [1530, 330, 34],
      [760, 520, 38],
    ].map(([x, y, r], i) => (
      <g key={x} transform={`translate(${x + 5 * noise(f, i)} ${y + 4 * noise(f, i + 5)}) rotate(${6 * noise(f, i + 9)})`}>
        <path d={`M 0 0 L ${r} ${-r * 0.3} A ${r} ${r * 0.8} 0 1 0 ${r} ${r * 0.24} Z`} fill="#58ab54" stroke="#2f6b38" strokeWidth={4} strokeLinejoin="round" />
      </g>
    ))}
  </g>
);

const Lotus: React.FC<{ readonly x: number; readonly y: number; readonly f: number }> = ({ x, y, f }) => (
  <Card x={x + 5 * noise(f, 0)} y={y + 4} w={80} h={60} foot={50}>
    <Layer>
      {[-58, 58, -30, 30, 0].map((a, i) => (
        <path key={a} d="M 0 0 Q -13 -22 0 -42 Q 13 -22 0 0 Z" fill={i < 2 ? "#ff9dbb" : i < 4 ? "#ffb7cd" : "#ffd0de"} stroke="#b04a6e" strokeWidth={2.5} transform={`rotate(${a})`} />
      ))}
    </Layer>
  </Card>
);

/** Air bubbles that rise out of the water and burst. */
const AirBubbles: React.FC<{ readonly x: number; readonly y: number; readonly f: number; readonly starts: readonly number[]; readonly n?: number; readonly w?: number; readonly h?: number }> = ({
  x,
  y,
  f,
  starts,
  n = 9,
  w = 110,
  h = 150,
}) => (
  <Card x={x} y={y} w={w * 2} h={h + 40} foot={0} shadow={false}>
    <Layer edge={false}>
      {starts.flatMap((st, k) =>
        Array.from({ length: n }, (_, i) => {
          const u = (f - st - i * 1.6) / (22 + 14 * rand(i + k));
          if (u <= 0 || u >= 1) return null;
          const r = (7 + 12 * rand(i * 3.1 + k)) * (0.5 + 0.6 * u);
          const bx = (rand(i * 1.7 + k * 5) * 2 - 1) * w + 8 * Math.sin(u * 9 + i);
          const by = -h * (0.4 + 0.6 * rand(i + 2)) * u - 6;
          return (
            <g key={`${k}-${i}`} opacity={u > 0.85 ? (1 - u) / 0.15 : 1}>
              <circle cx={bx} cy={by} r={r} fill="rgba(214,246,255,0.75)" stroke="#4aa6c8" strokeWidth={2.5} />
              <circle cx={bx - r * 0.35} cy={by - r * 0.4} r={r * 0.24} fill="#fff" />
            </g>
          );
        }),
      )}
    </Layer>
  </Card>
);

// ------------------------------------------------------------------ 2: Nila loves the water

const NILA2 = { x: 1090, y: 380 };

export const S2Ground: React.FC<SceneProps> = ({ f, cue }) => (
  <FloorSvg>
    <Meadow seed={8} />
    <Water d={RIVER} f={f} seed={2} />
    <LilyPads f={f} />
    <Rings {...NILA2} f={f} size={190} strength={0.6 + 0.4 * hold(f, cue(9), cue(12))} period={70} />
  </FloorSvg>
);

export const S2Pops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const dips = [cue(9), cue(10), cue(11)];
  const dip = dips.reduce((m, d) => Math.max(m, Math.sin(Math.PI * Math.max(0, Math.min(1, (f - d + 3) / 25)))), 0);
  const talk = talking(p, 12, 16);
  const joy = hops(f, cue(16), cue(17) + 70, 46, 20);
  const call = hold(f, cue(12), cue(16), 8);
  return (
    <>
      <Bank f={f} />
      <HangingCloud x={860} y={24} lift={325} f={f} seed={2} s={0.9} />
      <WaveCard x={1130} y={250} len={560} f={f} seed={3} tall={24} />
      <Nila
        {...NILA2}
        f={f}
        s={1.22}
        sink={66 + 108 * dip + 5 * wave(f, 64)}
        mood={dip > 0.25 ? "squint" : talk ? "happy" : f > cue(9) && f < cue(12) ? "squint" : "happy"}
        talk={talk}
        gaze={f > cue(12) - 6 ? { x: -0.9, y: 0.1 } : undefined}
        head={call * 5 * wave(f, 22) - 4 * call}
        wiggle={0.3 + 0.7 * Math.max(dip, call)}
        raise={hold(f, cue(12) - 8, cue(16) + 4, 10)}
        hands={[{ x: -150 - 14 * wave(f, 14), y: -120 - 100 * call }, { x: 150, y: -96 }]}
      />
      <WaveCard x={1090} y={428} len={470} f={f} seed={1} rough={0.7 * dip} tall={36} />
      <AirBubbles x={NILA2.x} y={NILA2.y + 58} f={f} starts={dips} />
      <Lotus x={1450} y={250} f={f} />
      <Timo
        f={f}
        x={430}
        y={500}
        s={1.14}
        lift={joy.lift}
        squash={joy.squash}
        gaze={{ x: 0.9, y: -0.1 }}
        mood={f > cue(16) ? "squint" : dip > 0.2 ? "surprised" : "happy"}
        hands={arms(Math.max(ramp(f, cue(16) - 2, cue(16) + 6), 0.55 * hold(f, cue(3), cue(6))), wave(f, 13))}
        wag={0.5}
      />
      <Reeds x={640} y={560} f={f} seed={5} />
      <Reeds x={1330} y={600} f={f} seed={2} s={0.9} />
      <Fern x={1510} y={560} f={f} seed={12} />
      <Rock x={905} y={668} s={0.7} seed={3} />
      <Mushroom x={120} y={560} s={0.9} />
      <Blossom x={210} y={610} f={f} seed={4} />
      <Blossom x={1430} y={620} f={f} color="#ffd45e" seed={6} s={0.95} />
      <ButterflyCard x={680} y={420} h={170} f={f} seed={5} color="#ff9ad0" />
    </>
  );
};

// ------------------------------------------------------------------ 3: a crocodile comes up

const GIGO = { x: 1120, y: 270, s: 1.36 };
const wobble = (p: SceneProps) => ramp(p.f, p.cue(1) - 4, p.cue(2) + 6) * (1 - 0.75 * ramp(p.f, p.cue(9), p.cue(12)));

export const S3Ground: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const dark = ramp(f, cue(1), cue(4));
  return (
    <FloorSvg>
      <Meadow seed={8} />
      <Water d={RIVER} f={f} seed={2} rough={wobble(p)} />
      <LilyPads f={f} />
      <ellipse cx={GIGO.x} cy={GIGO.y + 60} rx={210 * dark} ry={190 * dark} fill="#1f5f86" opacity={0.42} />
      <Rings x={GIGO.x} y={GIGO.y + 70} f={f} size={270} strength={wobble(p)} period={46} />
    </FloorSvg>
  );
};

/** Pieces of water running off something that has just come up. */
const Dripping: React.FC<{ readonly x: number; readonly y: number; readonly f: number; readonly start: number }> = ({ x, y, f, start }) => (
  <>
    <SplashCard x={x - 170} y={y + 130} f={f} start={start} size={1.1} seed={1} />
    <SplashCard x={x + 180} y={y + 120} f={f} start={start + 5} size={1.1} seed={5} />
    <SplashCard x={x} y={y + 280} f={f} start={start + 9} size={1.25} seed={9} />
  </>
);

export const S3Pops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const rough = wobble(p);
  const rise = ramp(f, cue(4) - 4, cue(6) + 8);
  const roar = pop(f, cue(8) - 5, 130, 13) * (1 - 0.6 * ramp(f, cue(13) - 4, cue(14) + 10));
  const talk = talking(p, 8, 9);
  // Timo jumps in fright, then darts behind the bush and peeps out
  const fright = hold(f, cue(13) - 1, cue(16), 6);
  const run = ramp(f, cue(14) + 6, cue(16) + 4);
  const steps = during(run) * Math.abs(Math.sin(f * 0.75));
  const scare = leaping(f, { x: 470, y: 520, lift: 0 }, [{ x: 455, y: 520, lift: 0, at: cue(13), high: 90, len: 17 }]);
  const peep = 26 * ramp(f, cue(16) + 4, cue(16) + 26) * Math.max(0, wave(f, 62, 0.4));
  const tx = scare.x + (252 - scare.x) * run + peep * 1.6;
  const ty = scare.y + (352 - scare.y) * run;
  return (
    <>
      <Bank f={f} />
      <WaveCard x={1330} y={190} len={420} f={f} seed={3} tall={24} rough={rough} />
      <Nila
        x={745 - 20 * rise}
        y={330}
        f={f}
        sink={78 + 5 * wave(f, 60 - 30 * rough) + 26 * hold(f, cue(8), cue(13))}
        s={0.98}
        mood={f > cue(1) ? "surprised" : "happy"}
        gaze={{ x: 0.95, y: 0.1 }}
        head={3 * rough * wave(f, 12)}
        wiggle={rough}
      />
      <WaveCard x={735} y={364} len={300} f={f} seed={1} rough={rough} tall={32} />
      <AirBubbles x={GIGO.x} y={GIGO.y + 160} f={f} starts={[cue(1), cue(2), cue(2) + 12, cue(3), cue(3) + 12]} w={130} h={110} n={8} />
      {rise > 0 ? (
        <GigoHead
          {...GIGO}
          f={f}
          at={-60}
          lift={-290 * (1 - rise) + 8 * wave(f, 50) * rise}
          open={Math.min(1.08, 0.12 * rise + roar * (0.9 + 0.12 * talk))}
          mood={f > cue(13) ? "sad" : "happy"}
          gaze={f > cue(9) ? { x: -0.9, y: 0.1 } : { x: 0, y: 0.2 }}
          roll={2.2 * roar * wave(f, 7) * hold(f, cue(8), cue(9) + 4, 4)}
          inMouth={roar > 0.05 ? <StuckBone /> : null}
        />
      ) : null}
      <Dripping x={GIGO.x} y={GIGO.y} f={f} start={cue(4) + 6} />
      <Timo
        f={f}
        x={tx}
        y={ty}
        s={1.14}
        lift={scare.lift + 16 * steps}
        squash={scare.squash}
        tilt={-12 * during(run) + peep * 0.35}
        mood={f > cue(4) ? "surprised" : "happy"}
        gaze={{ x: 0.9, y: -0.2 }}
        hands={arms(0.25 * rise + (1 - 0.25 * rise) * fright, 0)}
        feet={[
          { x: -25 - 14 * steps, y: -5 - 10 * steps },
          { x: 25 + 14 * steps, y: -5 - 14 * (1 - steps) * during(run) },
        ]}
        wag={0.2}
      />
      <Reeds x={630} y={580} f={f} seed={5} />
      <Reeds x={1330} y={600} f={f} seed={2} s={0.9} />
      <Fern x={1510} y={560} f={f} seed={12} />
      <Mushroom x={120} y={560} s={0.9} />
      <Blossom x={210} y={610} f={f} seed={4} />
    </>
  );
};

// ------------------------------------------------------------------ 4: he is crying

/** Where the bone sits in Gigo's mouth, in the head's own space. */
const BONE = { x: -30, y: 118, z: 92, a: -38 };
const StuckBone: React.FC<{ readonly children?: React.ReactNode; readonly wiggle?: number }> = ({ children, wiggle = 0 }) => (
  <MouthCard {...BONE}>
    <g transform={`rotate(${BONE.a + wiggle})`}>
      <FishBone s={1.02} />
    </g>
    {children}
  </MouthCard>
);

const Puddle: React.FC<{ readonly x: number; readonly y: number; readonly grow: number; readonly f: number }> = ({ x, y, grow, f }) => (
  <g transform={`translate(${x} ${y}) scale(${grow})`}>
    <ellipse rx={92} ry={36} fill="#7cc8f2" stroke="#4a9ccc" strokeWidth={5} />
    <ellipse cx={-18} cy={-6} rx={44 + 4 * wave(f, 30)} ry={14} fill="#c9ecfb" opacity={0.8} />
  </g>
);

export const S4Ground: React.FC<SceneProps> = ({ f, cue }) => (
  <FloorSvg>
    <Meadow seed={8} />
    <Water d={RIVER} f={f} seed={2} />
    <LilyPads f={f} />
    <Rings x={GIGO.x} y={GIGO.y + 70} f={f} size={250} strength={0.7} />
    <Rings x={GIGO.x - 215} y={GIGO.y + 110} f={f} size={70} strength={ramp(f, cue(3), cue(4) + 10)} period={34} />
    <Rings x={GIGO.x + 215} y={GIGO.y + 110} f={f} size={70} strength={ramp(f, cue(3), cue(4) + 10)} period={34} />
  </FloorSvg>
);

export const S4Pops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const cry = ramp(f, cue(2), cue(4) + 6);
  const talk = talking(p, 5, 8);
  const show = ramp(f, cue(12), cue(14));
  const open = 0.16 + 0.3 * talk + 0.5 * show + 0.03 * wave(f, 16) * cry;
  const come = ramp(f, cue(8), cue(12));
  const steps = during(come) * Math.abs(Math.sin(f * 0.42));
  const glint = hold(f, cue(14) - 2, cue(18), 8);
  const wow = hold(f, cue(13), cue(18) + 60, 6);
  return (
    <>
      <Bank f={f} />
      <Nila
        x={745}
        y={330}
        f={f}
        sink={74 + 5 * wave(f, 64)}
        s={0.98}
        mood={wow > 0.5 ? "surprised" : f > cue(4) ? "sad" : "surprised"}
        gaze={{ x: 0.95, y: 0.1 }}
        head={3 * wave(f, 50)}
      />
      <WaveCard x={735} y={364} len={300} f={f} seed={1} tall={32} />
      <GigoHead
        {...GIGO}
        f={f}
        open={open}
        mood="sad"
        gaze={show > 0.5 ? { x: -0.5, y: 0.7 } : { x: 0.1 * wave(f, 40), y: 0.6 }}
        tears={cry}
        roll={2.4 * wave(f, 26) * cry * (1 - 0.8 * show)}
        lift={3 * wave(f, 13) * cry * (1 - show)}
        inMouth={
          <StuckBone wiggle={2 * wave(f, 30)}>
            <g transform="translate(26 -30)" opacity={glint}>
              <Twinkles f={f} n={7} area={[-90, -60, 60, 60]} size={2.6} color="#fff3a6" seed={3} />
            </g>
          </StuckBone>
        }
      />
      <WaveCard x={GIGO.x} y={GIGO.y + 296} len={330} f={f} seed={6} tall={20} />
      <Timo
        f={f}
        x={330 + 215 * come}
        y={352 + 214 * come}
        s={1.14}
        lift={14 * steps}
        mood={wow > 0.5 ? "surprised" : f > cue(5) ? "sad" : "surprised"}
        gaze={{ x: 0.95, y: -0.15 }}
        tilt={come < 1 ? 7 * (1 - come) : 0}
        hands={[{ x: -56, y: -62 }, mixPt({ x: 56, y: -62 }, { x: 88, y: -150 }, wow)]}
        feet={[
          { x: -25, y: -5 - 14 * steps },
          { x: 25, y: -5 - 14 * (1 - steps) * during(come) },
        ]}
      />
      <Reeds x={1330} y={600} f={f} seed={2} s={0.9} />
      <Fern x={1510} y={560} f={f} seed={12} />
      <Mushroom x={120} y={560} s={0.9} />
      <Blossom x={210} y={610} f={f} seed={4} />
      <Blossom x={400} y={620} f={f} seed={2} color="#ffd45e" s={0.85} />
    </>
  );
};

// ------------------------------------------------------------------ 5: one, two, three… plop!

export const S5Ground: React.FC<SceneProps> = ({ f }) => (
  <FloorSvg>
    <Meadow seed={8} />
    <Water d={RIVER} f={f} seed={2} />
    <LilyPads f={f} />
    <Rings x={GIGO.x} y={GIGO.y + 70} f={f} size={250} strength={0.6} />
    <Puddle x={905} y={662} grow={0.8} f={f} />
  </FloorSvg>
);

export const S5Pops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const talk = talking(p, 0, 3);
  const brave = hold(f, cue(1), cue(6), 8);
  const plop = cue(18);
  const inside = { x: GIGO.x + 62, y: GIGO.y + 150, lift: 50 };
  const out = { x: 1425, y: 590, lift: 0 };
  const j = leaping(f, { x: 505, y: 576, lift: 0 }, [
    { ...inside, at: cue(10) - 6, high: 170, len: 27 },
    { ...out, at: plop, high: 210, len: 30 },
  ]);
  // every count is a stronger pull; the bone gives a little, and springs back
  const tug = [15, 16, 17].reduce((m, w, i) => Math.max(m, hold(f, cue(w), cue(w) + 16 + 5 * i, 6) * (0.55 + 0.22 * i)), 0);
  const go = ramp(f, plop, plop + 6);
  const strain = Math.max(tug, 0.9 * ramp(f, cue(17) + 18, plop - 2)) * (1 - go);
  // he bends down to the bone, takes it, and leans back with it
  const reach = ramp(f, cue(12) - 11, cue(12) - 1);
  const grabbed = f >= cue(12);
  const take = ramp(f, cue(12), cue(12) + 12);
  const free = f >= plop;
  const flying = free && f < plop + 30;
  const landed = f >= plop + 30;
  const cheer = hops(f, plop + 36, plop + 130, 38, 20);
  const lift3 = ramp(f, cue(7), cue(9));
  const open = 0.34 + 0.68 * lift3 + 0.03 * wave(f, 6) * strain - 0.42 * ramp(f, plop + 8, plop + 26);
  const nilaUp = lift3 * (1 - ramp(f, plop + 6, plop + 22));
  const nx = 720 + 30 * lift3;
  return (
    <>
      <Bank f={f} />
      <GigoHead
        {...GIGO}
        f={f}
        open={open}
        mood={free ? (f < plop + 14 ? "surprised" : "squint") : strain > 0.3 ? "surprised" : "sad"}
        gaze={open > 0.7 ? { x: 0.15, y: -0.15 } : { x: 0.1, y: 0.7 }}
        tears={0.8 * (1 - ramp(f, cue(3), cue(7)))}
        roll={3.4 * strain * wave(f, 8) + (free ? 5 * wave(f, 9) * (1 - ramp(f, plop, plop + 26)) : 0)}
        inMouth={
          grabbed ? null : <StuckBone />
        }
      />
      <Nila
        x={nx}
        y={370}
        f={f}
        s={1.12}
        mood={free ? "squint" : strain > 0.2 ? "surprised" : "happy"}
        gaze={{ x: 0.9, y: -0.2 }}
        head={-4 * nilaUp + 2 * strain * wave(f, 9)}
        squash={1 + 0.03 * nilaUp - 0.02 * strain * wave(f, 9)}
        sink={40}
        hands={[
          mixPt(mixPt({ x: -140, y: -80 }, { x: -136, y: -120 }, nilaUp), { x: -140, y: -216 + 12 * wave(f, 12) }, ramp(f, plop + 4, plop + 16)),
          mixPt(mixPt({ x: 140, y: -86 }, { x: 160, y: -252 }, nilaUp), { x: 140, y: -216 - 12 * wave(f, 12) }, ramp(f, plop + 4, plop + 16)),
        ]}
        wiggle={0.3 + strain}
      />
      <WaveCard x={nx - 10} y={406} len={330} f={f} seed={1} tall={26} />
      <Timo
        f={f}
        x={j.x + 10 * strain - 45 * reach * (1 - take)}
        y={j.y}
        s={1.08}
        lift={j.lift + cheer.lift}
        squash={cheer.squash * j.squash * (1 + 0.05 * strain)}
        pivot={112 * go}
        tilt={(flying ? 360 * ramp(f, plop, plop + 28, (t) => t) : 0) + 17 * strain + 1.6 * strain * wave(f, 5)}
        mood={landed ? "squint" : flying ? "surprised" : strain > 0.15 ? "squint" : "happy"}
        talk={talk}
        gaze={f < cue(10) ? { x: 0.9, y: -0.1 } : { x: -0.8, y: -0.1 }}
        hands={
          grabbed
            ? [
                mixPt(mixPt({ x: -70, y: -92 }, { x: -46 - 6 * strain, y: -104 }, take), { x: -82, y: -180 + 8 * wave(f, 14) }, go),
                mixPt(mixPt({ x: -57, y: -76 }, { x: -30 - 6 * strain, y: -92 }, take), { x: 84, y: -166 + 8 * wave(f, 14) }, go),
              ]
            : j.air
              ? arms(j.air)
              : [
                  mixPt(mixPt({ x: -56, y: -62 }, { x: -44, y: -82 }, brave), { x: -70, y: -92 }, reach),
                  mixPt(mixPt({ x: 56, y: -62 }, { x: 20, y: -96 + 6 * wave(f, 12) }, brave), { x: -57, y: -76 }, reach),
                ]
        }
        elbows={[22, 26]}
        elbowMix={reach * (1 - go)}
        feet={[
          { x: -25 - 9 * reach * (1 - go), y: -5 },
          { x: 25 - 3 * reach * (1 - go), y: -5 },
        ]}
        hold={
          grabbed ? (
            <g transform={`translate(${(-4 - 5 * strain) * take + 116 * go} 0)`}>
              <FishBone s={1.22 + 0.06 * take - 0.18 * go} />
            </g>
          ) : null
        }
        holdAngle={-41 + 13 * take - 6 * strain + (-48 + 7 * wave(f, 20)) * go}
        wag={0.3 + strain}
      />
      <Card x={GIGO.x} y={GIGO.y + 290} w={520} h={480} foot={0} shadow={false}>
        <Layer edge={false}>
          {free && f < plop + 18
            ? Array.from({ length: 12 }, (_, i) => {
                const u = (f - plop) / 18;
                const a = (i / 12) * Math.PI * 2;
                const r0 = 70 + 130 * u;
                return (
                  <path
                    key={i}
                    d={`M ${Math.cos(a) * r0} ${-190 + Math.sin(a) * r0} L ${Math.cos(a) * (r0 + 60 * (1 - u))} ${-190 + Math.sin(a) * (r0 + 60 * (1 - u))}`}
                    stroke={i % 2 ? "#ffd45e" : "#ffffff"}
                    strokeWidth={13}
                    strokeLinecap="round"
                  />
                );
              })
            : null}
        </Layer>
      </Card>
      <Fern x={1540} y={520} f={f} seed={12} />
      <Mushroom x={120} y={560} s={0.9} />
      <Blossom x={210} y={610} f={f} seed={4} />
    </>
  );
};

// ------------------------------------------------------------------ 6: brushing

export const S6Ground: React.FC<SceneProps> = ({ f }) => (
  <FloorSvg>
    <Meadow seed={8} />
    <Water d={RIVER} f={f} seed={2} />
    <LilyPads f={f} />
    <Rings x={GIGO.x} y={GIGO.y + 70} f={f} size={250} strength={0.6} />
  </FloorSvg>
);

export const S6Pops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const talk = talking(p, 0, 4);
  const yay = hops(f, cue(0) - 2, cue(5) + 14, 44, 24);
  const come = ramp(f, cue(6) - 6, cue(8));
  const brushing = hold(f, cue(9), cue(14) - 4, 10);
  const stroke = [11, 12, 13].reduce((m, w) => m + hold(f, cue(w) - 3, cue(w) + 20, 5), 0);
  const scrub = stroke * Math.sin((f - cue(11)) * 0.72);
  const foam = ramp(f, cue(10), cue(12)) * (1 - ramp(f, cue(14) - 8, cue(14) + 6));
  const shine = ramp(f, cue(14), cue(17));
  const steps = during(come) * Math.abs(Math.sin(f * 0.42));
  const calm = ramp(f, cue(6) - 10, cue(6) + 2);
  const open = 0.1 + 0.6 * talk * (f < cue(4) ? 1 : 0) + 0.34 * brushing + 0.12 * shine;
  const proud = hops(f, cue(16), cue(18) + 80, 30, 22);
  return (
    <>
      <Bank f={f} />
      <Nila
        x={745}
        y={350}
        f={f}
        s={1.06}
        sink={46 - 20 * (yay.lift / 44)}
        squash={yay.squash}
        mood={f < cue(6) || shine > 0.4 ? "squint" : "happy"}
        gaze={{ x: 0.9, y: 0.1 }}
        hands={[
          { x: -140, y: -90 - 120 * hold(f, cue(0), cue(5)) + 10 * wave(f, 12) },
          mixPt(
            { x: 140, y: -210 - 12 * wave(f, 12) },
            { x: 78 + 16 * scrub, y: -98 },
            brushing,
          ),
        ]}
        hold={come > 0.2 ? <g transform={`scale(${1.05 * pop(f, cue(7))})`}><Toothbrush color="#ff7fa5" foam={foam} /></g> : null}
        holdAngle={-90 * brushing}
        wiggle={0.6}
      />
      <WaveCard x={735} y={386} len={320} f={f} seed={1} tall={26} />
      <GigoHead
        {...GIGO}
        f={f}
        open={open}
        lift={yay.lift + proud.lift * 0.5 * shine}
        mood={f < cue(6) || shine > 0.35 ? "squint" : "happy"}
        gaze={{ x: 0.7, y: 0.7 }}
        roll={1.6 * scrub}
        shine={shine}
        inMouth={
          <>
            {foam > 0.02 ? (
              <MouthCard x={0} y={206} z={52} lean={84}>
                {Array.from({ length: 26 }, (_, i) => {
                  const u = (f / 40 + rand(i * 2.7)) % 1;
                  const bx = (rand(i * 1.9) * 2 - 1) * 96;
                  return (
                    <g key={i} opacity={(1 - u) * 1.2}>
                      <circle cx={bx + 8 * Math.sin(u * 7 + i)} cy={4 - 74 * u} r={(8 + 12 * rand(i * 3.3)) * foam} fill="#ffffff" stroke="#a9dcee" strokeWidth={2} />
                    </g>
                  );
                })}
              </MouthCard>
            ) : null}
            {shine > 0.05 ? (
              <MouthCard x={0} y={212} z={56} lean={84}>
                {[-78, -34, 14, 62].map((sx, i) => {
                  const u = (((f - cue(14)) / 34 + i * 0.27) % 1) * shine;
                  const k = Math.sin(Math.PI * u) * 34;
                  return (
                    <path
                      key={sx}
                      transform={`translate(${sx} ${-58 + (i % 2) * 30}) rotate(${40 * u})`}
                      d={`M 0 ${-k} Q ${k * 0.12} ${-k * 0.12} ${k} 0 Q ${k * 0.12} ${k * 0.12} 0 ${k} Q ${-k * 0.12} ${k * 0.12} ${-k} 0 Q ${-k * 0.12} ${-k * 0.12} 0 ${-k} Z`}
                      fill="#fffbe0"
                      stroke="#ffcf4a"
                      strokeWidth={2.5}
                    />
                  );
                })}
              </MouthCard>
            ) : null}
          </>
        }
      />
      <WaveCard x={GIGO.x - 40} y={GIGO.y + 300} len={260} f={f} seed={6} tall={14} />
      <Timo
        f={f}
        x={1450 - 82 * come + 26 * scrub}
        y={590}
        s={1.14}
        lift={14 * steps + yay.lift + proud.lift}
        squash={proud.squash * yay.squash}
        mood={f < cue(6) || shine > 0.4 ? "squint" : "happy"}
        gaze={{ x: -0.9, y: -0.1 }}
        tilt={-6 * brushing + 3 * scrub}
        hands={[
          mixPt(arms(1)[0], mixPt({ x: -56, y: -62 }, { x: -34, y: -110 }, brushing), calm),
          mixPt(arms(1, wave(f, 12))[1], mixPt({ x: 62, y: -160 }, { x: -58, y: -96 }, brushing), calm),
        ]}
        elbows={[16, -28]}
        elbowMix={brushing}
        hold={come > 0.1 ? <g transform={`scale(${1.62 * pop(f, cue(7) - 4)})`}><Toothbrush foam={foam} /></g> : null}
        holdAngle={12 - 96 * brushing}
        wag={0.5}
      />
      <Card x={1010} y={600} w={400} h={360} foot={0} shadow={false}>
        <Layer edge={false}>
          {foam > 0.02
            ? Array.from({ length: 14 }, (_, i) => {
                const u = (f / 70 + rand(i * 4.7)) % 1;
                const r = (9 + 15 * rand(i * 2.1)) * foam;
                const bx = (rand(i * 1.3) * 2 - 1) * 180 + 18 * Math.sin(u * 6 + i);
                return (
                  <g key={i} opacity={Math.min(1, (1 - u) * 3)}>
                    <circle cx={bx} cy={-40 - 300 * u} r={r} fill="rgba(226,247,255,0.55)" stroke="#7cc4e0" strokeWidth={2.5} />
                    <circle cx={bx - r * 0.35} cy={-40 - 300 * u - r * 0.4} r={r * 0.25} fill="#fff" />
                  </g>
                );
              })
            : null}
        </Layer>
      </Card>
      <Mushroom x={120} y={560} s={0.9} />
      <Blossom x={210} y={610} f={f} seed={4} />
      <Blossom x={480} y={600} f={f} seed={7} color="#ffd45e" />
      <Fern x={360} y={560} f={f} seed={9} s={0.9} />
      <ButterflyCard x={420} y={520} h={190} f={f} seed={8} color="#ffb84d" />
    </>
  );
};

// ------------------------------------------------------------------ 7: playing together

const LAKE = "M 1700 -60 L 1010 -60 C 1000 80 980 170 1010 290 C 1050 440 1060 520 1180 600 C 1330 690 1500 650 1700 690 Z";
const SLIDE = { x: 660, y: 360, s: 1.24 };

/** Nila paddles around the lake: her place at a frame, going faster while she is the boat. */
const boatAt = (f: number, start: number) => {
  const t = Math.max(0, f - start) / 150;
  const a = t * Math.PI * 1.5;
  return { x: 1265 + 95 * Math.sin(a), y: 420 - 120 * Math.sin(a * 0.9) * Math.cos(a * 0.45) };
};

export const S7Ground: React.FC<SceneProps> = ({ f, cue }) => {
  const b = boatAt(f, cue(13));
  return (
    <FloorSvg>
      <Meadow seed={14} />
      <Water d={LAKE} f={f} seed={5} />
      <Rings x={b.x} y={b.y} f={f} size={190} strength={0.9} period={56} />
    </FloorSvg>
  );
};

export const S7Pops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const talk = talking(p, 15, 16);
  const boat = boatAt(f, cue(13));
  const back = (t: number) => {
    const q = gigoBack(t, 0);
    return { x: SLIDE.x - q.x * SLIDE.s, lift: -q.y * SLIDE.s };
  };
  const climb = cue(7);
  const slideFrom = climb + 26;
  const slideTo = cue(11) - 4;
  const seat = 206;
  const top = back(0.02);
  const end = back(0.93);
  const flyLen = 24;
  const on = f >= slideTo + flyLen;
  const j = leaping(f, { x: 128, y: 540, lift: 0 }, [{ x: top.x, y: SLIDE.y + 24, lift: top.lift, at: climb - 2, high: 130, len: 24 }]);
  const slope = (u: number) => {
    const a = back(0.02 + 0.91 * u);
    const b = back(0.07 + 0.91 * u);
    return (Math.atan2(a.lift - b.lift, b.x - a.x) * 180) / Math.PI - 8;
  };
  const aboard = ramp(f, slideTo + flyLen, slideTo + flyLen + 10);
  let timo = { x: j.x, y: j.y, lift: j.lift, tilt: 0, squash: j.squash, sit: 0 };
  if (f >= slideFrom && f < slideTo) {
    const u = ramp(f, slideFrom, slideTo, (t) => t ** 1.5);
    const a = back(0.02 + 0.91 * u);
    const sit = ramp(f, slideFrom, slideFrom + 7);
    timo = { x: a.x, y: SLIDE.y + 24 + 2 * sit, lift: a.lift - 6 * sit, tilt: slope(u) * sit, squash: 1, sit };
  } else if (f >= slideTo) {
    const u = Math.min(1, (f - slideTo) / flyLen);
    const goal = boatAt(Math.max(f, slideTo + flyLen), cue(13));
    const q = bezier(u, [end.x, end.lift], [end.x + 150, end.lift + 240], [goal.x - 60, seat + 230], [goal.x, seat]);
    const settle = f - slideTo - flyLen;
    const bump = settle >= 0 && settle < 12 ? Math.sin((Math.PI * settle) / 12) : 0;
    timo = { x: q.x, y: SLIDE.y + 26 + (goal.y - 40 - SLIDE.y) * u, lift: q.y - 6 * (1 - u) - 14 * bump, tilt: slope(1) * (1 - ramp(u, 0, 0.5)) + 14 * Math.sin(Math.PI * u) + 4 * wave(f, 30) * aboard, squash: 1 - 0.16 * bump, sit: 1 };
  }
  const wee = hold(f, cue(15) - 4, cue(18) + 60, 6);
  const dunk = on ? 14 * Math.max(0, 1 - (f - slideTo - flyLen) / 16) : 0;
  // before the slide: a ball goes round between the three friends
  const beat = 28;
  const lastToss = Math.floor((climb - 46) / beat) * beat;
  const toss = Math.max(0, Math.min(lastToss, f - 40));
  const spots = [
    { x: 190, y: 510, lift: 215 },
    { x: 690, y: 430, lift: 210 },
    { x: 1200, y: 410, lift: 240 },
    { x: 690, y: 430, lift: 210 },
  ];
  const leg = Math.floor(toss / beat);
  const k = (toss % beat) / beat;
  const s0 = spots[leg % 4];
  const s1 = spots[(leg + 1) % 4];
  // when Timo climbs, the ball drops, bounces and rolls to the front of the page
  const down = Math.max(0, f - 40 - lastToss);
  const away = ramp(down, 0, 60, (u) => 1 - (1 - u) ** 2);
  const bounce = down > 0 ? Math.max(0, 1 - down / 46) ** 2 * Math.abs(Math.cos(down * 0.17)) : 1;
  const ball = {
    x: (s0.x + (s1.x - s0.x) * k) * (1 - away) + 900 * away,
    y: (s0.y + (s1.y - s0.y) * k) * (1 - away) + 600 * away,
    lift: (s0.lift + (s1.lift - s0.lift) * k + 150 * 4 * k * (1 - k)) * bounce,
  };
  const roll = ball.x * 1.1;
  return (
    <>
      <Tree x={170} y={120} f={f} seed={2} fruit />
      <Banana x={440} y={110} f={f} seed={3} />
      <Tree x={880} y={70} f={f} seed={10} s={0.84} />
      <Bush x={640} y={90} f={f} seed={5} blossom="#ffd45e" />
      <Fern x={300} y={250} f={f} seed={6} />
      <HangingCloud x={1260} y={24} lift={320} f={f} seed={2} s={1} />
      <HangingCloud x={660} y={24} lift={345} f={f} seed={7} s={0.7} />
      <GigoSide x={SLIDE.x} y={SLIDE.y} s={SLIDE.s} flip f={f} mood={f > climb ? "squint" : "happy"} open={0.12 + 0.1 * wave(f, 40)} spikes={false} tail={0} gaze={{ x: 0.5, y: -0.4 }} foot={420} />
      <WaveCard x={1390} y={210} len={340} f={f} seed={3} tall={22} />
      <Nila
        x={boat.x}
        y={boat.y}
        f={f}
        s={1.1}
        sink={(on ? 50 : 64) + dunk + 6 * wave(f, 40)}
        turn={16 * noise(f * 2, 3) * aboard}
        mood={wee > 0.4 ? "squint" : "happy"}
        gaze={on ? undefined : { x: -0.9, y: -0.4 }}
        wiggle={0.7}
        raise={aboard}
        hands={[{ x: -152, y: -90 + 16 * wave(f, 22) }, { x: 152, y: -90 - 16 * wave(f, 22) }]}
      />
      <WaveCard x={boat.x} y={boat.y + 42} len={400} f={f} seed={1} tall={34} rough={0.5 * aboard} />
      <SplashCard x={boat.x - 130} y={boat.y + 40} f={f} start={slideTo + flyLen - 1} size={0.9} seed={4} />
      <SplashCard x={boat.x + 130} y={boat.y + 40} f={f} start={slideTo + flyLen - 1} size={0.9} seed={8} />
      <Timo
        f={f}
        x={timo.x}
        y={timo.y}
        lift={timo.lift - 34 * timo.sit}
        s={1.02}
        tilt={timo.tilt}
        squash={timo.squash}
        mood={timo.sit || wee > 0.3 ? "squint" : "happy"}
        talk={talk}
        gaze={{ x: 0.8, y: 0 }}
        hands={arms(Math.max(timo.sit, j.air, f < climb ? 0.8 * Math.max(0, wave(toss, 112, 1.6)) : 0), wave(f, 12))}
        hip={56 - 20 * timo.sit}
        feet={[
          { x: -25 - 14 * timo.sit, y: -5 - 14 * timo.sit },
          { x: 25 + 14 * timo.sit, y: -5 - 14 * timo.sit },
        ]}
        wag={0.8}
        foot={timo.sit ? 0 : 86}
      />
      <Card x={ball.x} y={ball.y} w={90} h={90} lift={ball.lift} foot={56}>
        <Layer>
          <g transform={`translate(0 -38) rotate(${roll})`}>
            <circle r={37} fill="#fffdf4" stroke="#5a4a3a" strokeWidth={3} />
            <path d="M 0 -37 Q 26 -18 26 0 Q 26 18 0 37 Q 8 0 0 -37 Z" fill="#ff6f59" />
            <path d="M 0 -37 Q -26 -18 -26 0 Q -26 18 0 37 Q -8 0 0 -37 Z" fill="#3fa7d6" />
            <circle r={7} fill="#ffd45e" stroke="#5a4a3a" strokeWidth={2} />
          </g>
        </Layer>
      </Card>
      <Rock x={1050} y={610} s={0.75} seed={5} />
      <Reeds x={1540} y={650} f={f} seed={4} s={0.85} />
      <Mushroom x={330} y={610} s={0.95} />
      <Mushroom x={390} y={636} s={0.68} color="#f2a33c" />
      <Blossom x={70} y={640} f={f} seed={4} />
      <Blossom x={600} y={630} f={f} seed={9} color="#ffd45e" />
      <ButterflyCard x={520} y={560} h={90} f={f} seed={11} color="#ff9ad0" />
    </>
  );
};

// ------------------------------------------------------------------ the end: brushing before bed

export const EndGround: React.FC<SceneProps> = ({ f }) => (
  <FloorSvg>
    <Meadow seed={21} night />
    <Water d="M -80 60 C 260 20 560 90 820 60 C 1080 30 1340 90 1700 40 L 1700 -80 L -80 -80 Z" f={f} seed={4} night />
    <g opacity={0.5}>
      <ellipse cx={800} cy={420} rx={560} ry={250} fill="#ffe9a8" opacity={0.28 + 0.03 * wave(f, 50)} />
      <ellipse cx={800} cy={420} rx={360} ry={160} fill="#ffe9a8" opacity={0.3} />
    </g>
  </FloorSvg>
);

const Fireflies: React.FC<{ readonly f: number }> = ({ f }) => (
  <>
    {Array.from({ length: 12 }, (_, i) => {
      const x = 90 + rand(i * 3.1) * 1420 + 50 * noise(f * 0.8, i);
      const y = 120 + rand(i * 5.7) * 500;
      const glow = 0.35 + 0.65 * Math.max(0, wave(f, 60 + (i % 4) * 14, i * 1.7));
      return (
        <Card key={i} x={x} y={y} w={60} h={60} lift={70 + 190 * rand(i * 2.3) + 24 * noise(f, i + 30)} foot={0} shadow={false}>
          <Layer edge={false}>
            <circle cx={0} cy={-30} r={22} fill="#fff2a0" opacity={0.24 * glow} />
            <circle cx={0} cy={-30} r={11} fill="#fff2a0" opacity={0.45 * glow} />
            <circle cx={0} cy={-30} r={5.5} fill="#fffbe2" opacity={glow} />
          </Layer>
        </Card>
      );
    })}
  </>
);

export const EndPops: React.FC<SceneProps> = (p) => {
  const { f, cue } = p;
  const brushing = hold(f, cue(4), cue(10) - 6, 10);
  const scrub = brushing * Math.sin(f * 0.62);
  const bye = ramp(f, cue(10) - 4, cue(10) + 8);
  const hop = hops(f, cue(10), cue(10) + 100, 26, 26);
  const hug = 1 - ramp(f, cue(4) - 8, cue(4) + 4);
  const foam = ramp(f, cue(5), cue(8)) * (1 - bye);
  return (
    <>
      <Card x={1230} y={24} w={200} h={200} lift={236 + 6 * wave(f, 90)} foot={0} shadow={false}>
        <Layer edge={false}>
          <circle cx={0} cy={-90} r={128 + 4 * wave(f, 40)} fill="#fff3bd" opacity={0.16} />
        </Layer>
        <Layer z={6}>
          <circle cx={0} cy={-90} r={78} fill="#fdf0b8" stroke="#e3cd7d" strokeWidth={3} />
          <circle cx={-26} cy={-112} r={14} fill="#f0dd94" />
          <circle cx={22} cy={-66} r={18} fill="#f0dd94" />
          <circle cx={30} cy={-120} r={8} fill="#f0dd94" />
        </Layer>
      </Card>
      <Tree x={170} y={170} f={f} seed={2} night fruit />
      <Banana x={430} y={150} f={f} seed={3} night />
      <Tree x={1450} y={180} f={f} seed={10} night />
      <Bush x={1220} y={150} f={f} seed={5} night />
      <Bush x={620} y={130} f={f} seed={7} night s={0.8} />
      <GigoHead
        x={800}
        y={310}
        s={1.22}
        f={f}
        open={0.1 + 0.22 * brushing + 0.1 * bye}
        mood={bye > 0.5 || hug > 0.6 ? "squint" : "happy"}
        gaze={{ x: 0.3 * wave(f, 70), y: 0.5 }}
        lift={hop.lift * 0.4}
        roll={1.8 * scrub + 2 * wave(f, 60)}
        shine={1}
        inMouth={
          foam > 0.02 ? (
            <MouthCard x={0} y={206} z={52} lean={84}>
              {Array.from({ length: 18 }, (_, i) => {
                const u = (f / 44 + rand(i * 2.7)) % 1;
                return (
                  <circle key={i} cx={(rand(i * 1.9) * 2 - 1) * 90 + 8 * Math.sin(u * 7 + i)} cy={4 - 60 * u} r={(7 + 10 * rand(i * 3.3)) * foam} fill="#ffffff" stroke="#a9dcee" strokeWidth={2} opacity={(1 - u) * 1.2} />
                );
              })}
            </MouthCard>
          ) : null
        }
      />
      <Timo
        f={f}
        x={465}
        y={500}
        s={1.22}
        lift={hop.lift}
        squash={hop.squash}
        mood={bye > 0.5 || hug > 0.6 ? "squint" : "happy"}
        head={-4 + 4 * wave(f, 60)}
        hands={[
          mixPt({ x: -54, y: -66 }, { x: -78 + 14 * wave(f, 14), y: -190 }, bye),
          mixPt(mixPt({ x: 72, y: -150 }, { x: 102 + 12 * scrub, y: -122 }, brushing), { x: 66, y: -170 }, bye),
        ]}
        hold={<g transform="scale(0.92)"><Toothbrush foam={foam} /></g>}
        holdAngle={10 - 82 * brushing * (1 - bye)}
        wag={0.5}
      />
      <Nila
        x={1165}
        y={490}
        s={1.02}
        f={f}
        lift={hop.lift * 0.6}
        squash={hop.squash}
        mood={bye > 0.5 || hug > 0.6 ? "squint" : "happy"}
        hands={[
          mixPt({ x: -138, y: -84 }, { x: -146 - 14 * wave(f, 14), y: -222 }, bye),
          mixPt(mixPt({ x: 140, y: -160 }, { x: 78 + 14 * scrub, y: -100 }, brushing), { x: 146, y: -190 }, bye),
        ]}
        hold={<Toothbrush color="#ff7fa5" foam={foam} />}
        holdAngle={8 - 88 * brushing * (1 - bye)}
        wiggle={0.5}
      />
      <Fireflies f={f} />
      <Fern x={90} y={430} f={f} seed={6} night />
      <Mushroom x={260} y={560} s={0.9} />
      <Blossom x={330} y={620} f={f} seed={4} />
      <Blossom x={1400} y={600} f={f} seed={9} color="#ffd45e" />
      <Fern x={1500} y={470} f={f} seed={8} night />
      {bye > 0
        ? Array.from({ length: 34 }, (_, i) => {
            const u = (f - cue(10) - (i % 9) * 3) / (86 + 40 * rand(i));
            if (u <= 0 || u >= 1) return null;
            return (
              <Card key={i} x={120 + rand(i * 7.7) * 1360 + 30 * Math.sin(u * 9 + i)} y={90 + rand(i * 3.9) * 520} w={30} h={30} lift={620 * (1 - u)} foot={0} at={0} tilt={260 * u + i * 40} opacity={u > 0.9 ? (1 - u) * 10 : 1}>
                <Layer edge={false}>
                  <rect x={-9} y={-20} width={18} height={12} rx={3} fill={["#ff6f59", "#ffd45e", "#5fc0df", "#8fd06a", "#ff9db4"][i % 5]} />
                </Layer>
              </Card>
            );
          })
        : null}
    </>
  );
};
