import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Person, type Palette } from "../DuaHakim/characters";
import { Voices } from "../DuaHakim/overlays";
import {
  camAt,
  clamp,
  ease,
  Layer,
  mix,
  Stage,
  useVertical,
  type Cam,
  type Pt,
} from "../DuaHakim/paper";
import type { SceneTiming } from "../DuaHakim/plan";
import { SourceTag, TitleCard, Verse } from "./overlays";
import {
  AlifCloseup,
  City,
  CloudBank,
  Gate,
  HeavenGarden,
  IDRIS_WINDOW,
  LightDefs,
  Motes,
  NightSky,
  penTip,
  Presence,
  Room,
  Sheet,
  Stars,
  WritingCloseup,
} from "./sets";
import { audioData, DIR, FPS, sceneTiming, SPEAKERS } from "./timeline";

/* ================================================================ helpers */

/** Loudness of a line's voice at this frame, 0..1 (for light that breathes). */
const envAt = (T: SceneTiming, frame: number, id: string) => {
  const l = T.lines.find((x) => x.id === id);
  const env = audioData[id]?.env;
  if (!l || !env) {
    return 0;
  }
  const i = frame - l.from;
  return i >= 0 && i < env.length ? env[i] : 0;
};

/** Local frame where subtitle chunk `k` of a line starts. */
const chunkAt = (T: SceneTiming, id: string, k: number) =>
  T.marks[id] + Math.round((audioData[id].segs[k]?.t0 ?? 0) * FPS);

/**
 * Portrait cut only: how far to slide the window so that world point `x`
 * sits near the middle (`k` < 1 keeps some of the wide framing).
 */
const follow = (vertical: boolean, cam: Cam, x: number, k = 0.85) =>
  vertical ? Math.max(-560, Math.min(560, (x - cam.x) * cam.z * k)) : 0;

/** Local frame where the words of a line end. */
const lineEnd = (T: SceneTiming, id: string) =>
  T.marks[id] + Math.round(audioData[id].speech * FPS);

const Sfx: React.FC<{
  readonly src: string;
  readonly at: number;
  readonly volume?: number;
}> = ({ src, at, volume = 0.6 }) => (
  <Audio
    name={src}
    src={staticFile(`${DIR}/${src}.mp3`)}
    from={Math.max(0, Math.round(at))}
    volume={volume}
  />
);

const Loop: React.FC<{
  readonly src: string;
  readonly volume: number | ((f: number) => number);
}> = ({ src, volume }) => (
  <Audio
    name={src}
    src={staticFile(`${DIR}/${src}.mp3`)}
    loop
    volume={volume}
  />
);

const Lines: React.FC<{ readonly T: SceneTiming }> = ({ T }) => (
  <Voices scene={T} audio={audioData} dir={DIR} speakers={SPEAKERS} />
);

/** A full-frame wash of colour (white light, gold, black). */
const Wash: React.FC<{ readonly color: string; readonly o: number }> = ({
  color,
  o,
}) =>
  o > 0.001 ? (
    <AbsoluteFill style={{ backgroundColor: color, opacity: o }} />
  ) : null;

/** Crossfade weight of a cut-in shot between `a` and `b` (frames), 0..1. */
const shot = (frame: number, a: number, b: number, fade = 16) =>
  interpolate(frame, [a - fade, a, b, b + fade], [0, 1, 1, 0], clamp);

/** Nabi Idris: never a face; a silhouette edged with light. */
const Idris: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly sit?: number;
  readonly armFront?: number;
  readonly nod?: number;
  readonly glow?: number;
  readonly flip?: boolean;
  readonly pen?: boolean;
  readonly lean?: number;
  readonly opacity?: number;
}> = ({
  x,
  y,
  s = 1.1,
  sit = 0,
  armFront = 8,
  nod = 0,
  glow = 0.3,
  flip = false,
  pen = false,
  lean = 0,
  opacity = 1,
}) => (
  <g opacity={opacity}>
    <Person
      x={x}
      y={y}
      scale={s}
      flip={flip}
      pal={IDRIS_PAL}
      silhouette
      glow={glow}
      sit={sit}
      armFront={armFront}
      armBack={-6}
      nod={nod}
      lean={lean}
      holding={pen ? "pen" : undefined}
      seed={7}
    />
  </g>
);

// Colours only matter for the parts a silhouette keeps (none): placeholder.
const IDRIS_PAL: Palette = {
  robe: "#2b2442",
  cloak: "#2b2442",
  sash: "#2b2442",
  skin: "#2b2442",
  beard: "#2b2442",
  head: "#2b2442",
  head2: "#2b2442",
};

const CHILD: Palette = {
  robe: "#6f8fb4",
  cloak: "#4b6a8e",
  sash: "#e0b65a",
  skin: "#c89068",
  beard: "#2d221b",
  head: "#f3ecdc",
  head2: "#d8cdb5",
};

/** Idris at his desk, as placed in the room. */
const DESK_IDRIS: Pt = [850, 902];

/* ================================================================ 0. Title */

export const JudulScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("judul");
  const cam = camAt(frame, [
    [0, 980, 600, 1.08],
    [T.marks.end, 960, 540, 1.0],
  ]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f1433" }}>
      <Stage cam={cam}>
        <LightDefs />
        <City />
      </Stage>
      <TitleCard at={8} out={T.marks.end - 8} />
      <Lines T={T} />
      <Loop src="sfx_malam" volume={0.35} />
    </AbsoluteFill>
  );
};

/* ================================================================ 1. The earth at night */

export const BumiScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("bumi");
  const m = T.marks;
  const inside = interpolate(
    frame,
    [m.menulis - 22, m.menulis + 2],
    [0, 1],
    clamp,
  );
  const outCam = camAt(frame, [
    [0, 900, 560, 1.0],
    [m.n01_zaman, 980, 560, 1.04],
    [m.masuk - 6, 1150, 590, 1.4],
    [m.menulis, IDRIS_WINDOW[0], IDRIS_WINDOW[1], 5.5],
  ]);
  const second = chunkAt(T, "n02_tekun", 1);
  const inCam = camAt(frame, [
    [m.menulis - 22, 1150, 700, 1.7],
    [m.n02_tekun, 1020, 650, 1.35],
    [second, 980, 600, 1.15],
    [second + 70, 560, 560, 1.3],
    [m.tangan, 620, 560, 1.3],
  ]);
  const backWide = chunkAt(T, "n03_riwayat", 2);
  const close = shot(frame, m.tangan + 8, backWide - 8, 18);
  const wideCam = camAt(frame, [
    [backWide - 20, 960, 620, 1.3],
    [m.end, 980, 600, 1.08],
  ]);
  const writing = Math.sin(frame / 5) * 4;
  const sheetP = interpolate(frame, [m.menulis, m.end], [0.1, 1], clamp);
  const writeP = (f: number) =>
    interpolate(f, [m.tangan + 8, backWide - 8], [0, 1], clamp);
  const vertical = useVertical();
  const roomCam = frame < backWide - 20 ? inCam : wideCam;
  const closeCam = camAt(frame, [
    [m.tangan, 1000, 560, 1.15],
    [backWide, 960, 600, 1.0],
  ]);
  // The portrait window follows the pen, smoothed over its line breaks.
  const tipX =
    Array.from(
      { length: 24 },
      (_, i) => penTip(writeP(frame + 6 - i))[0],
    ).reduce((a, b) => a + b, 0) / 24;
  const room = (
    <Room>
      <Idris
        x={DESK_IDRIS[0]}
        y={DESK_IDRIS[1]}
        sit={1}
        armFront={60 + writing}
        nod={12}
        glow={0.28}
        pen
      />
      <Sheet x={990} y={790} p={sheetP} />
    </Room>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f1433" }}>
      {inside < 1 ? (
        <Stage cam={outCam}>
          <LightDefs />
          <City dimFrom={m.kota + 10} dimTo={m.masuk - 20} />
        </Stage>
      ) : null}
      {inside > 0 && close < 1 ? (
        <AbsoluteFill style={{ opacity: inside }}>
          <Stage
            cam={roomCam}
            vx={follow(vertical, roomCam, DESK_IDRIS[0] + 30)}
          >
            <LightDefs />
            {room}
          </Stage>
        </AbsoluteFill>
      ) : null}
      {close > 0 ? (
        <AbsoluteFill style={{ opacity: close }}>
          <Stage cam={closeCam} vx={follow(vertical, closeCam, tipX, 1)}>
            <LightDefs />
            <WritingCloseup p={writeP(frame)} />
          </Stage>
        </AbsoluteFill>
      ) : null}
      <SourceTag
        kind="riwayat"
        text="Kisah hidup Idris di bumi, menurut para ulama tafsir"
        at={m.n02_tekun}
        out={lineEnd(T, "n03_riwayat") + 10}
      />
      <Lines T={T} />
      <Loop
        src="sfx_malam"
        volume={(f) =>
          interpolate(f, [m.menulis - 20, m.menulis], [0.4, 0.12], clamp)
        }
      />
      <Loop
        src="sfx_lampu"
        volume={(f) =>
          interpolate(f, [m.menulis - 20, m.menulis], [0, 0.5], clamp)
        }
      />
      <Sfx src="sfx_pena" at={m.menulis + 6} volume={0.4} />
      <Sfx src="sfx_pena" at={m.tangan + 8} volume={0.55} />
    </AbsoluteFill>
  );
};

/* ================================================================ 2. Steadfastness that Allah remembers */

export const KetekunanScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("ketekunan");
  const m = T.marks;
  const stop = ease(frame, [m.buka + 30, m.buka + 46], [0, 1]);
  const lookUp = ease(frame, [m.buka + 50, m.buka + 72], [0, 1]);
  const shaft = ease(frame, [m.cahaya, m.cahaya + 50], [0, 1]);
  const voice = envAt(T, frame, "i01_idris");
  const rise = ease(
    frame,
    [m.naik, m.naik + 70],
    [0, 1],
    Easing.in(Easing.quad),
  );
  const white = interpolate(
    frame,
    [m.naik + 34, m.naik + 60, m.naik + 64, m.naik + 92],
    [0, 1, 1, 0],
    clamp,
  );
  const outside = frame >= m.naik + 62;
  const inCam = camAt(frame, [
    [0, 560, 560, 1.3],
    [m.buka + 40, 860, 620, 1.3],
    [m.n04_quran, 900, 600, 1.2],
    [m.cahaya, 880, 560, 1.12],
    [m.naik, 860, 520, 1.08],
    [m.naik + 62, 860, 420, 1.2],
  ]);
  const outCam = camAt(frame, [
    [m.naik + 62, 1180, 560, 1.15],
    [m.end, 1160, 260, 1.0],
  ]);
  const orbY = ease(frame, [m.naik + 70, m.end], [IDRIS_WINDOW[1], -260]);
  const vertical = useVertical();
  const writing = (1 - stop) * Math.sin(frame / 5) * 4;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f1433" }}>
      {!outside ? (
        <Stage cam={inCam} vx={follow(vertical, inCam, DESK_IDRIS[0] + 30)}>
          <LightDefs />
          <Room dark={1 - shaft * 0.55}>
            {/* The light comes down on him */}
            <g opacity={shaft}>
              <path
                d="M 640 -400 L 1080 -400 L 1180 980 L 520 980 Z"
                fill="url(#shaft)"
              />
              <Motes
                x0={600}
                x1={1120}
                y0={-300}
                y1={960}
                n={34}
                seed={4}
                speed={2.2}
              />
            </g>
            <Idris
              x={DESK_IDRIS[0]}
              y={DESK_IDRIS[1] - rise * 320}
              sit={1}
              armFront={mix(60 + writing, 24, stop)}
              nod={mix(12, -20, lookUp)}
              glow={0.28 + shaft * 0.6 + voice * 0.35 + rise * 0.6}
              pen={stop < 0.5}
              opacity={1 - rise * 0.6}
            />
            <circle
              cx={DESK_IDRIS[0] + 20}
              cy={DESK_IDRIS[1] - 200 - rise * 320}
              r={140 + rise * 400}
              fill="url(#holy)"
              opacity={rise}
            />
            <Sheet x={990} y={790} p={0.8} />
          </Room>
        </Stage>
      ) : (
        <Stage cam={outCam}>
          <LightDefs />
          <City dimFrom={-100} dimTo={-50} glowHouse={0.6} />
          <Layer depth={1}>
            <path
              d={`M ${IDRIS_WINDOW[0] - 30} ${IDRIS_WINDOW[1]} L ${IDRIS_WINDOW[0] + 30} ${IDRIS_WINDOW[1]} L ${IDRIS_WINDOW[0] + 12} ${orbY} L ${IDRIS_WINDOW[0] - 12} ${orbY} Z`}
              fill="url(#trail)"
              opacity={0.6}
            />
            <circle cx={IDRIS_WINDOW[0]} cy={orbY} r={110} fill="url(#holy)" />
          </Layer>
        </Stage>
      )}
      <Wash color="#fff4d6" o={white} />
      <SourceTag
        kind="quran"
        text="QS. Maryam [19]: 56–57"
        at={m.n04_quran}
        out={lineEnd(T, "n04_quran") + 10}
      />
      <Lines T={T} />
      <Loop
        src="sfx_lampu"
        volume={(f) =>
          interpolate(f, [m.naik + 20, m.naik + 60], [0.45, 0], clamp)
        }
      />
      <Loop
        src="sfx_malam"
        volume={(f) =>
          interpolate(f, [m.naik + 50, m.naik + 80], [0.1, 0.35], clamp)
        }
      />
      <Sfx src="sfx_cahaya" at={m.cahaya - 10} volume={0.6} />
      <Sfx src="sfx_cahaya" at={m.naik + 20} volume={0.5} />
    </AbsoluteFill>
  );
};

/* ================================================================ 3. The night of Isra' Mi'raj */

const GATES = [
  "Langit pertama",
  "Langit kedua",
  "Langit ketiga",
  "Langit keempat",
];

/** The gates of the heavens, one after another, opening as we pass. */
const GateRun: React.FC<{ readonly start: number; readonly cycle: number }> = ({
  start,
  cycle,
}) => {
  const frame = useCurrentFrame();
  const u = (frame - start) / cycle;
  // Travel: hold while a gate opens, then move on to the next one.
  const j = Math.max(0, Math.floor(u));
  const within = u - j;
  const c = u < 0 ? 0 : j + ease(within, [0.5, 1], [0, 1]);
  const k = 2.7;
  return (
    <>
      <Layer depth={0}>
        <NightSky top="#090b26" bottom="#2a2a5e" id="gateSky" />
        <Stars n={160} y0={-500} y1={1500} seed={23} />
      </Layer>
      <Layer depth={0}>
        {GATES.map((label, i) => {
          const sc = 0.7 * k ** (c - i);
          if (sc < 0.12 || sc > 4) {
            return null;
          }
          const open = ease(u - i, [0.05, 0.45], [0, 1]);
          const o = interpolate(sc, [0.12, 0.3, 1.7, 3.2], [0, 1, 1, 0], clamp);
          return (
            <g
              key={label}
              transform={`translate(960 560) scale(${sc})`}
              opacity={o}
            >
              <Gate open={open} label={label} seed={i + 1} />
            </g>
          );
        }).reverse()}
        <Presence x={960} y={860} s={0.34} />
      </Layer>
    </>
  );
};

export const MikrajScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("mikraj");
  const m = T.marks;
  const climb = ease(
    frame,
    [0, m.gerbang + 20],
    [0, 1],
    Easing.inOut(Easing.sin),
  );
  const orbY = mix(1060, -2300, climb);
  const cam = { x: 960, y: orbY - 40 + Math.sin(frame / 40) * 10, z: 1 };
  const gates = interpolate(
    frame,
    [m.gerbang - 4, m.gerbang + 18],
    [0, 1],
    clamp,
  );
  const cycle = Math.floor((m.end - 30 - m.gerbang) / 4);
  const toLight = interpolate(frame, [m.end - 34, m.end - 6], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#090b26" }}>
      {gates < 1 ? (
        <Stage cam={cam}>
          <LightDefs />
          <Layer depth={0.12}>
            <NightSky
              top="#070a24"
              bottom="#34366a"
              y0={-900}
              y1={1700}
              id="tallSky"
            />
            <Stars n={170} y0={-700} y1={1200} seed={31} />
          </Layer>
          <Layer depth={0.55}>
            <CloudBank
              y0={-1300}
              y1={700}
              n={12}
              seed={3}
              color="#3b3a78"
              s={1.1}
            />
          </Layer>
          <Layer depth={0.8}>
            <CloudBank
              y0={-2100}
              y1={800}
              n={12}
              seed={4}
              color="#5a5797"
              s={1.2}
            />
          </Layer>
          <Layer depth={1}>
            <path
              d="M -600 1180 C 200 1100 700 1150 1100 1120 C 1500 1090 1900 1130 2600 1110 L 2600 1900 L -600 1900 Z"
              fill="#1c1a36"
            />
            <Presence x={960} y={orbY} s={0.82} trail={560} />
          </Layer>
          <Layer depth={1.35}>
            <CloudBank
              y0={-3300}
              y1={900}
              n={12}
              seed={6}
              color="#8885c2"
              s={1.5}
            />
          </Layer>
        </Stage>
      ) : null}
      {gates > 0 ? (
        <AbsoluteFill style={{ opacity: gates }}>
          <Stage>
            <LightDefs />
            <GateRun start={m.gerbang + 12} cycle={cycle} />
          </Stage>
        </AbsoluteFill>
      ) : null}
      <Wash color="#fff4d6" o={toLight} />
      <SourceTag
        kind="hadis"
        text="HR. Muslim, dari Anas bin Malik"
        at={m.n06_hadis}
        out={lineEnd(T, "n06_hadis") + 10}
      />
      <Lines T={T} />
      <Loop
        src="sfx_malam"
        volume={(f) => interpolate(f, [0, 90], [0.25, 0.08], clamp)}
      />
      <Sfx src="sfx_cahaya" at={6} volume={0.5} />
      {GATES.map((g, i) => (
        <Sfx
          key={g}
          src="sfx_gerbang"
          at={m.gerbang + 12 + i * cycle}
          volume={0.55}
        />
      ))}
    </AbsoluteFill>
  );
};

/* ================================================================ 4. The fourth heaven */

export const LangitScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("langit");
  const m = T.marks;
  // Portrait: the two stand closer, so both fit the narrow window.
  const vertical = useVertical();
  const idrisX = vertical ? [1160, 1090] : [1300, 1150];
  const lightX = vertical ? [800, 880] : [640, 820];
  const arrive = ease(
    frame,
    [m.taman + 10, m.dekat + 40],
    [-260, lightX[0]],
    Easing.out(Easing.cubic),
  );
  const angel = envAt(T, frame, "m01_malaikat");
  const welcome = ease(frame, [m.n07_sambut + 6, m.n07_sambut + 26], [0, 1]);
  const merge = ease(
    frame,
    [m.berpadu, m.end - 10],
    [0, 1],
    Easing.in(Easing.quad),
  );
  const gold = interpolate(frame, [m.berpadu + 40, m.end - 6], [0, 0.9], clamp);
  const cam = camAt(frame, [
    [0, 960, 600, 1.18],
    [m.taman + 70, 960, 560, 1.0],
    [m.dekat + 40, 920, 580, 1.06],
    [m.m01_malaikat, 960, 520, 1.16],
    [m.n07_sambut, 980, 590, 1.14],
    [m.berpadu, 960, 600, 1.2],
    [m.end, 960, 620, 1.32],
  ]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#a58fd0" }}>
      <Stage cam={cam}>
        <LightDefs />
        <HeavenGarden gateLight={angel}>
          <Idris
            x={mix(idrisX[0], idrisX[1], merge)}
            y={958}
            s={1.05}
            flip
            armFront={mix(8, 48, welcome) * (1 - merge * 0.5)}
            nod={welcome * 8}
            lean={-welcome * 3}
            glow={0.55 + Math.sin(frame / 20) * 0.06 + merge * 0.8}
          />
          <Presence
            x={mix(arrive, lightX[1], merge)}
            y={700 + Math.sin(frame / 26) * 10}
            s={0.85 + merge * 0.6}
          />
        </HeavenGarden>
      </Stage>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 55%, rgba(255,240,200,1) 0%, rgba(255,214,120,1) 60%, rgba(214,160,70,1) 100%)",
          opacity: gold,
        }}
      />
      <SourceTag
        kind="hadis"
        text="HR. Muslim, dari Anas bin Malik"
        at={m.m01_malaikat - 6}
        out={lineEnd(T, "n07_sambut") + 10}
      />
      <Lines T={T} />
      <Loop src="sfx_surga" volume={0.4} />
      <Sfx src="sfx_cahaya" at={m.berpadu} volume={0.55} />
    </AbsoluteFill>
  );
};

/* ================================================================ 5. The lesson */

export const PelajaranScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("pelajaran");
  const m = T.marks;
  const toWrite = chunkAt(T, "n08_pelajaran", 1);
  const writingNow = frame >= toWrite;
  const write = writingNow ? Math.sin(frame / 5) * 4 : 0;
  const close = shot(frame, m.huruf + 14, m.huruf + 92, 16);
  const smile = frame > m.huruf + 92;
  const cam = camAt(frame, [
    [0, 1040, 640, 1.4],
    [m.n08_pelajaran, 980, 620, 1.2],
    [toWrite, 960, 640, 1.3],
    [m.huruf + 92, 930, 640, 1.6],
    [m.end, 930, 640, 1.7],
  ]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#2a1d18" }}>
      {close < 1 ? (
        <Stage cam={cam}>
          <LightDefs />
          <Room child>
            <Person
              x={860}
              y={902}
              scale={0.8}
              pal={CHILD}
              headwear="cap"
              beard="none"
              sit={1}
              mood={smile ? "happy" : "neutral"}
              armFront={writingNow ? 60 + write : 46}
              nod={writingNow ? 12 : 8}
              holding={writingNow ? "pen" : "scroll"}
              seed={11}
            />
            <Sheet x={985} y={790} p={writingNow ? 0.3 : 0} lines={2} />
          </Room>
        </Stage>
      ) : null}
      {close > 0 ? (
        <AbsoluteFill style={{ opacity: close }}>
          <Stage
            cam={camAt(frame, [
              [m.huruf, 960, 560, 1.06],
              [m.huruf + 100, 960, 560, 1.12],
            ])}
          >
            <LightDefs />
            <AlifCloseup
              p={ease(frame, [m.huruf + 30, m.huruf + 74], [0, 1])}
            />
          </Stage>
        </AbsoluteFill>
      ) : null}
      <Lines T={T} />
      <Loop src="sfx_lampu" volume={0.45} />
      <Loop src="sfx_malam" volume={0.1} />
      <Sfx src="sfx_pena" at={toWrite + 4} volume={0.3} />
      <Sfx src="sfx_pena" at={m.huruf + 30} volume={0.45} />
    </AbsoluteFill>
  );
};

/* ================================================================ 6. Closing */

export const PenutupScene: React.FC = () => {
  const frame = useCurrentFrame();
  const T = sceneTiming("penutup");
  const m = T.marks;
  const lightY = ease(frame, [10, m.ayat + 60], [IDRIS_WINDOW[1], -520]);
  const lightO = interpolate(
    frame,
    [0, 20, m.ayat, m.ayat + 60],
    [0, 1, 1, 0],
    clamp,
  );
  const cam = camAt(frame, [
    [0, 1160, 560, 1.12],
    [m.n09_penutup, 1080, 420, 1.0],
    [m.ayat + 60, 980, 330, 1.0],
    [m.end, 960, 300, 1.0],
  ]);
  const black = interpolate(frame, [m.gelap, m.end - 4], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f1433" }}>
      <Stage cam={cam}>
        <LightDefs />
        <City dimFrom={-100} dimTo={-50} glowHouse={0} />
        <Layer depth={1}>
          <g opacity={lightO}>
            <circle
              cx={IDRIS_WINDOW[0]}
              cy={lightY}
              r={120}
              fill="url(#holy)"
            />
          </g>
        </Layer>
      </Stage>
      <Verse at={m.ayat} />
      <Wash color="#000" o={black} />
      <Lines T={T} />
      <Loop
        src="sfx_malam"
        volume={(f) => interpolate(f, [m.gelap, m.end], [0.3, 0], clamp)}
      />
      <Sfx src="sfx_cahaya" at={4} volume={0.45} />
      <Audio
        name="Lonceng"
        src={staticFile("dua-hakim/sfx_lonceng.mp3")}
        from={m.ayat}
        volume={0.6}
      />
    </AbsoluteFill>
  );
};
