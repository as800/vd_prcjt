import React from "react";
import { bezier, loop01, ramp, rand, wave } from "./anim";
import {
  BananaTree,
  Bush,
  Butterfly,
  Cloud,
  driftX,
  FarBird,
  Flower,
  Kuku,
  kukuHand,
  KiteString,
  Lala,
  lalaHand,
  LeafKite,
  LeafKiteBody,
  PaperKite,
  Pipit,
  pipitBeak,
  RoundTree,
  Sun,
  Tuft,
  useUid,
} from "./characters";

/**
 * Every spread is one 1600 × 620 illustration (left page 0–800, right page 800–1600).
 * f: frames since the spread first appeared (the start of the page turn onto it).
 * cue(i): the frame (same clock) at which the narrator starts word i of the page text.
 */
export type SceneProps = {
  readonly f: number;
  readonly cue: (word: number) => number;
};

export const SPREAD_W = 1600;
export const SPREAD_H = 620;

const Svg: React.FC<{ readonly children: React.ReactNode; readonly w?: number }> = ({
  children,
  w = SPREAD_W,
}) => (
  <svg
    viewBox={`0 0 ${w} ${SPREAD_H}`}
    width="100%"
    height="100%"
    preserveAspectRatio="xMidYMid slice"
    style={{ position: "absolute", inset: 0, display: "block" }}
  >
    {children}
  </svg>
);

const Sky: React.FC<{ readonly stops: readonly string[]; readonly w?: number }> = ({
  stops,
  w = SPREAD_W,
}) => {
  const id = useUid();
  return (
    <>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        {stops.map((c, i) => (
          <stop key={c + i} offset={i / (stops.length - 1)} stopColor={c} />
        ))}
      </linearGradient>
      <rect x={0} y={0} width={w} height={SPREAD_H} fill={`url(#${id}-sky)`} />
    </>
  );
};

/** Ripples that grow and fade on the water. */
const Ripples: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly offset?: number;
  readonly color?: string;
}> = ({ x, y, f, offset = 0, color = "rgba(255,255,255,0.7)" }) => (
  <g>
    {[0, 0.5].map((o) => {
      const p = loop01(f, 110, offset + o * 110);
      return (
        <ellipse
          key={o}
          cx={x}
          cy={y}
          rx={10 + p * 70}
          ry={3 + p * 14}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          opacity={(1 - p) * 0.9}
        />
      );
    })}
  </g>
);

const Twinkles: React.FC<{
  readonly f: number;
  readonly n: number;
  readonly area: readonly [number, number, number, number];
  readonly seed?: number;
  readonly color?: string;
  readonly size?: number;
}> = ({ f, n, area, seed = 0, color = "#fff7cf", size = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = area[0] + rand(seed + i * 3.1) * (area[2] - area[0]);
      const y = area[1] + rand(seed + i * 7.7) * (area[3] - area[1]);
      const r = (1.5 + rand(seed + i * 1.3) * 2.5) * size;
      const o = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(f / (9 + (i % 5) * 3) + i * 2.1));
      return (
        <g key={i} transform={`translate(${x} ${y})`} opacity={o}>
          <circle r={r} fill={color} />
          {r > 3 ? (
            <path
              d={`M 0 ${-r * 3} L ${r * 0.5} 0 L 0 ${r * 3} L ${-r * 0.5} 0 Z M ${-r * 3} 0 L 0 ${r * 0.5} L ${r * 3} 0 L 0 ${-r * 0.5} Z`}
              fill={color}
            />
          ) : null}
        </g>
      );
    })}
  </g>
);

/** Wind streaks blowing left to right. */
const WindLines: React.FC<{ readonly f: number; readonly strength: number }> = ({
  f,
  strength,
}) => (
  <g opacity={strength} fill="none" stroke="rgba(255,255,255,0.85)" strokeLinecap="round">
    {Array.from({ length: 9 }, (_, i) => {
      const y = 70 + i * 52 + 20 * Math.sin(i * 2.3);
      const x = driftX(i * 230, f, 26 + (i % 3) * 8, 2000) - 200;
      return (
        <path
          key={i}
          d={`M ${x} ${y} q 60 -18 120 0 t 120 0 q 30 -4 34 -28 q 0 -18 -18 -14`}
          strokeWidth={4 - (i % 3)}
        />
      );
    })}
  </g>
);

// ======================================================================== cover

export const CoverScene: React.FC<{ readonly f: number }> = ({ f }) => {
  const kx = 200 + 14 * wave(f, 90);
  const ky = 300 + 10 * wave(f, 70, 1);
  const hand = kukuHand(500, 580, 1.3, 1);
  return (
    <Svg w={800}>
      <Sky w={800} stops={["#9ed8ea", "#cdeef0", "#fdf1d2"]} />
      <Sun x={706} y={262} f={f} r={32} />
      <Cloud x={driftX(80, f, 0.25, 1000)} y={120} s={0.6} />
      <Cloud x={driftX(560, f, 0.18, 1000)} y={330} s={0.45} opacity={0.9} />
      <RoundTree x={720} y={470} f={f} s={0.55} seed={1} />
      <path d="M -10 470 C 150 380 330 380 470 440 C 600 400 720 390 820 420 L 820 640 L -10 640 Z" fill="#a3d58a" />
      <path d="M -10 520 C 200 470 420 470 820 500 L 820 640 L -10 640 Z" fill="#7fc06a" />
      <KiteString from={hand} to={{ x: kx, y: ky }} sag={60} />
      <LeafKite x={kx} y={ky} f={f} s={0.95} r={-12 + 5 * wave(f, 80)} />
      <Kuku x={500} y={580} f={f} s={1.3} hold={1} look={22} seed={4} />
      <Flower x={110} y={590} f={f} color="#f7a6b8" s={1.1} seed={1} />
      <Flower x={170} y={605} f={f} color="#ffd166" s={0.9} seed={2} />
      <Flower x={740} y={600} f={f} color="#b9a3f5" s={1} seed={3} />
      <Tuft x={60} y={620} f={f} s={1.3} seed={1} />
      <Tuft x={380} y={622} f={f} s={1.2} seed={2} />
      <Tuft x={700} y={624} f={f} s={1.3} seed={3} />
      <Butterfly x={220 + 30 * wave(f, 80)} y={470 + 20 * wave(f, 50)} f={f} s={0.9} color="#ffcf5a" />
    </Svg>
  );
};

// ======================================================================== s1 lake

export const LakeScene: React.FC<SceneProps> = ({ f }) => (
  <Svg>
    <Sky stops={["#a2d9ea", "#d4eef0", "#fde8c4"]} />
    <Sun x={1440} y={110} f={f} r={44} />
    <Cloud x={driftX(200, f, 0.3)} y={110} s={0.75} />
    <Cloud x={driftX(900, f, 0.22)} y={70} s={0.55} opacity={0.9} />
    <Cloud x={driftX(1500, f, 0.26)} y={200} s={0.5} opacity={0.85} />
    {/* far hills and Bukit Angin */}
    <path d="M -10 380 C 200 330 420 340 640 370 L 640 420 L -10 420 Z" fill="#b9dca0" />
    <path d="M 840 400 C 1000 260 1180 210 1320 220 C 1450 228 1560 300 1620 340 L 1620 640 L 840 640 Z" fill="#94c97c" />
    <RoundTree x={1040} y={330} f={f} s={0.55} seed={1} />
    <RoundTree x={1560} y={350} f={f} s={0.6} seed={2} />
    <Bush x={1140} y={430} s={0.6} />
    <path d="M 1180 232 C 1230 222 1290 218 1340 224" stroke="#7db666" strokeWidth={6} fill="none" strokeLinecap="round" />
    {/* tiny kites over the hill */}
    {[
      { x: 1160, y: 120, c: ["#ff8a80", "#ffd166"] as const, h: { x: 1215, y: 226 } },
      { x: 1330, y: 70, c: ["#7cc6fe", "#ffffff"] as const, h: { x: 1300, y: 220 } },
      { x: 1480, y: 140, c: ["#c39bd3", "#ffe08a"] as const, h: { x: 1390, y: 232 } },
    ].map((k, i) => {
      const kx = k.x + 10 * wave(f, 60 + i * 13, i);
      const ky = k.y + 8 * wave(f, 50 + i * 7, i * 2);
      return (
        <g key={i}>
          <KiteString from={k.h} to={{ x: kx, y: ky }} sag={18} color="rgba(70,60,45,0.45)" />
          <PaperKite x={kx} y={ky} f={f + i * 20} s={0.38} r={-10 + 12 * wave(f, 55 + i * 9, i)} colors={k.c} />
        </g>
      );
    })}
    {/* lake */}
    <path d="M -10 420 C 300 400 700 405 1000 430 C 1060 470 1010 540 900 600 L -10 640 Z" fill="#69b3c7" />
    <path d="M -10 470 C 300 450 650 455 940 480 C 960 520 900 570 800 640 L -10 640 Z" fill="#5aa4bb" />
    {[0, 1, 2, 3, 4].map((i) => (
      <path
        key={i}
        d={`M ${120 + i * 160 + 14 * wave(f, 70, i)} ${445 + (i % 2) * 40} l 70 0`}
        stroke="rgba(255,255,255,0.55)"
        strokeWidth={4}
        strokeLinecap="round"
      />
    ))}
    <Ripples x={260} y={520} f={f} />
    <Ripples x={760} y={470} f={f} offset={40} />
    {/* lily pads */}
    <g>
      <path d="M 150 560 a 46 16 0 1 0 8 -16 l -10 14 z" fill="#4f9a55" />
      <path d="M 380 590 a 40 14 0 1 0 8 -14 l -10 12 z" fill="#4f9a55" />
      <g transform={`translate(170 548) rotate(${3 * wave(f, 90)})`}>
        {[0, 60, 120, 180, 240, 300].map((d) => (
          <ellipse key={d} cx={0} cy={-9} rx={5} ry={10} fill="#f7b3c6" transform={`rotate(${d})`} />
        ))}
        <circle r={5} fill="#ffd166" />
      </g>
    </g>
    {/* dragonfly */}
    <g transform={`translate(${430 + 170 * wave(f, 300)} ${390 + 30 * wave(f, 110)})`}>
      <path d="M -26 0 L 18 0" stroke="#3c7fa8" strokeWidth={4} strokeLinecap="round" />
      <circle cx={20} cy={0} r={5} fill="#3c7fa8" />
      <g opacity={0.6 + 0.4 * Math.sin(f * 1.4)}>
        <ellipse cx={6} cy={-10} rx={5} ry={13} fill="rgba(220,245,255,0.8)" transform="rotate(25 6 -10)" />
        <ellipse cx={-2} cy={-10} rx={5} ry={13} fill="rgba(220,245,255,0.8)" transform="rotate(-25 -2 -10)" />
      </g>
    </g>
    {/* reeds */}
    {[40, 70, 100, 1530, 1565].map((x, i) => (
      <g key={x} transform={`translate(${x} 640) rotate(${3 * wave(f, 80 + i * 9, i)})`}>
        <path d={`M 0 0 Q -4 -110 ${4 + i} -${190 - i * 12}`} stroke="#5f8f43" strokeWidth={5} fill="none" />
        <rect x={-2 + i * 0.6} y={-(190 - i * 12) - 10} width={12} height={44} rx={6} fill="#8a5a33" />
      </g>
    ))}
    {/* bank and rock with Kuku */}
    <path d="M 860 640 C 900 560 1000 520 1120 520 C 1300 515 1460 500 1620 480 L 1620 640 Z" fill="#86c06a" />
    <path d="M 420 520 C 440 470 560 455 650 470 C 710 480 720 530 690 560 L 430 565 Z" fill="#a9a293" />
    <path d="M 450 505 C 500 478 580 470 640 480" stroke="#c9c2b2" strokeWidth={6} fill="none" strokeLinecap="round" />
    <Kuku x={560} y={505} f={f} s={0.95} look={24} seed={11} />
    <Bush x={1480} y={520} s={0.9} />
    <Flower x={1200} y={560} f={f} color="#f7a6b8" seed={2} />
    <Flower x={1420} y={540} f={f} color="#ffd166" seed={4} s={0.9} />
    <Tuft x={1000} y={600} f={f} s={1.2} seed={1} />
    <Tuft x={1300} y={590} f={f} s={1.1} seed={5} />
    <Tuft x={1520} y={600} f={f} s={1.3} seed={3} />
  </Svg>
);

// ======================================================================== s2 hill

export const HillScene: React.FC<SceneProps> = ({ f, cue }) => {
  const kuX = 150 + f * 0.12;
  const lalaX = 1250;
  const lalaY = 282;
  const hand = lalaHand(lalaX, lalaY, 0.92);
  const kite1 = { x: 990 + 14 * wave(f, 70), y: 84 + 10 * wave(f, 60, 1) };
  const pip = { x: 1440 + 50 * wave(f, 160), y: 190 + 26 * wave(f, 90, 1) };
  const beak = pipitBeak(pip.x, pip.y, 0.85);
  const kite2 = { x: 1500 + 10 * wave(f, 66, 2), y: 60 + 8 * wave(f, 54) };
  const ayo = ramp(f, cue(14) - 4, cue(14) + 8);
  const ayoOut = 1 - ramp(f, cue(17) + 20, cue(17) + 32);
  const lalaWave = f > cue(1) && f < cue(4) + 10;
  const pipLoop = ramp(f, cue(5), cue(5) + 40);
  return (
    <Svg>
      <Sky stops={["#97d2ee", "#c9ebf4", "#eef8ef"]} />
      <Sun x={640} y={86} f={f} r={40} />
      <Cloud x={driftX(500, f, 0.28)} y={130} s={0.7} />
      <Cloud x={driftX(1150, f, 0.2)} y={210} s={0.5} opacity={0.9} />
      <path d="M -10 560 C 300 470 650 420 900 360 C 1100 312 1250 300 1620 330 L 1620 640 L -10 640 Z" fill="#aed993" />
      <path d="M -10 600 C 350 540 760 440 1100 330 C 1220 292 1330 280 1620 300 L 1620 640 L -10 640 Z" fill="#8ecb74" />
      <RoundTree x={1480} y={330} f={f} s={0.6} seed={3} />
      <RoundTree x={1060} y={400} f={f} s={0.5} seed={2} />
      <Bush x={1380} y={520} s={0.9} />
      <Bush x={620} y={600} s={0.8} />
      <RoundTree x={980} y={610} f={f} s={0.75} seed={1} />
      {/* path up the hill */}
      <path d="M 60 640 C 300 590 520 520 760 450 C 980 386 1120 320 1260 284" stroke="#ead7a6" strokeWidth={26} fill="none" strokeLinecap="round" />
      <path d="M 60 640 C 300 590 520 520 760 450 C 980 386 1120 320 1260 284" stroke="#dcc48d" strokeWidth={3} strokeDasharray="2 22" fill="none" strokeLinecap="round" />
      {/* kites */}
      <KiteString from={hand} to={kite1} sag={30} />
      <PaperKite x={kite1.x} y={kite1.y} f={f} s={0.7} r={-14 + 8 * wave(f, 60)} colors={["#ff8fa3", "#ffd166"]} />
      <KiteString from={beak} to={kite2} sag={20} />
      <PaperKite x={kite2.x} y={kite2.y} f={f + 30} s={0.6} r={8 + 8 * wave(f, 50, 1)} colors={["#7cc6fe", "#ffffff"]} />
      <Lala x={lalaX} y={lalaY} f={f} s={0.92} hop={lalaWave ? 22 : 10} hopPeriod={lalaWave ? 14 : 26} arms="hold" seed={21} />
      <g transform={`rotate(${pipLoop * 360} ${pip.x} ${pip.y + 30})`}>
        <Pipit x={pip.x} y={pip.y} f={f} s={0.85} flying />
      </g>
      {/* speech bubble */}
      <g opacity={ayo * ayoOut} transform={`translate(1130 262) scale(${0.6 + 0.4 * ayo})`}>
        <path d="M -78 -40 Q -78 -64 -54 -64 L 54 -64 Q 78 -64 78 -40 L 78 -8 Q 78 16 54 16 L 30 16 L 52 44 L 8 16 L -54 16 Q -78 16 -78 -8 Z" fill="#fffdf5" stroke="#5a4a3a" strokeWidth={3} />
        <text x={0} y={-15} textAnchor="middle" fontFamily="Fredoka" fontWeight={700} fontSize={30} fill="#d9534f">
          Ayo, Kuku!
        </text>
      </g>
      {/* Kuku far below */}
      <Kuku x={kuX} y={600} f={f} s={0.62} walk={0.09} look={20} seed={12} />
      <Flower x={420} y={575} f={f} color="#f7a6b8" seed={1} />
      <Flower x={700} y={500} f={f} color="#ffd166" seed={2} s={0.9} />
      <Flower x={980} y={420} f={f} color="#b9a3f5" seed={3} s={0.8} />
      <Tuft x={560} y={560} f={f} seed={4} />
      <Tuft x={880} y={470} f={f} seed={5} s={0.9} />
      <Tuft x={1440} y={330} f={f} seed={6} s={0.8} />
      <Butterfly x={360 + 40 * wave(f, 90)} y={470 + 24 * wave(f, 60)} f={f} color="#ffcf5a" />
    </Svg>
  );
};

// ======================================================================== s3 night

export const NightScene: React.FC<SceneProps> = ({ f }) => {
  const id = useUid();
  const flicker = 0.85 + 0.15 * Math.sin(f * 0.9) * Math.sin(f * 0.37 + 1);
  const needle = 10 * Math.sin(f * 0.22);
  return (
    <Svg>
      <Sky stops={["#18244d", "#2b3a6c", "#4e5a8c"]} />
      <Twinkles f={f} n={46} area={[20, 20, 1580, 330]} seed={5} />
      {/* moon */}
      <radialGradient id={`${id}-moon`}>
        <stop offset="0.25" stopColor="rgba(255,245,200,0.5)" />
        <stop offset="1" stopColor="rgba(255,245,200,0)" />
      </radialGradient>
      <circle cx={1380} cy={110} r={150} fill={`url(#${id}-moon)`} />
      <circle cx={1380} cy={110} r={48} fill="#fff4cf" />
      <circle cx={1366} cy={100} r={9} fill="#efe0b0" />
      <circle cx={1394} cy={126} r={6} fill="#efe0b0" />
      {/* hills */}
      <path d="M -10 400 C 250 330 520 340 760 380 C 1000 330 1300 320 1620 370 L 1620 640 L -10 640 Z" fill="#2c3b66" />
      {/* lake with moon path */}
      <path d="M -10 450 C 250 430 520 440 700 470 C 640 540 520 600 -10 640 Z" fill="#26375f" />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M ${330 + 18 * Math.sin(f / 15 + i) - i * 10} ${470 + i * 26} l ${60 - i * 8} 0`}
          stroke="#fff1bf"
          strokeWidth={4}
          opacity={0.55 - i * 0.1}
          strokeLinecap="round"
        />
      ))}
      <path d="M 640 640 C 700 520 900 480 1120 486 C 1320 490 1480 470 1620 460 L 1620 640 Z" fill="#2e4d3b" />
      <BananaTree x={1500} y={560} f={f} s={1.05} dark />
      {/* lantern glow */}
      <radialGradient id={`${id}-lamp`}>
        <stop offset="0" stopColor="rgba(255,205,110,0.75)" />
        <stop offset="0.45" stopColor="rgba(255,190,90,0.25)" />
        <stop offset="1" stopColor="rgba(255,190,90,0)" />
      </radialGradient>
      <circle cx={1270} cy={470} r={260 * flicker} fill={`url(#${id}-lamp)`} />
      <g transform="translate(1270 520)">
        <path d="M -16 -62 Q 0 -86 16 -62" stroke="#3a2e22" strokeWidth={4} fill="none" />
        <rect x={-22} y={-62} width={44} height={60} rx={8} fill="#ffd98a" stroke="#3a2e22" strokeWidth={4} />
        <ellipse cx={0} cy={-30} rx={9 * flicker} ry={15 * flicker} fill="#ff9d3b" />
        <rect x={-26} y={-6} width={52} height={10} rx={4} fill="#3a2e22" />
      </g>
      {/* Kuku stitching the leaf kite */}
      <g transform="translate(990 450) rotate(-18)">
        <LeafKiteBody f={f} />
      </g>
      <Kuku x={1110} y={540} f={f} s={0.95} hold={0.55 + 0.12 * Math.sin(f * 0.22)} look={-6} seed={13} />
      {/* needle and thread */}
      <g transform={`translate(1046 ${440 + needle})`}>
        <path d={`M 0 0 Q -40 ${30 - needle} -70 ${10 - needle * 0.5}`} stroke="#fbf3d9" strokeWidth={2} fill="none" />
        <path d="M -3 -12 L 3 -12 L 1 14 L -1 14 Z" fill="#d8dde6" />
      </g>
      {/* bamboo sticks and spare leaf */}
      <path d="M 860 590 L 1010 570" stroke="#d9b56d" strokeWidth={7} strokeLinecap="round" />
      <path d="M 870 605 L 1000 598" stroke="#c9a55d" strokeWidth={6} strokeLinecap="round" />
      {/* fireflies */}
      {Array.from({ length: 12 }, (_, i) => {
        const fx = 300 + rand(i * 2.7) * 1200 + 40 * Math.sin(f / (40 + i * 3) + i);
        const fy = 260 + rand(i * 5.3) * 260 + 30 * Math.sin(f / (30 + i * 2) + i * 2);
        const glow = 0.35 + 0.65 * Math.max(0, Math.sin(f / (11 + (i % 4) * 3) + i));
        return (
          <g key={i} opacity={glow}>
            <circle cx={fx} cy={fy} r={14} fill="rgba(230,255,140,0.25)" />
            <circle cx={fx} cy={fy} r={4.5} fill="#f4ff9e" />
          </g>
        );
      })}
      <Tuft x={720} y={620} f={f} color="#22392c" s={1.3} seed={1} />
      <Tuft x={1580} y={620} f={f} color="#22392c" s={1.2} seed={2} />
    </Svg>
  );
};

// ======================================================================== s4 journey

const PATH: [[number, number], [number, number], [number, number], [number, number]] = [
  [120, 610],
  [620, 600],
  [820, 330],
  [1330, 236],
];

export const JourneyScene: React.FC<SceneProps> = ({ f, cue }) => {
  const end = cue(20) + 30;
  const p = 0.04 + 0.92 * ramp(f, 10, end, (t) => t);
  const kp = bezier(p, ...PATH);
  const sunY = 250 - 140 * ramp(f, 0, end + 60, (t) => t);
  const pathD = `M ${PATH[0].join(" ")} C ${PATH[1].join(" ")} ${PATH[2].join(" ")} ${PATH[3].join(" ")}`;
  const arrived = ramp(f, end - 5, end + 10);
  return (
    <Svg>
      <Sky stops={["#f6b8a6", "#fbd3a8", "#fff1cc"]} />
      <Sun x={1500} y={sunY} f={f} r={52} color="#ffd27a" glow="rgba(255,200,120,0.55)" />
      <Cloud x={driftX(300, f, 0.2)} y={120} s={0.65} color="#fff3e6" shade="#f6d9cc" />
      <Cloud x={driftX(1000, f, 0.16)} y={70} s={0.45} color="#fff3e6" shade="#f6d9cc" />
      {[0, 1, 2].map((i) => (
        <FarBird key={i} x={driftX(200 + i * 60, f, 1.2, 2000)} y={300 + i * 18 + 6 * Math.sin(f / 20 + i)} f={f + i * 5} s={0.9} color="#7a5a6a" />
      ))}
      <path d="M -10 420 C 300 380 600 400 900 330 C 1100 270 1250 220 1360 220 C 1460 222 1550 260 1620 290 L 1620 640 L -10 640 Z" fill="#b8d98d" />
      <path d="M -10 520 C 300 470 600 450 900 380 C 1100 300 1250 250 1360 240 C 1460 244 1560 300 1620 320 L 1620 640 L -10 640 Z" fill="#9ccc78" />
      <RoundTree x={1530} y={330} f={f} s={0.55} seed={1} />
      <RoundTree x={1110} y={560} f={f} s={0.8} seed={2} />
      <Bush x={1300} y={470} s={0.8} />
      <Bush x={640} y={470} s={0.6} />
      <path d={pathD} stroke="#f1dcae" strokeWidth={30} fill="none" strokeLinecap="round" />
      {/* footprints behind Kuku */}
      {Array.from({ length: 40 }, (_, i) => {
        const t = 0.04 + i * 0.024;
        if (t > p - 0.03) return null;
        const q = bezier(t, ...PATH);
        return <ellipse key={i} cx={q.x} cy={q.y + (i % 2 ? 6 : -4)} rx={5} ry={3} fill="#cdb488" />;
      })}
      {/* summit flag */}
      <g transform="translate(1350 222)">
        <path d="M 0 0 L 0 -70" stroke="#7a5a3a" strokeWidth={5} />
        <path d={`M 0 -70 Q 24 ${-62 + 5 * wave(f, 20)} 46 -58 Q 24 ${-50 + 5 * wave(f, 20, 1)} 0 -44 Z`} fill="#ff8a80" />
      </g>
      <Kuku x={kp.x} y={kp.y + 8} f={f} s={0.78} walk={0.13 * (1 - arrived)} look={10 + 15 * arrived} kiteOnBack seed={14} />
      <Butterfly x={kp.x + 70 + 30 * wave(f, 50)} y={kp.y - 110 + 20 * wave(f, 34)} f={f} color="#ffb3c7" s={0.9} />
      <Butterfly x={kp.x - 80 + 20 * wave(f, 70)} y={kp.y - 150 + 16 * wave(f, 44)} f={f + 7} color="#ffe08a" s={0.7} />
      <Twinkles f={f} n={14} area={[60, 440, 1560, 620]} seed={9} color="#ffffff" size={0.8} />
      <Flower x={260} y={590} f={f} color="#f7a6b8" seed={1} s={1.1} />
      <Flower x={540} y={560} f={f} color="#ffffff" seed={2} />
      <Flower x={1080} y={420} f={f} color="#b9a3f5" seed={3} s={0.85} />
      <Flower x={1520} y={420} f={f} color="#ffd166" seed={4} s={0.9} />
      <Tuft x={400} y={600} f={f} seed={1} s={1.2} />
      <Tuft x={960} y={480} f={f} seed={2} />
      <Tuft x={1460} y={380} f={f} seed={3} s={0.9} />
    </Svg>
  );
};

// ======================================================================== s5 wind

export const WindScene: React.FC<SceneProps> = ({ f, cue }) => {
  const wind = 0.35 + 0.65 * ramp(f, cue(0) - 10, cue(2));
  const spin = ramp(f, cue(10) - 6, cue(14), (t) => t);
  const torn = ramp(f, cue(12), cue(12) + 8);
  const fall = ramp(f, cue(14) - 4, cue(14) + 70, (t) => t * t);
  const shake = (k: number) => 10 * wind * Math.sin(f * 0.9 + k);
  const k1 = {
    x: 1180 + shake(1) + 120 * spin + 60 * fall,
    y: 120 + shake(2) * 0.6 + 40 * spin + 620 * fall,
  };
  const k2 = {
    x: 1420 + shake(3) + 60 * spin + 90 * fall,
    y: 90 + shake(4) * 0.6 + 60 * spin + 640 * fall,
  };
  const lala = { x: 1010, y: 540 };
  const hand = lalaHand(lala.x, lala.y, 0.85);
  const pip = { x: 1300 + 30 * Math.sin(f / 9), y: 330 + 20 * Math.sin(f / 7) };
  const beak = pipitBeak(pip.x, pip.y, 0.75);
  const shocked = f > cue(10) - 10;
  return (
    <Svg>
      <Sky stops={["#86c4e2", "#b9e0ef", "#e2f3f4"]} />
      <Cloud x={driftX(100, f, 2.4)} y={120} s={0.7} />
      <Cloud x={driftX(800, f, 2.0)} y={60} s={0.5} />
      <Cloud x={driftX(1400, f, 2.8)} y={220} s={0.45} />
      <WindLines f={f} strength={wind} />
      <path d="M -10 470 C 300 430 600 420 900 440 C 1150 456 1400 440 1620 420 L 1620 640 L -10 640 Z" fill="#94c97a" />
      <path d="M -10 520 C 400 500 900 500 1620 490 L 1620 640 L -10 640 Z" fill="#82bd68" />
      <RoundTree x={1540} y={470} f={f} s={0.75} seed={4} wind={wind} />
      <Bush x={180} y={505} s={0.7} />
      {/* strings (they snap when the kites rip) */}
      {torn < 0.5 ? (
        <>
          <KiteString from={hand} to={k1} sag={20 - 30 * wind} />
          <KiteString from={beak} to={k2} sag={10} />
        </>
      ) : (
        <>
          <path d={`M ${hand.x} ${hand.y} q 20 30 10 70`} stroke="rgba(70,60,45,0.75)" strokeWidth={2} fill="none" />
          <path d={`M ${beak.x} ${beak.y} q 20 30 5 60`} stroke="rgba(70,60,45,0.75)" strokeWidth={2} fill="none" />
        </>
      )}
      <PaperKite x={k1.x} y={k1.y} f={f} s={0.66} r={-20 + 18 * wind * Math.sin(f * 0.5) + spin * 900} colors={["#ff8fa3", "#ffd166"]} torn={torn} gust={1 + wind} />
      <PaperKite x={k2.x} y={k2.y} f={f + 30} s={0.56} r={10 + 20 * wind * Math.sin(f * 0.6 + 1) - spin * 1100} colors={["#7cc6fe", "#ffffff"]} torn={torn} gust={1 + wind} />
      {/* flying leaves */}
      {Array.from({ length: 10 }, (_, i) => {
        const lx = driftX(i * 170, f, (9 + (i % 4) * 3) * wind, 2000) - 200;
        const ly = 140 + rand(i * 4.1) * 340 + 40 * Math.sin(f / 10 + i);
        return (
          <ellipse key={i} cx={0} cy={0} rx={11} ry={5} fill={i % 2 ? "#6aa84f" : "#a6cf6a"} transform={`translate(${lx} ${ly}) rotate(${f * (8 + i) + i * 40})`} />
        );
      })}
      <Kuku x={470} y={560} f={f} s={0.85} mood="squint" kiteOnBack look={-4} seed={15} />
      <Lala x={lala.x} y={lala.y} f={f} s={0.85} arms="hold" mood={shocked ? "surprised" : "squint"} wind={wind} seed={22} />
      <Pipit x={pip.x} y={pip.y} f={f} s={0.75} flying tilt={-20 + 25 * Math.sin(f / 6)} mood={shocked ? "surprised" : "squint"} />
      {[120, 300, 640, 820, 1180, 1500].map((x, i) => (
        <Tuft key={x} x={x} y={560 + (i % 2) * 40} f={f} wind={wind} seed={i} s={1.2} />
      ))}
      <Flower x={720} y={560} f={f} color="#f7a6b8" wind={wind} seed={1} />
      <Flower x={1560} y={540} f={f} color="#ffd166" wind={wind} seed={2} />
    </Svg>
  );
};

// ======================================================================== s6 the leaf kite flies

export const FlyScene: React.FC<SceneProps> = ({ f, cue }) => {
  const rise = ramp(f, 10, 90, (t) => 1 - (1 - t) ** 3);
  const kite = {
    x: 1220 + 20 * wave(f, 110) - 160 * (1 - rise),
    y: 140 + 12 * wave(f, 80, 1) + 200 * (1 - rise),
  };
  const kuku = { x: 440, y: 560 };
  const hand = kukuHand(kuku.x, kuku.y, 0.95, 1);
  const cheer = f > cue(16) - 6;
  const shine = ramp(f, cue(12) - 10, cue(12) + 20);
  const hebat = ramp(f, cue(16) - 4, cue(16) + 8);
  return (
    <Svg>
      <Sky stops={["#74bde8", "#a9daf2", "#e5f5fa"]} />
      <Sun x={1520} y={84} f={f} r={42} />
      <Cloud x={driftX(600, f, 0.35)} y={110} s={0.6} />
      <Cloud x={driftX(1300, f, 0.3)} y={260} s={0.5} opacity={0.9} />
      <path d="M -10 480 C 300 440 700 430 1000 450 C 1250 466 1450 450 1620 440 L 1620 640 L -10 640 Z" fill="#94c97a" />
      <RoundTree x={1500} y={470} f={f} s={0.7} seed={3} />
      <RoundTree x={900} y={470} f={f} s={0.5} seed={2} />
      <path d="M -10 530 C 400 510 900 510 1620 500 L 1620 640 L -10 640 Z" fill="#82bd68" />
      <KiteString from={hand} to={kite} sag={70} />
      <g opacity={shine}>
        <Twinkles f={f} n={10} area={[kite.x - 160, kite.y - 130, kite.x + 160, kite.y + 160]} seed={3} color="#fff9d6" size={1.4} />
      </g>
      <LeafKite x={kite.x} y={kite.y} f={f} s={1.25} r={-8 + 6 * wave(f, 100)} />
      <Pipit x={980 + 60 * wave(f, 120)} y={300 + 30 * wave(f, 80, 1)} f={f} s={0.7} flying tilt={-10} />
      <Kuku x={kuku.x} y={kuku.y} f={f} s={0.95} hold={1} look={30} seed={16} />
      <Lala x={190} y={566} f={f} s={0.8} hop={cheer ? 26 : 0} hopPeriod={16} arms={cheer ? "up" : "down"} seed={23} />
      <g opacity={hebat} transform={`translate(330 330) scale(${0.6 + 0.4 * hebat})`}>
        <path d="M -96 -40 Q -96 -64 -72 -64 L 72 -64 Q 96 -64 96 -40 L 96 -8 Q 96 16 72 16 L 10 16 L -14 46 L -20 16 L -72 16 Q -96 16 -96 -8 Z" fill="#fffdf5" stroke="#5a4a3a" strokeWidth={3} />
        <text x={0} y={-15} textAnchor="middle" fontFamily="Fredoka" fontWeight={700} fontSize={30} fill="#2f8a4a">
          Hebat, Kuku!
        </text>
      </g>
      {[80, 260, 520, 760, 1100, 1400].map((x, i) => (
        <Tuft key={x} x={x} y={590 + (i % 2) * 22} f={f} seed={i} s={1.2} />
      ))}
      <Flower x={840} y={580} f={f} color="#f7a6b8" seed={1} />
      <Flower x={1500} y={560} f={f} color="#b9a3f5" seed={2} />
    </Svg>
  );
};

// ======================================================================== s7 sunset together

const SUNSET_KITES = [
  { x: 660, y: 120, s: 0.55, hand: "kuku" },
  { x: 420, y: 330, s: 0.45, hand: "lala" },
  { x: 1000, y: 90, s: 0.62, hand: "pipit" },
  { x: 1260, y: 170, s: 0.5, hand: "off1" },
  { x: 1470, y: 70, s: 0.45, hand: "off2" },
] as const;

export const SunsetScene: React.FC<SceneProps> = ({ f }) => {
  const kuku = { x: 250, y: 560 };
  const lala = { x: 500, y: 560 };
  const pip = { x: 1120 + 30 * wave(f, 100), y: 320 + 20 * wave(f, 70) };
  const hands: Record<string, { x: number; y: number }> = {
    kuku: kukuHand(kuku.x, kuku.y, 0.8, 1),
    lala: lalaHand(lala.x, lala.y, 0.72),
    pipit: pipitBeak(pip.x, pip.y, 0.65),
    off1: lalaHand(1330, 590, 0.6),
    off2: pipitBeak(1490, 560, 0.6),
  };
  const sunY = 400 + 40 * ramp(f, 0, 600, (t) => t);
  return (
    <Svg>
      <Sky stops={["#5d4f94", "#b06c8e", "#f29a6e", "#fcd28a"]} />
      <Twinkles f={f} n={14} area={[20, 10, 1580, 120]} seed={8} />
      <Sun x={1180} y={sunY} f={f} r={70} color="#ffcf7a" glow="rgba(255,180,110,0.5)" />
      <Cloud x={driftX(300, f, 0.2)} y={150} s={0.6} color="#f7c2b6" shade="#e9a59b" opacity={0.85} />
      <Cloud x={driftX(1300, f, 0.15)} y={240} s={0.45} color="#f7c2b6" shade="#e9a59b" opacity={0.8} />
      {[0, 1, 2, 3].map((i) => (
        <FarBird key={i} x={driftX(700 + i * 50, f, 0.9, 2000)} y={200 + i * 14 + 5 * Math.sin(f / 18 + i)} f={f + i * 4} s={0.8} color="#4b3a5a" />
      ))}
      <path d="M -10 440 C 300 380 650 400 900 420 C 1150 380 1400 390 1620 420 L 1620 640 L -10 640 Z" fill="#8a6f9e" />
      <path d="M -10 520 C 400 480 900 480 1620 470 L 1620 640 L -10 640 Z" fill="#4f6a4f" />
      {SUNSET_KITES.map((k, i) => {
        const kx = k.x + 16 * wave(f, 80 + i * 11, i);
        const ky = k.y + 12 * wave(f, 66 + i * 7, i * 2);
        return (
          <g key={i}>
            <KiteString from={hands[k.hand]} to={{ x: kx, y: ky }} sag={40} color="rgba(60,40,50,0.6)" />
            <LeafKite x={kx} y={ky} f={f + i * 15} s={k.s} r={-10 + 10 * wave(f, 70 + i * 9, i)} />
          </g>
        );
      })}
      <Kuku x={kuku.x} y={kuku.y} f={f} s={0.8} hold={1} look={30} seed={17} />
      <Lala x={lala.x} y={lala.y} f={f} s={0.72} arms="hold" hop={8} hopPeriod={30} seed={24} />
      <Pipit x={pip.x} y={pip.y} f={f} s={0.65} flying />
      <Lala x={1330} y={590} f={f} s={0.6} arms="hold" fur="#c9a27e" furLine="#9c7a58" hop={6} hopPeriod={34} seed={25} />
      <Pipit x={1490} y={560} f={f} s={0.6} seed={9} />
      {[80, 380, 700, 1300, 1520].map((x, i) => (
        <Tuft key={x} x={x} y={600 + (i % 2) * 20} f={f} seed={i} s={1.2} color="#3e573f" />
      ))}
    </Svg>
  );
};

// ======================================================================== the end

export const EndScene: React.FC<SceneProps> = ({ f, cue }) => {
  const id = useUid();
  const tamat = ramp(f, cue(7) - 6, cue(7) + 14, (t) => 1 - (1 - t) ** 3);
  return (
    <Svg>
      <rect x={0} y={0} width={1600} height={620} fill="#fbf4e2" />
      {/* left page: little decorations around the moral */}
      <g opacity={0.9}>
        <g transform={`translate(400 130) rotate(${-10 + 6 * wave(f, 90)}) scale(0.5)`}>
          <LeafKiteBody f={f} />
        </g>
        <path d={`M 400 168 q 30 60 -10 120`} stroke="#8c7a5a" strokeWidth={2} strokeDasharray="6 6" fill="none" />
        <Twinkles f={f} n={8} area={[120, 80, 680, 560]} seed={2} color="#f2c14e" size={1.2} />
      </g>
      {/* right page: round vignette of Kuku waving */}
      <clipPath id={`${id}-vig`}>
        <circle cx={1200} cy={330} r={210} />
      </clipPath>
      <g clipPath={`url(#${id}-vig)`}>
        <rect x={980} y={110} width={440} height={440} fill="#a6dcee" />
        <Cloud x={1080 + 20 * wave(f, 200)} y={210} s={0.45} />
        <path d="M 980 440 C 1100 400 1300 400 1420 430 L 1420 560 L 980 560 Z" fill="#94c97a" />
        <KiteString from={kukuHand(1230, 500, 0.8, 1)} to={{ x: 1330, y: 230 }} sag={40} />
        <LeafKite x={1330 + 10 * wave(f, 80)} y={230 + 8 * wave(f, 60)} f={f} s={0.6} r={-8} />
        <Kuku x={1150} y={500} f={f} s={0.8} hold={1} waving look={18} seed={18} />
      </g>
      <circle cx={1200} cy={330} r={210} fill="none" stroke="#e7b75f" strokeWidth={8} strokeDasharray="2 14" strokeLinecap="round" />
      <g opacity={tamat} transform={`translate(1200 590) scale(${0.7 + 0.3 * tamat})`}>
        <path d="M -150 -46 L 150 -46 L 130 -16 L 150 14 L -150 14 L -130 -16 Z" fill="#e8806b" />
        <path d="M -150 -46 L 150 -46 L 130 -16 L 150 14 L -150 14 L -130 -16 Z" fill="none" stroke="#b85c4a" strokeWidth={3} />
        <text x={0} y={-2} textAnchor="middle" fontFamily="Fredoka" fontWeight={700} fontSize={40} letterSpacing={6} fill="#fff8ea">
          TAMAT
        </text>
      </g>
    </Svg>
  );
};
