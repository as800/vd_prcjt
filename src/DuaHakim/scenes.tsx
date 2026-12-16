import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import {
  GOAT_COLORS,
  GUARD,
  Goat,
  HAMID,
  Person,
  SCRIBE,
  YUSUF,
} from "./characters";
import { IdeaCards, TitleCard, Verse, Voices } from "./overlays";
import {
  Layer,
  Lift,
  Paper,
  Stage,
  vAt,
  camAt,
  clamp,
  ease,
  grapeLeafPath,
  mix,
  ridge,
  rng,
  type Pt,
} from "./paper";
import type { SceneTiming } from "./plan";
import {
  Cloud,
  Cypress,
  DAWN,
  DAY,
  Distance,
  GREY,
  Garden,
  Hall,
  Hoof,
  LUSH,
  NIGHT,
  RUINED,
  Rope,
  SUNSET,
  SkyBackdrop,
  mixSky,
  type GardenState,
  type Sky,
} from "./scenery";
import { FPS, audioData, sceneTiming } from "./timeline";

/* ================================================================ helpers */

/** Voice envelope (0..1) of whichever of these lines is playing now. */
const envAt = (T: SceneTiming, frame: number, ...ids: string[]) => {
  for (const id of ids) {
    const l = T.lines.find((x) => x.id === id);
    const env = audioData[id]?.env;
    if (!l || !env) {
      continue;
    }
    const i = frame - l.from;
    if (i >= 0 && i < env.length) {
      return env[i];
    }
  }
  return 0;
};

/** Local frame where subtitle chunk `k` of a line starts. */
const chunkAt = (T: SceneTiming, id: string, k: number) =>
  T.marks[id] + Math.round((audioData[id].segs[k]?.t0 ?? 0) * FPS);

/** Local frame where the words of a line end. */
const lineEnd = (T: SceneTiming, id: string) =>
  T.marks[id] + Math.round(audioData[id].speech * FPS);

/** Walk from x0 to x1 between frames f0 and f1; feet move with the distance covered. */
const walker = (
  frame: number,
  f0: number,
  f1: number,
  x0: number,
  x1: number,
  stride = 34,
) => {
  const x = interpolate(frame, [f0, f1], [x0, x1], {
    ...clamp,
    easing: Easing.inOut(Easing.quad),
  });
  const moving = frame > f0 && frame < f1;
  return { x, walk: moving ? Math.abs(x - x0) / stride : undefined };
};

/** Prophet's glow: a little light at rest, brighter while he speaks. */
const glowOf = (T: SceneTiming, frame: number, ...ids: string[]) => {
  const e = envAt(T, frame, ...ids);
  return 0.18 + e * 0.55;
};

const Burung: React.FC<{
  readonly volume?: number | ((f: number) => number);
}> = ({ volume = 0.32 }) => (
  <Audio
    name="Suara burung"
    src={staticFile("dua-hakim/sfx_burung.mp3")}
    loop
    volume={volume}
  />
);

const Ruang: React.FC = () => (
  <Audio
    name="Suasana balairung"
    src={staticFile("dua-hakim/sfx_balairung.mp3")}
    loop
    volume={0.5}
  />
);

const Sfx: React.FC<{
  readonly src: string;
  readonly at: number;
  readonly volume?: number;
}> = ({ src, at, volume = 0.6 }) => (
  <Audio
    name={src}
    src={staticFile(`dua-hakim/${src}.mp3`)}
    from={Math.max(0, Math.round(at))}
    volume={volume}
  />
);

// Where everyone stands in the audience hall.
const HALL_Y = 940;
const HAMID_X = 820;
const YUSUF_X = 560;
const SULAIMAN_X = 1290;
const THRONE_X = 1560;
const GOATS_YUSUF = [150, 270, 380, 450];
const GOATS_HAMID = [935, 1020, 1105, 1185];
const goatY = (i: number) => (i % 2 ? 992 : 970);

const Dawud: React.FC<{
  readonly glow: number;
  readonly sit?: number;
  readonly armFront?: number;
  readonly nod?: number;
  readonly x?: number;
}> = ({ glow, sit = 1, armFront = 12, nod = 0, x }) => (
  <Person
    x={x ?? mix(THRONE_X - 70, THRONE_X + 6, sit)}
    y={770}
    scale={1.04}
    flip
    pal={HAMID}
    silhouette
    glow={glow}
    sit={sit}
    armFront={armFront}
    armBack={sit > 0.5 ? 28 : -4}
    nod={nod}
    seed={41}
  />
);

const Sulaiman: React.FC<{
  readonly glow: number;
  readonly x?: number;
  readonly walk?: number;
  readonly armFront?: number;
  readonly nod?: number;
}> = ({ glow, x = SULAIMAN_X, walk, armFront = 8, nod = 0 }) => (
  <Person
    x={x}
    y={HALL_Y - 6}
    scale={0.98}
    flip
    pal={YUSUF}
    beard="short"
    silhouette
    glow={glow}
    walk={walk}
    armFront={armFront}
    armBack={-2}
    nod={nod}
    seed={42}
  />
);

const Sparkles: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly at: number;
  readonly n?: number;
}> = ({ x, y, at, n = 10 }) => {
  const frame = useCurrentFrame();
  const r = rng(Math.round(x));
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = r() * Math.PI * 2;
        const d = 40 + r() * 120;
        const t = (frame - at - i * 3) / 40;
        if (t < 0 || t > 1) {
          return null;
        }
        const px = x + Math.cos(a) * d * t;
        const py = y + Math.sin(a) * d * t - t * 40;
        const s = Math.sin(t * Math.PI) * (6 + (i % 3) * 3);
        return (
          <path
            key={i}
            d={`M ${px} ${py - s} L ${px + s * 0.3} ${py - s * 0.3} L ${px + s} ${py} L ${px + s * 0.3} ${py + s * 0.3} L ${px} ${py + s} L ${px - s * 0.3} ${py + s * 0.3} L ${px - s} ${py} L ${px - s * 0.3} ${py - s * 0.3} Z`}
            fill="#ffe9a6"
          />
        );
      })}
    </g>
  );
};

/* ================================================================ 0. Title */

export const JudulScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("judul");
  const end = T.marks.end;
  return (
    <AbsoluteFill style={{ backgroundColor: "#f6d7a9" }}>
      <Stage
        cam={camAt(frame, [
          [0, 960, 560, 1.0],
          [end, 960, 530, 1.07],
        ])}
      >
        <Garden
          sky={DAWN}
          st={LUSH}
          sunX={1380}
          sunY={ease(frame, [0, end], [480, 300])}
          rise={(i) => ({ at: 2 + i * 4, dist: 650 })}
        />
      </Stage>
      <TitleCard at={T.marks.n00_judul - 20} out={end + 40} />
      <Voices scene={T} noSubtitles={["n00_judul"]} />
      <Burung />
    </AbsoluteFill>
  );
};

/* ================================================================ 1. The garden in the morning */

const HoofCloseup: React.FC<{
  readonly start: number;
  readonly end: number;
}> = ({ start, end }) => {
  const frame = useCurrentFrame();
  const r = rng(12);
  const prints: { x: number; y: number; rot: number }[] = [];
  let x = 260;
  let y = 640;
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    prints.push({
      x: x + side * 10,
      y: y + side * 42,
      rot: 82 + (r() - 0.5) * 24,
    });
    x += 118;
    y += Math.sin(i * 0.7) * 22;
  }
  const camX = ease(frame, [start, end], [760, 1260], Easing.inOut(Easing.sin));
  const speed = (end - start) / 16;
  const debris = rng(4);
  return (
    <Stage cam={{ x: camX, y: 560, z: 1.05 }}>
      <Layer depth={1}>
        <rect x={-400} y={-200} width={2800} height={1500} fill="#b8946a" />
        {Array.from({ length: 140 }, (_, i) => (
          <ellipse
            key={i}
            cx={debris() * 2600 - 300}
            cy={debris() * 1200 - 60}
            rx={4 + debris() * 10}
            ry={3 + debris() * 6}
            fill={i % 3 ? "#a7835a" : "#cba77a"}
          />
        ))}
        <Lift level={2}>
          {[
            [420, 420, 30],
            [980, 860, 160],
            [1560, 380, 250],
            [2000, 820, 80],
          ].map(([lx, ly, rot], i) => (
            <g
              key={i}
              transform={`translate(${lx} ${ly}) rotate(${rot}) scale(2.4)`}
            >
              <path
                d={grapeLeafPath(22)}
                fill={i % 2 ? "#9b8a42" : "#7f8c3d"}
              />
              <path d="M -4 -6 L 6 2 L 0 8 Z" fill="#b8946a" />
            </g>
          ))}
          <ellipse cx={1290} cy={520} rx={40} ry={16} fill="#5b2d5e" />
          <ellipse cx={1320} cy={512} rx={14} ry={8} fill="#7a3f7e" />
          <path d="M 600 860 L 820 800 L 826 812 L 610 874 Z" fill="#7b5634" />
        </Lift>
        {prints.map((p, i) => {
          const at = start + 4 + i * speed * 0.85;
          const s = interpolate(frame - at, [0, 8], [0, 2.3], {
            ...clamp,
            easing: Easing.bezier(0.3, 1.4, 0.5, 1),
          });
          return <Hoof key={i} x={p.x} y={p.y} rot={p.rot} s={s} />;
        })}
      </Layer>
    </Stage>
  );
};

export const KebunScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("kebun");
  const m = T.marks;

  // Night falls, the garden is trampled, and morning comes grey.
  const pR = (frame - m.rusak) / (m.n02_rusak - m.rusak);
  const after = mixSky(DAWN, GREY, 0.6);
  let sky: Sky = DAY;
  let sunY = 250;
  if (pR >= 1) {
    sky = after;
    sunY = 330;
  } else if (pR > 0.6) {
    sky = mixSky(NIGHT, after, (pR - 0.6) / 0.4);
    sunY = mix(980, 330, Easing.out(Easing.quad)((pR - 0.6) / 0.4));
  } else if (pR > 0.35) {
    sky = NIGHT;
    sunY = 980;
  } else if (pR > 0) {
    sky = mixSky(DAY, NIGHT, Easing.inOut(Easing.quad)(pR / 0.35));
    sunY = mix(250, 980, pR / 0.35);
  }
  const moon = Math.max(0, Math.min(1, 1 - Math.abs(pR - 0.48) / 0.22));
  const st: GardenState =
    pR < 0.2
      ? LUSH
      : {
          ...RUINED,
          broken: ease(pR, [0.25, 0.75], [0, 1]),
          fall: Math.max(0.001, Math.min(1, (pR - 0.2) / 0.5)),
        };

  // Pak Hamid walks in, sees the damage, kneels; later stands and spots the goats.
  const shock = chunkAt(T, "n02_rusak", 1) + 10;
  const w = walker(frame, m.n02_rusak + 4, m.n02_rusak + 96, -180, 640);
  const kneel =
    frame < m.kawanan
      ? ease(frame, [m.berlutut, m.berlutut + 22], [0, 1])
      : ease(frame, [m.kawanan + 4, m.kawanan + 26], [1, 0]);
  const point = ease(frame, [m.kawanan + 40, m.kawanan + 56], [0, 1]);
  const armUp =
    ease(frame, [shock, shock + 8], [0, 1]) *
    (1 - ease(frame, [m.berlutut - 6, m.berlutut + 6], [0, 1]));
  const mood =
    frame >= m.d01_hamid ? "sad" : frame >= shock ? "worried" : "neutral";
  const sent2 = chunkAt(T, "d01_hamid", 1);
  const nod =
    frame < m.berlutut
      ? frame > shock
        ? -8
        : 0
      : frame < m.kawanan
        ? frame > sent2
          ? 4
          : 16
        : -4;

  const closeup = interpolate(
    frame,
    [m.jejak - 8, m.jejak + 4, m.kawanan - 6, m.kawanan + 6],
    [0, 1, 1, 0],
    clamp,
  );
  const cam = camAt(frame, [
    [0, 900, 540, 1.0],
    [m.rusak, 1000, 540, 1.04],
    [m.n02_rusak, 980, 540, 1.04],
    [m.n02_rusak + 100, 720, 610, 1.18],
    [m.berlutut, 700, 650, 1.3],
    [m.d01_hamid + 10, 680, 700, 1.55],
    [m.jejak, 690, 700, 1.6],
    [m.kawanan, 1180, 580, 1.12],
    [m.end, 1360, 570, 1.14],
  ]);
  // Portrait cut: from Pak Hamid across to the herd on the hill.
  const vx = vAt(frame, [
    [m.kawanan - 1, 0],
    [m.kawanan, -420],
    [m.kawanan + 46, -420],
    [m.kawanan + 100, 620],
  ]);
  // Birds fall silent through the night.
  const birdsVolume = (f: number) => {
    const p = (f - m.rusak) / (m.n02_rusak - m.rusak);
    return interpolate(p, [0, 0.25, 0.75, 1], [0.32, 0.04, 0.04, 0.32], clamp);
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#b8946a" }}>
      {closeup < 1 ? (
        <Stage cam={cam} vx={vx}>
          <Garden
            sky={sky}
            st={st}
            sunX={1500}
            sunY={sunY}
            moon={moon}
            herd={frame > m.jejak ? 1 : 0}
          >
            {frame > m.n02_rusak ? (
              <Person
                x={w.x}
                y={940}
                pal={HAMID}
                walk={w.walk}
                kneel={kneel}
                mood={mood}
                mouth={envAt(T, frame, "d01_hamid")}
                armFront={
                  mix(mix(6, 75, armUp), 85, point) +
                  (kneel > 0.5 ? 30 * kneel : 0)
                }
                armBack={mix(-4, 50, armUp)}
                nod={nod}
                holding={kneel > 0.6 && frame < m.kawanan ? "leaf" : undefined}
                seed={3}
              />
            ) : null}
          </Garden>
        </Stage>
      ) : null}
      {closeup > 0 ? (
        <AbsoluteFill style={{ opacity: closeup }}>
          <HoofCloseup start={m.jejak} end={m.kawanan} />
        </AbsoluteFill>
      ) : null}
      <Voices scene={T} />
      <Burung volume={birdsVolume} />
      <Sfx src="sfx_kambing1" at={m.kawanan + 24} volume={0.45} />
      <Sfx src="sfx_kambing2" at={m.kawanan + 78} volume={0.35} />
    </AbsoluteFill>
  );
};

/* ================================================================ 2. The complaint at the palace */

const PalaceOutside: React.FC<{
  readonly hamidX: number;
  readonly walk?: number;
}> = ({ hamidX, walk }) => {
  const frame = useCurrentFrame();
  const flag = (x: number, y: number, seed: number) => (
    <g>
      <path
        d={`M ${x} ${y} L ${x} ${y - 70}`}
        stroke="#6b4a2e"
        strokeWidth={4}
      />
      <path
        d={`M ${x} ${y - 70} Q ${x + 30} ${y - 78 + Math.sin(frame / 8 + seed) * 6} ${x + 60} ${y - 66} Q ${x + 30} ${y - 54 + Math.sin(frame / 8 + seed + 1) * 6} ${x} ${y - 46} Z`}
        fill="#b5302f"
      />
    </g>
  );
  return (
    <>
      <SkyBackdrop sky={DAY} sunX={420} sunY={210} />
      <Layer depth={0.06}>
        <Cloud x={1500 + ((frame * 0.3) % 600)} y={150} s={1} seed={3} />
        <Cloud x={700 - ((frame * 0.2) % 400)} y={230} s={0.7} seed={5} />
      </Layer>
      <Distance />
      <Layer depth={0.8}>
        <Paper
          d={ridge(-700, 2700, 720, 41, [
            [40, 900],
            [8, 200],
          ])}
          fill="#b7a36d"
          lift={2}
          shade
        />
        <Lift level={3}>
          {/* Walls with crenellations */}
          <path
            d={`M 520 720 L 520 470 ${Array.from({ length: 22 }, (_, i) => `L ${520 + i * 40} 470 L ${520 + i * 40} 450 L ${540 + i * 40} 450 L ${540 + i * 40} 470`).join(" ")} L 1400 470 L 1400 720 Z`}
            fill="#e2c48f"
          />
          <path d="M 520 520 L 1400 520" stroke="#c9a46a" strokeWidth={6} />
          {/* Towers */}
          {[520, 1400].map((tx) => (
            <g key={tx}>
              <rect
                x={tx - 60}
                y={340}
                width={120}
                height={380}
                fill="#ecd1a0"
              />
              <path
                d={`M ${tx - 66} 340 C ${tx - 66} 260 ${tx + 66} 260 ${tx + 66} 340 Z`}
                fill="#4f8a8b"
              />
              <rect
                x={tx - 16}
                y={420}
                width={32}
                height={50}
                rx={16}
                fill="#7a5a3a"
              />
            </g>
          ))}
          {/* Central hall with dome and great gate */}
          <rect x={760} y={380} width={400} height={340} fill="#f0d8a8" />
          <path d="M 790 380 C 790 220 1130 220 1130 380 Z" fill="#d9a441" />
          <path d="M 960 236 L 960 200" stroke="#d9a441" strokeWidth={8} />
          <circle cx={960} cy={196} r={10} fill="#d9a441" />
          <path
            d="M 880 720 L 880 560 C 880 490 1040 490 1040 560 L 1040 720 Z"
            fill="#6b4a2e"
          />
          <path d="M 960 720 L 960 520" stroke="#4e3420" strokeWidth={4} />
          <rect x={760} y={400} width={400} height={26} fill="#3f7f86" />
        </Lift>
        {flag(520, 270, 1)}
        {flag(1400, 270, 2)}
        <Cypress x={380} y={724} s={1.1} />
        <Cypress x={1540} y={724} s={1.2} />
      </Layer>
      <Layer depth={1}>
        <Paper
          d={ridge(-800, 2800, 860, 43, [[8, 500]])}
          fill="#c4a46e"
          lift={3}
          shade
        />
        <path
          d="M 880 726 C 900 790 860 900 760 1100 L 1160 1100 C 1060 900 1020 790 1040 726 Z"
          fill="#dcc394"
        />
        <Person
          x={hamidX}
          y={940}
          scale={0.62}
          pal={HAMID}
          walk={walk}
          seed={3}
          flip
        />
      </Layer>
    </>
  );
};

const MeasureShot: React.FC<{ readonly start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  const b = walker(frame, start + 6, start + 66, 640, 1170);
  const aHand: Pt = [520 + 92, 930 - 147];
  const bHand: Pt = [b.x - 60, 930 - 126];
  const write = Math.sin(frame / 3) * 10;
  const tally = Math.floor(
    interpolate(frame, [start + 30, start + 120], [0, 6], clamp),
  );
  return (
    <Stage cam={{ x: 930, y: 640, z: 1.22 }}>
      <Garden sky={mixSky(DAY, GREY, 0.4)} st={RUINED}>
        <Person
          x={520}
          y={930}
          pal={GUARD}
          headwear="helmet"
          beard="short"
          armFront={50}
          armBack={-6}
          seed={7}
        />
        <Person
          x={b.x}
          y={930}
          pal={GUARD}
          headwear="helmet"
          beard="short"
          walk={b.walk}
          armBack={-30}
          armFront={10}
          seed={8}
        />
        <Rope a={aHand} b={bHand} slack={12} />
        <Person
          x={1420}
          y={940}
          pal={SCRIBE}
          flip
          holding="scroll"
          armFront={48}
          armBack={20 + write}
          nod={14}
          seed={9}
        />
        <g transform="translate(1440 560) rotate(4)">
          <Lift level={2}>
            <rect
              x={-70}
              y={-50}
              width={150}
              height={100}
              rx={6}
              fill="#f6ebcf"
            />
          </Lift>
          {Array.from({ length: tally }, (_, i) => (
            <path
              key={i}
              d={
                i === 4
                  ? "M -54 -8 L 26 18"
                  : `M ${-44 + i * 18} -24 L ${-40 + i * 18} 30`
              }
              stroke="#5a3a22"
              strokeWidth={5}
              strokeLinecap="round"
            />
          ))}
        </g>
      </Garden>
    </Stage>
  );
};

export const IstanaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("istana");
  const m = T.marks;
  const s1 = chunkAt(T, "n03_istana", 1);
  const inside = frame >= s1;
  const measure = interpolate(frame, [m.ukur + 28, m.ukur + 40], [0, 1], clamp);

  // Outside: Pak Hamid walks up to the palace gate.
  const outWalk = walker(frame, 6, s1 - 4, 1300, 990, 22);

  // Inside: Pak Yusuf arrives with his goats.
  const y = walker(frame, s1 + 6, s1 + 100, -160, YUSUF_X);
  const bowY =
    frame > chunkAt(T, "d02_yusuf", 2) && frame < lineEnd(T, "d02_yusuf") + 20
      ? 1
      : 0;
  const raise = ease(frame, [m.ukur, m.ukur + 14], [0, 1]);
  const cam = inside
    ? camAt(frame, [
        [s1, 700, 640, 1.12],
        [s1 + 100, 620, 670, 1.22],
        [m.d02_yusuf + 10, 640, 690, 1.4],
        [m.d03_dawud - 4, 660, 690, 1.4],
        [m.d03_dawud + 26, 1420, 570, 1.45],
        [m.ukur + 30, 1440, 550, 1.55],
      ])
    : camAt(frame, [
        [0, 960, 560, 1.0],
        [s1, 960, 520, 1.14],
      ]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#d6b584" }}>
      {measure < 1 ? (
        <Stage cam={cam}>
          {inside ? (
            <Hall
              throneSeat={
                <Dawud
                  glow={glowOf(T, frame, "d03_dawud")}
                  armFront={mix(12, 150, raise)}
                  nod={frame > m.d03_dawud ? -4 : 6}
                />
              }
              stage={
                <>
                  <Sulaiman glow={0.16} />
                  <Person
                    x={HAMID_X}
                    y={HALL_Y}
                    pal={HAMID}
                    mood="worried"
                    lean={frame < s1 + 30 ? 10 : 4}
                    nod={10}
                    armFront={20}
                    seed={3}
                  />
                  <Person
                    x={y.x}
                    y={HALL_Y}
                    pal={YUSUF}
                    headwear="keffiyeh"
                    beard="short"
                    staff="crook"
                    walk={y.walk}
                    mood="worried"
                    mouth={envAt(T, frame, "d02_yusuf")}
                    lean={bowY * 12}
                    nod={6 + bowY * 14}
                    armFront={24}
                    seed={4}
                  />
                  {GOATS_YUSUF.map((gx, i) => {
                    const g = walker(
                      frame,
                      s1 + 20 + i * 8,
                      s1 + 120 + i * 8,
                      gx - 640,
                      gx,
                      20,
                    );
                    return (
                      <Goat
                        key={i}
                        x={g.x}
                        y={goatY(i)}
                        s={0.62}
                        walk={g.walk}
                        color={GOAT_COLORS[i][0]}
                        patch={GOAT_COLORS[i][1]}
                        graze={
                          g.walk === undefined && frame > s1 + 160
                            ? Math.sin(frame / 40 + i) > 0.6
                              ? 0.4
                              : 0
                            : 0
                        }
                        seed={i + 1}
                      />
                    );
                  })}
                </>
              }
            />
          ) : (
            <PalaceOutside hamidX={outWalk.x} walk={outWalk.walk} />
          )}
        </Stage>
      ) : null}
      {measure > 0 ? (
        <AbsoluteFill style={{ opacity: measure }}>
          <MeasureShot start={m.ukur + 28} />
        </AbsoluteFill>
      ) : null}
      <Voices scene={T} />
      {inside ? <Ruang /> : <Burung volume={0.2} />}
      <Sfx src="sfx_kambing3" at={s1 + 50} volume={0.35} />
    </AbsoluteFill>
  );
};

/* ================================================================ 3. Dawud's ruling */

export const PutusanScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("putusan");
  const m = T.marks;
  const toSulaiman = chunkAt(T, "n04_sulaiman", 1);
  const cam = camAt(frame, [
    [0, 1470, 560, 1.75],
    [m.d05_hamid - 1, 1500, 540, 1.95],
    [m.d05_hamid, 700, 700, 1.45],
    [m.serah, 720, 700, 1.42],
    [m.serah + 100, 860, 720, 1.25],
    [toSulaiman, 860, 720, 1.25],
    [toSulaiman + 40, 1250, 620, 1.6],
    [m.end, 1270, 610, 1.68],
  ]);
  const think = Math.sin(frame / 50) * 3;
  return (
    <AbsoluteFill style={{ backgroundColor: "#d6b584" }}>
      <Stage cam={cam}>
        <Hall
          throneSeat={
            <Dawud
              glow={glowOf(T, frame, "d04_dawud")}
              nod={10 + think}
              armFront={30}
            />
          }
          stage={
            <>
              <Sulaiman
                glow={
                  frame > toSulaiman ? 0.3 + Math.sin(frame / 12) * 0.08 : 0.16
                }
                nod={frame > toSulaiman ? 6 : 0}
              />
              <Person
                x={HAMID_X}
                y={HALL_Y}
                pal={HAMID}
                mood="bitter"
                mouth={envAt(T, frame, "d05_hamid")}
                nod={frame > m.d05_hamid ? 14 : 8}
                lean={
                  frame > m.d05_hamid && frame < lineEnd(T, "d05_hamid") ? 5 : 2
                }
                armFront={18}
                seed={3}
              />
              <Person
                x={YUSUF_X}
                y={HALL_Y}
                pal={YUSUF}
                headwear="keffiyeh"
                beard="short"
                staff="crook"
                mood="sad"
                nod={ease(frame, [m.serah - 10, m.serah + 10], [8, 24])}
                lean={ease(frame, [m.serah - 10, m.serah + 10], [0, 6])}
                armFront={24}
                seed={4}
              />
              {GOATS_YUSUF.map((gx, i) => {
                const g = walker(
                  frame,
                  m.serah + 6 + i * 10,
                  m.serah + 110 + i * 10,
                  gx,
                  GOATS_HAMID[i],
                  22,
                );
                return (
                  <Goat
                    key={i}
                    x={g.x}
                    y={goatY(i)}
                    s={0.62}
                    walk={g.walk}
                    color={GOAT_COLORS[i][0]}
                    patch={GOAT_COLORS[i][1]}
                    seed={i + 1}
                  />
                );
              })}
            </>
          }
        />
      </Stage>
      <Voices scene={T} />
      <Ruang />
      <Sfx src="sfx_kambing2" at={m.serah + 30} volume={0.3} />
    </AbsoluteFill>
  );
};

/* ================================================================ 4. Sulaiman speaks */

export const SulaimanScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("sulaiman");
  const m = T.marks;
  const w = walker(frame, 8, m.d06_sulaiman - 4, SULAIMAN_X, 1140, 28);
  const d06c1 = chunkAt(T, "d06_sulaiman", 1);
  const d06c3 = chunkAt(T, "d06_sulaiman", 3);
  const starts = [0, 1, 2, 3].map((k) => chunkAt(T, "d07_sulaiman", k));
  const ayat = chunkAt(T, "n05_hikmah", 1);
  const gesture =
    ease(frame, [d06c1, d06c1 + 10], [0, 1]) *
      (1 - ease(frame, [d06c3 - 30, d06c3 - 10], [0, 1])) +
    ease(frame, [d06c3, d06c3 + 10], [0, 0.7]) *
      (1 - ease(frame, [m.angguk - 10, m.angguk + 6], [0, 1]));
  const nodPhase = (frame - m.angguk) / (m.usul - m.angguk);
  const nod =
    nodPhase > 0 && nodPhase < 1
      ? Math.sin(nodPhase * Math.PI * 2) ** 2 * 16
      : 0;
  const beam = ease(frame, [ayat, ayat + 40], [1, 1.8]);
  const cam = camAt(frame, [
    [0, 1290, 600, 1.75],
    [m.d06_sulaiman, 1170, 620, 1.65],
    [chunkAt(T, "d06_sulaiman", 2), 1330, 600, 1.35],
    [m.angguk, 1360, 590, 1.38],
    [m.usul, 1200, 600, 1.25],
    [m.renung, 1220, 600, 1.25],
    [m.n05_hikmah + 20, 1470, 560, 1.7],
    [ayat, 1480, 560, 1.72],
    [ayat + 70, 1250, 520, 1.22],
    [m.end, 1240, 520, 1.2],
  ]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#d6b584" }}>
      <Stage cam={cam}>
        <Hall
          beam={beam}
          throneSeat={
            <Dawud
              glow={frame > ayat ? 0.5 + Math.sin(frame / 14) * 0.06 : 0.18}
              nod={frame > m.renung ? 10 + Math.sin(frame / 40) * 3 : nod}
              armFront={30}
            />
          }
          stage={
            <>
              {GOATS_HAMID.map((gx, i) => (
                <Goat
                  key={i}
                  x={gx}
                  y={goatY(i)}
                  s={0.62}
                  color={GOAT_COLORS[i][0]}
                  patch={GOAT_COLORS[i][1]}
                  graze={Math.sin(frame / 45 + i * 1.3) > 0.5 ? 0.5 : 0}
                  seed={i + 1}
                />
              ))}
              <Person
                x={HAMID_X}
                y={HALL_Y}
                pal={HAMID}
                mood="bitter"
                nod={8}
                armFront={18}
                seed={3}
              />
              <Person
                x={YUSUF_X}
                y={HALL_Y}
                pal={YUSUF}
                headwear="keffiyeh"
                beard="short"
                staff="crook"
                mood={frame > starts[0] ? "neutral" : "sad"}
                nod={frame > starts[0] ? 4 : 20}
                armFront={24}
                seed={4}
              />
              <Sulaiman
                x={w.x}
                walk={w.walk}
                glow={
                  frame > ayat
                    ? 0.55 + Math.sin(frame / 12) * 0.06
                    : glowOf(T, frame, "d06_sulaiman", "d07_sulaiman")
                }
                armFront={8 + gesture * 45}
              />
              {frame > ayat ? (
                <Sparkles x={1130} y={700} at={ayat + 6} n={14} />
              ) : null}
            </>
          }
        />
      </Stage>
      <IdeaCards starts={starts} out={m.renung} />
      <Voices scene={T} />
      <Ruang />
      <Sfx src="sfx_ide" at={starts[0] - 6} volume={0.55} />
      {starts.map((s, i) => (
        <Sfx key={i} src="sfx_pop" at={s} volume={0.5} />
      ))}
      <Sfx src="sfx_ide" at={ayat} volume={0.4} />
    </AbsoluteFill>
  );
};

/* ================================================================ 5. The shared decision */

export const KeputusanScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("keputusan");
  const m = T.marks;
  const sit = ease(frame, [10, 46], [1, 0]);
  const toHamid = chunkAt(T, "d08_dawud", 2);
  const toYusuf = chunkAt(T, "d08_dawud", 4);
  const gesture =
    ease(frame, [toHamid, toHamid + 10], [0, 1]) *
      (1 - ease(frame, [toYusuf - 24, toYusuf - 8], [0, 1])) +
    ease(frame, [toYusuf, toYusuf + 10], [0, 0.85]) *
      (1 - ease(frame, [m.d09_hamid - 6, m.d09_hamid + 6], [0, 1]));
  // Handshake: they turn to each other and meet.
  const yu = walker(frame, m.jabat + 4, m.jabat + 40, YUSUF_X, 620, 26);
  const ha = walker(frame, m.jabat + 4, m.jabat + 40, HAMID_X, 842, 26);
  const reach = ease(frame, [m.jabat + 36, m.jabat + 50], [0, 1]);
  const shake =
    frame > m.jabat + 52 && frame < m.jabat + 90
      ? Math.sin((frame - m.jabat) / 3) * 7
      : 0;
  const cam = camAt(frame, [
    [0, 1060, 640, 1.12],
    [m.d08_dawud, 1000, 650, 1.15],
    [m.d09_hamid - 1, 990, 655, 1.18],
    [m.d09_hamid, 790, 700, 1.55],
    [m.d10_yusuf - 1, 790, 700, 1.58],
    [m.d10_yusuf, 600, 700, 1.55],
    [m.jabat - 1, 610, 700, 1.58],
    [m.jabat, 740, 670, 1.4],
    [m.jabat + 70, 740, 660, 1.42],
    [m.end, 1000, 660, 1.2],
  ]);
  // Portrait cut: Dawud, then whoever he speaks to.
  const vx = vAt(frame, [
    [0, 400],
    [toHamid - 10, 400],
    [toHamid + 14, -60],
    [toYusuf - 12, -60],
    [toYusuf + 14, -420],
    [m.d09_hamid - 1, -420],
    [m.d09_hamid, 0],
  ]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#d6b584" }}>
      <Stage cam={cam} vx={vx}>
        <Hall
          armrest={sit > 0.5}
          throneSeat={
            <Dawud
              sit={sit}
              glow={glowOf(T, frame, "d08_dawud")}
              armFront={12 + gesture * 62}
              nod={frame > m.d08_dawud ? 2 : 6}
            />
          }
          stage={
            <>
              <Sulaiman
                glow={
                  frame > m.jabat + 50 ? 0.7 + Math.sin(frame / 10) * 0.08 : 0.2
                }
              />
              {frame > m.jabat + 50 ? (
                <Sparkles x={1270} y={700} at={m.jabat + 50} n={12} />
              ) : null}
              {GOATS_HAMID.map((gx, i) => (
                <Goat
                  key={i}
                  x={gx}
                  y={goatY(i)}
                  s={0.62}
                  color={GOAT_COLORS[i][0]}
                  patch={GOAT_COLORS[i][1]}
                  graze={Math.sin(frame / 45 + i * 1.3) > 0.5 ? 0.5 : 0}
                  seed={i + 1}
                />
              ))}
              <Person
                x={ha.x}
                y={HALL_Y}
                pal={HAMID}
                flip={frame > m.jabat}
                walk={ha.walk}
                mood={frame > m.d09_hamid ? "happy" : "neutral"}
                mouth={envAt(T, frame, "d09_hamid")}
                nod={frame > m.d09_hamid && frame < m.jabat ? 6 : 0}
                armFront={
                  frame > m.jabat
                    ? mix(10, 70, reach) + shake
                    : frame > m.d09_hamid
                      ? 34
                      : 16
                }
                seed={3}
              />
              <Person
                x={yu.x}
                y={HALL_Y}
                pal={YUSUF}
                headwear="keffiyeh"
                beard="short"
                staff={frame > m.jabat ? undefined : "crook"}
                walk={yu.walk}
                mood={frame > m.d10_yusuf - 20 ? "happy" : "neutral"}
                mouth={envAt(T, frame, "d10_yusuf")}
                lean={
                  frame > m.d10_yusuf && frame < m.jabat
                    ? ease(frame, [m.d10_yusuf, m.d10_yusuf + 12], [0, 14])
                    : 0
                }
                nod={frame > m.d10_yusuf && frame < m.jabat ? 12 : 0}
                armFront={frame > m.jabat ? mix(10, 70, reach) + shake : 24}
                seed={4}
              />
            </>
          }
        />
      </Stage>
      <Voices scene={T} />
      <Ruang />
    </AbsoluteFill>
  );
};

/* ================================================================ 6. The garden recovers */

const YUSUF_SPOTS = [1180, 900, 1420, 1060];
const ADULTS_HAMID: Pt[] = [
  [140, 972],
  [470, 985],
  [560, 962],
  [250, 990],
];
const ADULTS_YUSUF = [1330, 1450, 1560, 1660];

export const PulihScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("pulih");
  const m = T.marks;
  const g = ease(frame, [m.n06_waktu, m.n07_kembali - 8], [0, 1], (t) => t);
  const days = 3;
  const tt = g * days;
  const dayPhase = g > 0 && g < 1 ? tt % 1 : 0.5;
  const dayness = Math.sin(Math.PI * dayPhase) ** 0.5;
  const sky = g > 0 && g < 1 ? mixSky(NIGHT, DAY, dayness) : DAY;
  const sunX = g > 0 && g < 1 ? 150 + 1650 * dayPhase : 1450;
  const sunY = g > 0 && g < 1 ? 980 - Math.sin(Math.PI * dayPhase) * 760 : 240;
  const moon = g > 0 && g < 1 ? Math.max(0, 1 - dayness * 1.6) : 0;
  const st: GardenState = {
    leaf: mix(RUINED.leaf, 1, g),
    fruit: ease(g, [0.6, 1], [0, 1]),
    broken: mix(0.55, 0, ease(g, [0, 0.55], [0, 1])),
  };
  const day = Math.min(YUSUF_SPOTS.length - 1, Math.floor(tt));
  const watering = frame < m.n07_kembali;
  const yusufWait = walker(
    frame,
    m.n07_kembali - 6,
    m.n07_kembali + 50,
    YUSUF_SPOTS[day],
    1440,
    30,
  );
  const yusufShare = walker(frame, m.berbagi, m.berbagi + 50, 1440, 1150, 28);
  const yusufX =
    frame < m.n07_kembali - 6
      ? YUSUF_SPOTS[day]
      : frame < m.berbagi
        ? yusufWait.x
        : yusufShare.x;
  const yusufWalk = frame < m.berbagi ? yusufWait.walk : yusufShare.walk;
  const hamidW = walker(frame, m.pulang, m.berbagi + 40, 330, 920, 30);
  const kids = ease(g, [0.35, 0.5], [0, 1]);
  const offer = ease(frame, [m.berbagi + 44, m.berbagi + 60], [0, 1]);
  const cam = camAt(frame, [
    [0, 960, 540, 1.0],
    [m.n06_waktu, 960, 530, 1.0],
    [m.n07_kembali, 990, 540, 1.02],
    [m.n07_kembali + 120, 1150, 570, 1.1],
    [m.pulang + 20, 1120, 590, 1.12],
    [m.berbagi + 50, 1040, 640, 1.38],
    [m.end, 1040, 630, 1.48],
  ]);
  // Portrait cut: visit Pak Hamid and the goats while the garden grows.
  const vx = vAt(frame, [
    [m.tumbuh, 0],
    [m.tumbuh + 30, -560],
    [m.n07_kembali - 24, -560],
    [m.n07_kembali + 10, 0],
  ]);
  const drops = (x: number) =>
    Array.from({ length: 7 }, (_, i) => (
      <circle
        key={i}
        cx={x - 70 - i * 5}
        cy={800 + ((frame * 5 + i * 13) % 70)}
        r={3.5}
        fill="#7cc0e6"
        opacity={0.9}
      />
    ));
  return (
    <AbsoluteFill style={{ backgroundColor: "#8ec5e0" }}>
      <Stage cam={cam} vx={vx}>
        <Garden sky={sky} st={st} sunX={sunX} sunY={sunY} moon={moon}>
          {/* Pak Hamid with the goats: milk, and the kids that are now his */}
          {ADULTS_HAMID.map(([gx, gy], i) => {
            const back = walker(
              frame,
              m.n07_kembali + 20 + i * 12,
              m.pulang + 40 + i * 12,
              gx,
              ADULTS_YUSUF[i],
              24,
            );
            return (
              <Goat
                key={i}
                x={back.x}
                y={gy}
                s={0.62}
                walk={back.walk}
                flip={false}
                color={GOAT_COLORS[i][0]}
                patch={GOAT_COLORS[i][1]}
                graze={
                  back.walk === undefined && Math.sin(frame / 40 + i * 2) > 0.2
                    ? 0.8
                    : 0
                }
                seed={i + 1}
              />
            );
          })}
          {kids > 0 ? (
            <>
              <Goat
                x={400}
                y={1002}
                s={0.36 * kids}
                kid
                seed={31}
                graze={Math.sin(frame / 30) > 0 ? 0.6 : 0}
              />
              <Goat
                x={300}
                y={1010}
                s={0.34 * kids}
                kid
                color="#c69a6a"
                patch="#f1e8d4"
                seed={32}
                flip
              />
            </>
          ) : null}
          <Person
            x={hamidW.x}
            y={940}
            pal={HAMID}
            walk={hamidW.walk}
            mood="happy"
            holding={frame < m.pulang ? "pail" : "grapes"}
            armFront={frame < m.pulang ? 30 : mix(20, 62, offer)}
            mouth={0}
            seed={3}
          />
          <Person
            x={yusufX}
            y={940}
            pal={YUSUF}
            headwear="keffiyeh"
            beard="short"
            flip
            walk={yusufWalk}
            mood="happy"
            holding={watering ? "can" : undefined}
            armFront={
              watering ? 52 : frame > m.berbagi + 50 ? mix(14, 50, offer) : 14
            }
            nod={watering ? 10 : 0}
            seed={4}
          />
          {watering ? drops(yusufX) : null}
        </Garden>
      </Stage>
      <Voices scene={T} />
      <Burung volume={0.3} />
      <Sfx src="sfx_air" at={m.buka + 6} volume={0.35} />
      <Sfx src="sfx_air" at={m.tumbuh + 20} volume={0.3} />
      <Sfx src="sfx_kambing1" at={m.n07_kembali + 40} volume={0.4} />
      <Sfx src="sfx_kambing3" at={m.pulang + 30} volume={0.35} />
    </AbsoluteFill>
  );
};

/* ================================================================ 7. Closing */

const BirdsFlying: React.FC<{ readonly start: number }> = ({ start }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => {
        const t = frame - start - i * 9;
        const x = -100 + t * 3.2 + i * 40;
        const y = 300 - t * 0.6 + (i % 2) * 30;
        const flap = Math.sin(frame / 3 + i) * 8;
        return (
          <path
            key={i}
            d={`M ${x - 18} ${y - flap} Q ${x - 8} ${y - 4} ${x} ${y} Q ${x + 8} ${y - 4} ${x + 18} ${y - flap}`}
            stroke="#3a2a3a"
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

export const PenutupScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("penutup");
  const m = T.marks;
  const dark = interpolate(frame, [m.gelap, m.end - 6], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Stage
        cam={camAt(frame, [
          [0, 980, 580, 1.12],
          [m.ayat, 960, 520, 1.02],
          [m.end, 960, 510, 1.0],
        ])}
      >
        <Garden
          sky={SUNSET}
          st={LUSH}
          sunX={1320}
          sunY={ease(frame, [0, m.end], [540, 620], (t) => t)}
        >
          <Goat x={300} y={1002} s={0.38} kid seed={31} graze={0.6} />
          <Person
            x={900}
            y={940}
            pal={HAMID}
            mood="happy"
            holding="grapes"
            armFront={22}
            seed={3}
          />
          <Person
            x={1090}
            y={940}
            pal={YUSUF}
            headwear="keffiyeh"
            beard="short"
            flip
            mood="happy"
            armFront={14}
            seed={4}
          />
          <Goat x={1330} y={985} s={0.62} seed={1} graze={0.7} />
          <Goat
            x={1480}
            y={972}
            s={0.62}
            color={GOAT_COLORS[1][0]}
            patch={GOAT_COLORS[1][1]}
            seed={2}
          />
        </Garden>
        <Layer depth={0.2}>
          <BirdsFlying start={0} />
        </Layer>
      </Stage>
      <Verse at={m.ayat} />
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: dark }} />
      <Voices scene={T} />
      <Audio
        name="Angin senja"
        src={staticFile("dua-hakim/sfx_angin.mp3")}
        loop
        volume={(f) =>
          0.4 * interpolate(f, [m.gelap, m.end - 6], [1, 0], clamp)
        }
      />
      <Burung volume={0.12} />
      <Sfx src="sfx_lonceng" at={m.ayat} volume={0.5} />
    </AbsoluteFill>
  );
};
