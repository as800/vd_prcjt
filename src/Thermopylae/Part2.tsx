import React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { tornClip } from "../Prometheus/Captions";
import { Campfire, Embers, Flame } from "../Prometheus/fire";
import { Glow, Layer, Paper, PaperOverlay, Stage, wavyBand } from "../Prometheus/paper";
import { Bands, Moon, Stars, Sun } from "../Prometheus/scenery";
import { paperTear } from "../Prometheus/transition";
import { EndTitle, Narration, Sfx, TitleBanner, wordAt } from "./Captions";
import { FireDot, LionStatue, Rocks } from "./land";
import { DRY, NIGHT, SPARTA, Dust, Piece, Silhouette, ridge } from "./look";
import { CL, EASE, Grass, MountainNight, NightPortrait, PassLand, Phalanx, TRANSITION, musicVolume } from "./Part1";
import { Ephialtes, Hoplite, HopliteSide, Persian } from "./people";

/** Scene lengths in seconds. Transitions overlap neighbours by TRANSITION frames. */
export const T2 = {
  recap: 10.5,
  decision: 17.5,
  last: 12.5,
  tribute: 11.5,
  ending: 11.5,
};
const TR = TRANSITION / 30;

/* ================================================================ Recap */

export const RecapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.9;
  const traitor = N + wordAt("t2_recap", "hingga") - 0.1;
  const lift = interpolate(t, [traitor, traitor + 0.8], [0, 1], { ...CL, easing: Easing.bezier(0.55, 0, 0.35, 1) });
  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT.sky }}>
      {lift > 0 ? (
        <Stage
          camera={{
            x: 560,
            y: interpolate(t, [traitor, T2.recap], [760, 700], CL),
            zoom: interpolate(t, [traitor, T2.recap], [1.18, 1.1], CL),
          }}
        >
          <Layer depth={0.1}>
            <Bands
              back={NIGHT.sky}
              bands={[
                [300, NIGHT.skyHigh],
                [700, "#2b3352"],
              ]}
              bottom={1600}
              seed={231}
            />
            <Stars count={36} seed={232} top={-300} bottom={760} />
            <Moon x={860} y={250} r={60} />
          </Layer>
          <Layer depth={1}>
            <MountainNight t={t} progress={interpolate(t, [traitor - 1, T2.recap], [0.25, 0.85], CL)} />
          </Layer>
          <Layer depth={1.15}>
            <Paper d={wavyBand(1140, 10, 2, 251, 2600, -600, 1800)} fill="#1c1d2a" kind="torn" jitter={0} seed={251} />
            <g transform="translate(300 1152) scale(0.72)">
              <Ephialtes point={1} />
            </g>
          </Layer>
        </Stage>
      ) : null}
      {lift < 1 ? (
        <AbsoluteFill
          style={{
            translate: `0px ${-lift * 2200}px`,
            rotate: `${-lift * 5}deg`,
            filter: "drop-shadow(0 18px 0 rgba(30,15,5,0.45))",
          }}
        >
          <AbsoluteFill style={{ clipPath: tornClip(53, 34), backgroundColor: DRY.skyHigh }}>
            <Stage
              camera={{
                x: 540,
                y: interpolate(t, [0, traitor], [1000, 1010], CL),
                zoom: interpolate(t, [0, traitor], [1.18, 1.32], { ...CL, easing: EASE }),
              }}
            >
              <Layer depth={0.15}>
                <Bands back="#e3bd80" top={-1700} bands={[[560, DRY.skyLow]]} bottom={1300} seed={101} />
              </Layer>
              <Layer depth={0.35}>
                <Paper d={ridge(812, 360, 3, 111, 2400, 300, 1500)} fill="#b89c7d" kind="torn" jitter={0} seed={111} />
                <Paper d={ridge(812, 170, 5, 113, 2400, 500, 1500)} fill="#a98a69" kind="torn" jitter={0} seed={113} />
              </Layer>
              <Layer depth={1}>
                <PassLand t={t} />
                <Phalanx />
              </Layer>
              <Layer depth={1.3}>
                <Dust t={t} count={24} y0={700} y1={1500} speed={50} color="#f3e0b6" opacity={0.5} seed={121} />
              </Layer>
            </Stage>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      <TitleBanner part="PART 2" outAt={3.0 * fps} title="TIGA RATUS" subtitle="DI THERMOPYLAE" titleSize={100} />
      <Narration line="t2_recap" from={Math.round(N * fps)} />
      <Sfx name="mus_pass" volume={interpolate(t, [0, 0.3, traitor, traitor + 0.8], [0.1, 0.3, 0.3, 0], CL)} />
      <Sfx name="sfx_wind_hot" volume={interpolate(t, [0, traitor, traitor + 0.8], [0.32, 0.22, 0], CL)} />
      <Sfx name="mus_tense" from={Math.round(traitor * fps)} volume={interpolate(t, [traitor, traitor + 0.6, T2.recap - TR, T2.recap], [0, 0.3, 0.3, 0], CL)} />
      <Sfx name="sfx_shields" from={Math.round(0.1 * fps)} volume={0.45} />
      <Sfx name="sfx_paper" from={Math.round(traitor * fps)} volume={0.45} />
    </AbsoluteFill>
  );
};

/* ===================================================== 6. Leonidas decides */

const ALLY_CLOAKS = ["#5c6f8c", "#7a6a3a", "#4f6b55", "#8a5a3a", "#6a5a7a", "#5a6a46"];

export const DecisionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N1 = 1.0;
  const N2 = 7.0;
  const turn = N2 + wordAt("t2_s6b", "Leonidas");
  const close = N2 + wordAt("t2_s6b", "tinggal") + 0.9;
  const fade = interpolate(t, [close, close + 0.9], [0, 1], { ...CL, easing: EASE });
  const ease = { ...CL, easing: EASE };
  const keys = [0, 6.4, 9.6, close + 1];
  const camera = {
    x: interpolate(t, keys, [540, 560, 690, 700], ease),
    y: interpolate(t, keys, [960, 965, 1020, 1026], ease),
    zoom: interpolate(t, keys, [1.0, 1.06, 1.52, 1.6], ease),
  };
  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT.sky }}>
      {fade < 1 ? (
        <AbsoluteFill>
          <Stage camera={camera}>
            <Layer depth={0.1}>
              <Bands back={NIGHT.sky} bands={[[560, NIGHT.skyHigh]]} bottom={1300} seed={301} />
              <Stars count={34} seed={302} top={-300} bottom={760} />
              <Moon x={230} y={330} r={52} />
            </Layer>
            <Layer depth={0.35}>
              <Paper d={ridge(812, 360, 3, 111, 2400, 300, 1500)} fill="#2a2e42" kind="torn" jitter={0} seed={111} />
              <Paper d={ridge(812, 170, 5, 113, 2400, 500, 1500)} fill="#232637" kind="torn" jitter={0} seed={113} />
            </Layer>
            <Layer depth={1}>
              <PassLand t={t} tone="night" />
              {/* the Persian camp, far away down the pass */}
              {Array.from({ length: 18 }, (_, i) => (
                <FireDot key={i} x={560 + (i % 6) * 26 + (i % 2) * 9} y={808 + Math.floor(i / 6) * 9} r={2.6} seed={310 + i} glow={0.5} />
              ))}
              {/* allies leaving along the road; a few look back */}
              {ALLY_CLOAKS.map((cloak, i) => {
                const x = 1150 + i * 150 - (t - 0.3) * 190;
                if (x < -200 || x > 1300) return null;
                const lookBack = (i === 2 && t > 3.2 && t < 4.6) || (i === 4 && t > 5.0 && t < 6.0);
                const s = 0.38 + (i % 2) * 0.02;
                return (
                  <g key={i} transform={`translate(${x} ${1004 + (i % 2) * 8}) scale(${lookBack ? s : -s} ${s})`}>
                    <HopliteSide seed={40 + i} step={lookBack ? 0 : t * 0.75 + i * 0.3} spearUp cloak={cloak} wind={0.6} />
                  </g>
                );
              })}
              <Glow x={500} y={1040} r={520} color="warm" opacity={0.9} />
              <g transform="translate(330 1096) scale(0.46)">
                <Hoplite seed={11} wind={0.5} />
              </g>
              <g transform="translate(500 1104) scale(0.62)">
                <Campfire size={170} seed={320} />
              </g>
              <g transform="translate(680 1110) scale(0.5)">
                <Hoplite open king seed={12} wind={0.5} eyes={t > turn ? "side" : "front"} />
              </g>
              <g transform="translate(790 1100) scale(0.47)">
                <Hoplite seed={13} wind={0.5} />
              </g>
              <g transform="translate(885 1090) scale(0.45)">
                <Hoplite seed={14} wind={0.5} />
              </g>
              <g transform="translate(965 1082) scale(0.43)">
                <Hoplite seed={15} wind={0.5} />
              </g>
            </Layer>
          </Stage>
          <AbsoluteFill
            style={{
              background: "radial-gradient(ellipse 60% 40% at 52% 56%, rgba(255,190,120,0) 0%, rgba(30,30,60,0.3) 55%, rgba(8,10,26,0.8) 100%)",
              mixBlendMode: "multiply",
            }}
          />
        </AbsoluteFill>
      ) : null}
      {fade > 0 ? (
        <AbsoluteFill style={{ opacity: fade }}>
          <NightPortrait
            zoom={interpolate(t, [close, T2.decision], [1.04, 1.2], CL)}
            gaze={t < close + 3.4 ? "right" : "front"}
            blink={Math.abs(t - (close + 2.2)) < 0.07 || Math.abs(t - (close + 5.0)) < 0.07}
          />
          <AbsoluteFill>
            <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
              <g transform="translate(300 1900)">
                <Embers count={10} spread={500} height={1400} seed={330} speed={0.6} />
              </g>
            </svg>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      <Narration line="t2_s6a" from={Math.round(N1 * fps)} />
      <Narration line="t2_s6b" from={Math.round(N2 * fps)} />
      <Sfx name="mus_low" volume={interpolate(t, [0, 1.2, 10, T2.decision - TR, T2.decision], [0, 0.34, 0.34, 0.22, 0], CL)} />
      <Sfx name="sfx_fire" loop volume={interpolate(t, [0, 0.6, T2.decision - TR, T2.decision], [0, 0.42, 0.42, 0], CL)} />
      <Sfx name="sfx_march" from={Math.round(0.4 * fps)} volume={interpolate(t, [0.4, 1.5, 6.0, 7.6], [0, 0.22, 0.18, 0], CL)} />
    </AbsoluteFill>
  );
};

/* ======================================================= 7. The last stand */

/** Where the defenders stand on the hilltop, left to right; Leonidas is in the middle. */
const RING: { x: number; y: number; s: number; fall: number }[] = [
  { x: 330, y: 1012, s: 0.36, fall: 5.6 },
  { x: 410, y: 996, s: 0.38, fall: 7.3 },
  { x: 490, y: 990, s: 0.4, fall: 6.4 },
  { x: 575, y: 988, s: 0.42, fall: 10.0 },
  { x: 660, y: 992, s: 0.4, fall: 8.1 },
  { x: 740, y: 1000, s: 0.38, fall: 8.8 },
  { x: 815, y: 1014, s: 0.36, fall: 9.4 },
];
const hillY = (x: number) => 990 + Math.pow((x - 575) / 420, 2) * 150;

export const LastStandScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 2.2;
  const slow = t * 0.35;
  const flare = interpolate(t, [9.8, 10.8, T2.last], [0, 1, 0.8], CL);
  const camera = {
    x: interpolate(t, [0, T2.last], [560, 575], CL),
    y: interpolate(t, [0, T2.last], [930, 900], CL),
    zoom: interpolate(t, [0, T2.last], [1.02, 1.24], { ...CL, easing: EASE }),
  };
  const ink = "#2a160b";
  return (
    <AbsoluteFill style={{ backgroundColor: "#f1c56f" }}>
      <Stage camera={camera}>
        <Layer depth={0.1}>
          <Bands
            back="#e9a85a"
            bands={[
              [300, "#f0bd6c"],
              [620, "#f6d58c"],
              [820, "#fbe6ae"],
            ]}
            bottom={1600}
            seed={401}
          />
          <Glow x={575} y={900} r={900} color="gold" opacity={0.75 + 0.25 * flare} />
          <Sun x={575} y={880} r={120} />
          {/* rays */}
          <g opacity={0.18 + 0.2 * flare}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2 + t * 0.03;
              return (
                <path
                  key={i}
                  d={`M 575 880 L ${575 + Math.cos(a - 0.06) * 1600} ${880 + Math.sin(a - 0.06) * 1600} L ${575 + Math.cos(a + 0.06) * 1600} ${880 + Math.sin(a + 0.06) * 1600} Z`}
                  fill="#fff1c4"
                />
              );
            })}
          </g>
        </Layer>
        <Layer depth={0.4}>
          <Silhouette color="#b77a45" kind="none">
            <Piece d={ridge(1000, 180, 4, 411)} fill="#000" kind="none" jitter={0} />
          </Silhouette>
        </Layer>
        <Layer depth={1}>
          <Silhouette color={ink}>
            <Piece
              kind="none"
              jitter={0}
              d={`M -500 2400 L -500 1180 ${Array.from({ length: 31 }, (_, i) => {
                const x = -300 + i * 60;
                return `L ${x} ${Math.min(1180, hillY(x)).toFixed(1)}`;
              }).join(" ")} L 1600 1180 L 1600 2400 Z`}
              fill="#000"
            />
            {/* attackers climbing from both sides, in slow motion */}
            {[0, 1, 2, 3].map((k) => {
              const x = interpolate(t, [0, 11], [1180 + k * 90, 900 + k * 60], CL);
              return (
                <g key={`r${k}`} transform={`translate(${x} ${hillY(x) + 6}) scale(${0.44 - k * 0.02})`}>
                  <Persian seed={60 + k} step={slow + k * 0.25} thrust={0.5 + 0.5 * Math.sin(slow * 6 + k)} />
                </g>
              );
            })}
            {[0, 1, 2, 3].map((k) => {
              const x = interpolate(t, [0, 11], [-60 - k * 90, 250 - k * 60], CL);
              return (
                <g key={`l${k}`} transform={`translate(${x} ${hillY(x) + 6}) scale(${-(0.44 - k * 0.02)} ${0.44 - k * 0.02})`}>
                  <Persian seed={70 + k} step={slow + k * 0.3} thrust={0.5 + 0.5 * Math.sin(slow * 6 + k + 1)} />
                </g>
              );
            })}
            {/* the ring: one by one they go down behind the crest */}
            {RING.map((r, i) => {
              const down = interpolate(t, [r.fall, r.fall + 1.4], [0, 1], { ...CL, easing: Easing.in(Easing.quad) });
              const king = i === 3;
              const sink = king ? Math.min(down, 0.45) * 230 : down * 560;
              return (
                <g key={i} transform={`translate(${r.x} ${r.y + sink * r.s}) rotate(${(i < 3 ? -1 : 1) * down * (king ? 6 : 18)}) scale(${r.s})`}>
                  <Hoplite seed={80 + i} king={king} wind={0.4} />
                </g>
              );
            })}
          </Silhouette>
          {/* sunlight flashing on the shields */}
          {RING.map((r, i) => {
            const k = Math.floor(t * 10);
            const on = (k + i * 3) % 17 === 0 && t < r.fall;
            if (!on) return null;
            return <Paper key={i} d={`M ${r.x + 48 * r.s} ${r.y - 330 * r.s} l 10 -40 l 10 40 l 40 10 l -40 10 l -10 40 l -10 -40 l -40 -10 Z`} fill="#fff4cf" kind="none" jitter={0} />;
          })}
        </Layer>
        <Layer depth={1.2}>
          <Dust t={slow} count={36} y0={700} y1={1300} speed={160} color="#fbe3a4" opacity={0.6} seed={421} />
        </Layer>
      </Stage>
      <AbsoluteFill style={{ backgroundColor: "#fff2cc", opacity: flare * 0.18 }} />
      <Narration line="t2_s7" from={Math.round(N * fps)} />
      <Sfx name="mus_last" startAt={4 * fps} volume={musicVolume(t, T2.last, 0.42, 0.6)} />
      <Sfx name="sfx_slow_clash" from={Math.round(0.4 * fps)} volume={interpolate(t, [0.4, 7, 9.5], [0.55, 0.45, 0], CL)} />
      <Sfx name="sfx_glint" from={Math.round(1.6 * fps)} volume={0.35} />
      <Sfx name="sfx_glint" from={Math.round(4.6 * fps)} volume={0.3} />
    </AbsoluteFill>
  );
};

/* ========================================================== 8. The tribute */

export const TributeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 1.5;
  const camera = {
    x: 540,
    y: interpolate(t, [0, T2.tribute], [960, 900], { ...CL, easing: EASE }),
    zoom: interpolate(t, [0, T2.tribute], [1.0, 1.28], { ...CL, easing: EASE }),
  };
  return (
    <AbsoluteFill style={{ backgroundColor: DRY.skyHigh }}>
      <Stage camera={camera}>
        <Layer depth={0.15}>
          <Bands back="#e7bd7c" top={-1700} bands={[[300, "#edcd93"], [600, DRY.skyLow]]} bottom={1300} seed={501} />
          <Sun x={820} y={420} r={70} />
        </Layer>
        <Layer depth={0.35}>
          <Paper d={ridge(812, 360, 3, 111, 2400, 300, 1500)} fill="#bea07e" kind="torn" jitter={0} seed={111} />
          <Paper d={ridge(812, 170, 5, 113, 2400, 500, 1500)} fill="#ad8e6b" kind="torn" jitter={0} seed={113} />
        </Layer>
        <Layer depth={1}>
          <PassLand t={t} tone="gold" />
          <Glow x={560} y={760} r={520} color="gold" opacity={0.55} />
          <g transform="translate(560 1130) scale(0.78)">
            <LionStatue tone="gold" />
          </g>
          {/* a spear planted in the ground and a shield resting against the stone */}
          <Paper d="M 784 1150 L 792 1150 L 760 640 L 754 640 Z" fill={SPARTA.wood} jitter={0} seed={511} />
          <Paper d="M 757 560 L 768 628 L 757 646 L 746 628 Z" fill={SPARTA.bronzeLight} jitter={0} seed={512} />
          <g transform="translate(372 1080) rotate(-12)">
            <Paper d="M -70 0 a 70 70 0 1 0 140 0 a 70 70 0 1 0 -140 0 Z" fill={SPARTA.bronzeDark} jitter={0} seed={513} />
            <Paper d="M -60 0 a 60 60 0 1 0 120 0 a 60 60 0 1 0 -120 0 Z" fill={SPARTA.bronze} jitter={0} seed={514} />
            <Paper d="M -28 26 L 0 -32 L 28 26 L 18 26 L 0 -14 L -18 26 Z" fill={SPARTA.crest} jitter={0} seed={515} />
          </g>
        </Layer>
        <Layer depth={1.25}>
          <Dust t={t} count={50} y0={600} y1={1500} speed={120} color="#f6e2b4" opacity={0.65} seed={521} />
          <Grass y={1560} seed={524} />
          <g transform="translate(1010 1640)">
            <Rocks w={340} color={DRY.rock} shade={DRY.umber} seed={522} />
          </g>
        </Layer>
      </Stage>
      <Narration line="t2_s8" from={Math.round(N * fps)} />
      <Sfx name="sfx_dust" volume={interpolate(t, [0, 0.6, T2.tribute - TR, T2.tribute], [0, 0.5, 0.4, 0], CL)} />
      <Sfx name="mus_honor" from={Math.round(1.0 * fps)} volume={interpolate(t, [1.0, 3.0, T2.tribute - TR, T2.tribute], [0, 0.34, 0.34, 0], CL)} />
    </AbsoluteFill>
  );
};

/* ============================================================ 9. Ending */

export const EndingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 1.0;
  const legend = N + wordAt("t2_s9", "lahirlah");
  const dark = interpolate(t, [0.4, 2.4], [0, 1], { ...CL, easing: EASE });
  const flame = interpolate(t, [legend, legend + 1.5], [0, 1], { ...CL, easing: EASE });
  const titleAt = 6.6;
  return (
    <AbsoluteFill style={{ backgroundColor: "#070605" }}>
      {dark < 1 ? (
        <AbsoluteFill style={{ opacity: 1 - dark }}>
          <Stage camera={{ x: 560, y: 900, zoom: interpolate(t, [0, 2.4], [1.28, 1.34], CL) }}>
            <Layer depth={0.15}>
              <Bands back="#d98c4c" top={-1700} bands={[[400, "#e8a75e"], [700, "#f2c37a"]]} bottom={1300} seed={601} />
              <Sun x={560} y={760} r={90} />
            </Layer>
            <Layer depth={1}>
              <Silhouette color="#2a160b">
                <Piece d={wavyBand(1130, 6, 2, 611, 2400, -500, 1600)} fill="#000" kind="none" jitter={0} />
                <g transform="translate(560 1130) scale(0.78)">
                  <LionStatue />
                </g>
              </Silhouette>
            </Layer>
          </Stage>
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill>
        <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <Glow x={540} y={1000} r={520 * flame + 1} color="gold" opacity={0.7 * flame} />
          <g transform="translate(540 1060)">
            <Flame size={190} seed={620} intensity={flame} palette="gold" />
            {flame > 0.6 ? <Embers count={10} spread={140} height={600} seed={621} speed={0.5} palette="gold" /> : null}
          </g>
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ translate: "0px 230px" }}>
        <EndTitle delay={Math.round(titleAt * fps)} title="TIGA RATUS" subtitle="DI THERMOPYLAE" />
      </AbsoluteFill>
      <Narration line="t2_s9" from={Math.round(N * fps)} />
      <Sfx name="mus_end" from={Math.round(0.9 * fps)} volume={interpolate(t, [0.9, 2.0, T2.ending - 1.2, T2.ending], [0, 0.42, 0.36, 0], CL)} />
      <Sfx name="sfx_wind_hot" volume={interpolate(t, [0, 0.4, 1.6], [0.3, 0.3, 0], CL)} />
    </AbsoluteFill>
  );
};

/* ========================================================= Part 2 composition */

export const ThermopylaePart2: React.FC = () => {
  const { fps } = useVideoConfig();
  const scenes: [string, number, React.FC][] = [
    ["Sebelumnya", T2.recap, RecapScene],
    ["6. Keputusan Leonidas", T2.decision, DecisionScene],
    ["7. Pertempuran terakhir", T2.last, LastStandScene],
    ["8. Penghormatan", T2.tribute, TributeScene],
    ["9. Penutup", T2.ending, EndingScene],
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: "#1d140d" }}>
      <TransitionSeries name="Adegan Part 2">
        {scenes.flatMap(([name, len, Scene], i) => [
          ...(i > 0
            ? [
                <TransitionSeries.Transition
                  key={`tr${i}`}
                  presentation={paperTear(9 + i * 7)}
                  timing={linearTiming({ durationInFrames: TRANSITION })}
                />,
              ]
            : []),
          <TransitionSeries.Sequence key={name} name={name} durationInFrames={Math.round(len * fps)}>
            <Scene />
          </TransitionSeries.Sequence>,
        ])}
      </TransitionSeries>
      <PaperOverlay />
    </AbsoluteFill>
  );
};

const T2_SCENES = Object.values(T2);
export const PART2_FRAMES = T2_SCENES.reduce((sum, sec) => sum + Math.round(sec * 30), 0) - (T2_SCENES.length - 1) * TRANSITION;
