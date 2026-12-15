import React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { tornClip } from "../Prometheus/Captions";
import { Zeus } from "../Prometheus/characters";
import { Embers } from "../Prometheus/fire";
import { Glow, Layer, Paper, PaperOverlay, Stage, rand } from "../Prometheus/paper";
import { Bands, Cloud, Palace, Throne } from "../Prometheus/scenery";
import { paperTear } from "../Prometheus/transition";
import { CL, EASE, TRANSITION, musicVolume } from "../Thermopylae/Part1";
import { Narration, Sfx, TitleBanner, ToBeContinued, wordAt } from "./Captions";
import {
  Crack,
  DryCracks,
  FallingLeaves,
  Flower,
  Petals,
  PetalBurst,
  Pomegranate,
  Sprout,
  Tree,
  UnderHall,
} from "./land";
import { SPRING, UNDER } from "./look";
import { Meadow } from "./meadow";
import { ARM_POSES, Chariot, Goddess, Hades, HeliosSun, Horse, mixArms, type Arms } from "./people";

/** Scene lengths in seconds. Transitions overlap neighbours by TRANSITION frames. */
export const T1 = {
  meadow: 11.6,
  flowers: 10.8,
  abduction: 13.6,
  grief: 12.6,
  helios: 13.0,
  tease: 6.8,
  close: 4.3,
};
const TR = TRANSITION / 30;

const ease = { ...CL, easing: EASE };
/** 0 → 1 → 0: up over `rise` seconds from `at`, held, then down. */
export const bump = (t: number, at: number, rise: number, hold: number, fall: number) =>
  interpolate(t, [at, at + rise, at + rise + hold, at + rise + hold + fall], [0, 1, 1, 0], ease);
/** A blink now and then. */
export const blinkAt = (t: number, times: number[]) => times.some((b) => Math.abs(t - b) < 0.07);

/** Where a world point (on the depth-1 layer) lands on screen. */
export const toScreen = (cam: { x: number; y: number; zoom: number }, x: number, y: number) => [
  540 + (x - cam.x) * cam.zoom,
  960 + (y - cam.y) * cam.zoom,
];

/** Arms with the left arm of one pose and the right arm blended between two. */
const rightArm = (base: Arms, to: Arms, k: number): Arms => [
  base[0],
  base[1],
  [base[2][0] + (to[2][0] - base[2][0]) * k, base[2][1] + (to[2][1] - base[2][1]) * k],
  [base[3][0] + (to[3][0] - base[3][0]) * k, base[3][1] + (to[3][1] - base[3][1]) * k],
];

/* ============================================================ 1. The green world */

export const MeadowScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 1.0;
  const grow = N + wordAt("p1_s1", "tumbuh");
  const pers = N + wordAt("p1_s1", "Persephone");
  const laugh = N + wordAt("p1_s1", "tawa");
  const walkEnd = 6.6;
  const dx = interpolate(t, [0.2, walkEnd], [130, 450], CL);
  const walking = t > 0.2 && t < walkEnd;
  const keys = [0, 1.8, 3.4, 5.6, 7.2, T1.meadow];
  const cam = {
    x: interpolate(t, keys, [540, 540, 340, 380, 600, 610], ease),
    y: interpolate(t, keys, [900, 900, 1000, 990, 980, 975], ease),
    zoom: interpolate(t, keys, [1.0, 1.0, 1.4, 1.35, 1.15, 1.2], ease),
  };
  // Persephone runs in, twirls, then laughs with her arms up
  const px = interpolate(t, [pers - 1.4, pers + 0.2], [1260, 790], ease);
  const running = t > pers - 1.4 && t < pers + 0.2;
  const spin = interpolate(t, [pers + 0.35, pers + 1.35], [0, 1], ease);
  const joy = interpolate(t, [laugh - 0.7, laugh - 0.3], [0, 1], ease);
  const pArms = mixArms(mixArms("down", "open", bump(t, pers + 0.2, 0.3, 0.7, 0.4)), "joy", joy);
  const sprouts = [];
  for (let i = 0, x = 150; x <= 450; x += 34, i++) {
    const pass = 0.2 + ((x - 130) / 320) * (walkEnd - 0.2);
    sprouts.push(
      <g key={i} transform={`translate(${x + (i % 2 ? 18 : -18)} ${1150 + (i % 2) * 8}) scale(0.9)`}>
        <Sprout grow={(t - pass - 0.15) / 1.0} seed={i + 3} />
      </g>,
    );
  }
  return (
    <AbsoluteFill style={{ backgroundColor: SPRING.skyHigh }}>
      <Stage camera={cam}>
        <Meadow t={t} birds={4} seed={3}>
          {sprouts}
          <g transform={`translate(${dx} 1142) scale(0.85)`}>
            <Goddess
              who="demeter"
              walking={walking}
              step={t * 1.3}
              face="smile"
              look={t > pers - 0.6 ? 1 : 0}
              blink={blinkAt(t, [2.6, 5.1, 8.9])}
              wind={Math.sin(t * 1.6) * 0.4}
              seed={510}
            />
          </g>
          <g transform={`translate(${px} 1142) scale(${0.85 * (Math.abs(Math.cos(spin * Math.PI * 2)) * 0.9 + 0.1) * Math.sign(Math.cos(spin * Math.PI * 2) || 1)} 0.85)`}>
            <Goddess
              who="persephone"
              arms={pArms}
              walking={running}
              step={t * 2.2}
              face={t > laugh - 0.6 || (spin > 0.2 && spin < 0.9) ? "laugh" : "smile"}
              look={running ? -0.6 : -0.8}
              wind={running ? 1.2 : Math.sin(t * 1.8) * 0.5}
              seed={560}
            />
          </g>
          <PetalBurst t={t} at={laugh - 0.4} x={790} y={760} count={16} power={0.8} seed={21} />
        </Meadow>
        <Layer depth={1.1}>
          <Petals t={t} count={10} y0={300} y1={1300} speed={70} seed={31} />
        </Layer>
      </Stage>
      <TitleBanner part="PART 1" outAt={3.4 * fps} title="PERSEPHONE" subtitle="DAN MUSIM" titleSize={96} />
      <Narration line="p1_s1" from={Math.round(N * fps)} />
      <Sfx name="mus_meadow" volume={musicVolume(t, T1.meadow, 0.3, 1.2)} />
      <Sfx name="sfx_birds" loop volume={interpolate(t, [0, 1, T1.meadow - TR, T1.meadow], [0, 0.34, 0.34, 0.2], CL)} />
      <Sfx name="sfx_breeze" loop volume={0.22} />
      <Sfx name="sfx_paper" volume={0.45} />
      <Sfx name="sfx_bloom" from={Math.round((grow - 0.1) * fps)} volume={0.35} />
      <Sfx name="sfx_petals" from={Math.round((laugh - 0.45) * fps)} volume={0.35} />
    </AbsoluteFill>
  );
};

/* ============================================================ 2. Picking flowers */

export const FlowersScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.8;
  const ground = N + wordAt("p1_s2", "tanah");
  const opens = N + wordAt("p1_s2", "terbuka");
  const unaware = N + wordAt("p1_s2", "Dia");
  const notice = opens + 0.75;
  const slip = notice + 0.3;
  const picks = [2.7, 4.45];
  const pick = Math.max(...picks.map((p) => bump(t, p, 0.35, 0.25, 0.4)));
  const smell = bump(t, unaware - 0.2, 0.5, 1.6, 0.5);
  const startle = interpolate(t, [notice - 0.1, notice + 0.15], [0, 1], CL);
  const base = mixArms("bouquet", [
    [-80, -340],
    [-58, -372],
    [70, -312],
    [76, -228],
  ], smell);
  const arms = rightArm(base, ARM_POSES.pick, pick);
  const crackOpen = interpolate(t, [ground, opens, notice, T1.flowers], [0, 0.05, 0.1, 0.16], CL);
  const shake = t > opens ? 3 * (rand(frame * 1.7) - 0.5) * (t > notice ? 2 : 1) : 0;
  const keys = [0, 2.2, 5.0, 7.0, notice - 0.2, T1.flowers - 0.2];
  const cam = {
    x: interpolate(t, keys, [540, 560, 550, 545, 540, 512], ease) + shake,
    y: interpolate(t, keys, [960, 990, 985, 1030, 1010, 1060], ease) + shake * 0.6,
    zoom: interpolate(t, keys, [1.05, 1.2, 1.25, 1.15, 1.15, 1.7], ease),
  };
  // the flower that slips from her hand and falls to the cracking ground
  const fk = interpolate(t, [slip, slip + 1.1], [0, 1], { ...CL, easing: (x) => x * x });
  const fx = interpolate(fk, [0, 1], [524, 500]) + Math.sin(fk * 5) * 16;
  const fy = interpolate(fk, [0, 1], [740, 1172]);
  return (
    <AbsoluteFill style={{ backgroundColor: SPRING.skyHigh }}>
      <Stage camera={cam}>
        <Meadow t={t} birds={3} sunX={300} seed={9}>
          <g transform="translate(540 1150) scale(1.25)">
            <Goddess
              who="persephone"
              arms={arms}
              lean={14 * pick - 4 * startle}
              sit={0.4 * pick}
              face={startle > 0.5 ? "shock" : smell > 0.4 ? "laugh" : "smile"}
              look={startle > 0.5 ? -0.4 : pick > 0.3 ? 0.8 : 0.2}
              lookUp={startle > 0.5 ? -1 : 0}
              bouquet={t < slip}
              blink={blinkAt(t, [1.6, 7.6])}
              wind={Math.sin(t * 1.5) * 0.6}
              seed={560}
            />
          </g>
          {/* tall flowers by her side; she picks one at each reach */}
          {picks.map((p, i) =>
            t < p + 0.4 ? (
              <g key={i} transform={`translate(${676 + i * 26} ${1162 + i * 6})`}>
                <Flower h={192 - i * 8} r={26} color={i ? SPRING.yellow : SPRING.white} sway={Math.sin(t * 2 + i) * 6} seed={61 + i * 4} />
              </g>
            ) : null,
          )}
          {t >= slip ? (
            <g transform={`translate(${fx} ${fy}) rotate(${-20 + fk * 140}) scale(0.9)`}>
              <Flower h={90} r={24} color={SPRING.pink} seed={71} />
            </g>
          ) : null}
          <g transform="translate(560 1176)">
            <Crack w={560} open={crackOpen} glow={interpolate(t, [ground, notice], [0.3, 0.8], CL)} seed={81} />
          </g>
        </Meadow>
        <Layer depth={1.1}>
          <Petals t={t} count={9} y0={300} y1={1200} speed={60} seed={33} opacity={interpolate(t, [opens, notice + 0.5], [1, 0], CL)} />
        </Layer>
      </Stage>
      <Narration line="p1_s2" from={Math.round(N * fps)} />
      <Sfx name="mus_flowers" volume={musicVolume(t, T1.flowers, 0.3, 0.6)} />
      <Sfx name="sfx_birds" loop startAt={Math.round(6 * fps)} volume={interpolate(t, [0, TR, ground, opens + 0.5], [0.2, 0.3, 0.3, 0], CL)} />
      <Sfx name="sfx_breeze" loop volume={0.2} />
      <Sfx name="sfx_pick" from={Math.round(2.8 * fps)} volume={0.6} />
      <Sfx name="sfx_crack_soft" from={Math.round((ground - 0.1) * fps)} volume={0.75} />
      <Sfx name="sfx_crack_soft" from={Math.round((notice - 0.2) * fps)} volume={0.5} />
    </AbsoluteFill>
  );
};

/* ============================================================ 3. The abduction */

/** A dark sheet of shadow sweeping right to left across the frame. */
const ShadowSweep: React.FC<{ readonly k: number }> = ({ k }) => {
  if (k <= 0 || k >= 1) return null;
  const x = interpolate(k, [0, 1], [1150, -1550]);
  const edge = (side: number) =>
    Array.from({ length: 21 }, (_, i) => `${side + (rand(i * 3.3 + side) - 0.5) * 90} ${i * 96}`).join(" L ");
  return (
    <AbsoluteFill style={{ translate: `${x}px 0px` }}>
      <svg width={1500} height={1920} viewBox="0 0 1500 1920" style={{ position: "absolute", overflow: "visible" }}>
        <path
          d={`M ${edge(60)} L ${edge(1440).split(" L ").reverse().join(" L ")} Z`}
          fill="#1c1430"
          style={{ filter: "drop-shadow(-14px 0 18px rgba(10,5,20,0.6))" }}
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M ${200 + i * 220} ${100 + i * 300} q 300 ${-120 + i * 40} 520 ${80 + i * 30}`}
            stroke={i % 2 ? UNDER.violet : UNDER.purple}
            strokeWidth={14}
            fill="none"
            strokeLinecap="round"
            opacity={0.7}
          />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

/** Hades close, standing in his chariot, lit violet from the opened earth. */
const HadesPortrait: React.FC<{ readonly t: number; readonly blink: boolean }> = ({ t, blink }) => (
  <Stage camera={{ x: 540, y: 960, zoom: interpolate(t, [0, 3], [1.0, 1.08], CL) }}>
    <Layer depth={0.3}>
      <Bands
        back="#140f26"
        bands={[
          [560, "#1d1636"],
          [1150, "#291f4a"],
        ]}
        bottom={2300}
        seed={171}
      />
      <Glow x={520} y={760} r={760} color="cold" opacity={0.9} />
    </Layer>
    <Layer depth={0.7}>
      <g transform="translate(900 1250) scale(1.3)">
        <Horse phase={t * 1.2} rear={0.55} color="#2a2440" mane="#4b3683" seed={181} />
      </g>
    </Layer>
    <Layer depth={1}>
      {Array.from({ length: 16 }, (_, i) => {
        const k = (t * 0.35 + rand(i * 3.1)) % 1;
        return (
          <path
            key={i}
            transform={`translate(${80 + rand(i * 5.3) * 920} ${1500 - k * 1300})`}
            d="M 0 -8 L 5 0 L 0 8 L -5 0 Z"
            fill={i % 2 ? UNDER.glow : "#d9ccff"}
            opacity={(1 - k) * 0.9}
          />
        );
      })}
      <g transform="translate(500 1700) scale(2.0)">
        <Hades arms="reins" look={-0.25} wind={-0.8 + Math.sin(t * 2) * 0.3} blink={blink} />
      </g>
      <Paper d="M -100 1130 L 1180 1130 Q 1230 1500 1180 2200 L -100 2200 Z" fill="#1c1928" seed={191} jitter={0} />
      <Paper d="M -100 1130 L 1180 1130 L 1180 1158 L -100 1158 Z" fill={UNDER.purple} seed={192} jitter={0} />
      <Paper d="M -100 1236 L 1180 1236 L 1180 1258 L -100 1258 Z" fill="#7d6a3e" seed={193} jitter={0} />
    </Layer>
  </Stage>
);

export const AbductionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 1.4;
  const hades = N + wordAt("p1_s3", "Hades");
  const take = N + wordAt("p1_s3", "membawa");
  const since = N + wordAt("p1_s3", "Sejak");
  const sweepK = interpolate(t, [take - 0.6, take + 0.6], [0, 1], CL);
  const after = sweepK > 0.43;
  const portrait = t > hades - 0.35 && !after;
  const crackY = 1160;
  const crackOpen = interpolate(t, [0, 0.7, since - 0.8, since + 0.1], [0.2, 1, 1, 0], CL);
  const rise = interpolate(t, [0.6, 2.3], [0, 1], { ...CL, easing: (x) => 1 - (1 - x) ** 3 });
  const dive = interpolate(t, [take + 0.3, since - 0.7], [0, 1], { ...CL, easing: (x) => x * x });
  const cy = after ? crackY - 60 + dive * 700 : crackY - 60 + (1 - rise) * 680;
  const cx = after ? 470 + dive * 90 : 470;
  const cang = after ? dive * 26 : (1 - rise) * -22;
  const rear = after ? 0 : bump(t, 1.9, 0.4, 0.6, 0.5) * 0.7;
  const shake = 14 * Math.exp(-t * 2.2) * (rand(frame * 1.31) - 0.5);
  const keys = [0, 0.7, 2.3, take, since - 0.4, since + 1.2, T1.abduction];
  const cam = {
    x: interpolate(t, keys, [540, 540, 560, 560, 560, 320, 280], ease) + shake,
    y: interpolate(t, keys, [920, 920, 900, 870, 920, 1030, 1050], ease) + shake * 0.7,
    zoom: interpolate(t, keys, [1.0, 1.0, 1.1, 1.3, 1.0, 1.35, 1.6], ease),
  };
  const fall = interpolate(t, [0.25, 0.75], [0, 1], ease);
  const quiet = interpolate(t, [since - 0.3, since + 2.6], [0, 1], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: SPRING.skyHigh }}>
      <AbsoluteFill style={{ filter: `saturate(${1 - 0.55 * quiet})` }}>
        <Stage camera={cam}>
          <defs>
            <clipPath id="aboveGround">
              <rect x={-1000} y={-2000} width={3200} height={2000 + crackY + 12} />
            </clipPath>
          </defs>
          <Meadow t={t} birds={after ? 0 : 2} seed={15}>
            {after ? (
              <g transform="translate(236 1160)">
                {[
                  [-40, 4, -78, SPRING.pink],
                  [10, 10, 84, SPRING.white],
                  [52, 2, 100, SPRING.yellow],
                ].map(([x, y, r, c], i) => (
                  <g key={i} transform={`translate(${x} ${y}) rotate(${r as number})`}>
                    <Flower h={80} r={22} color={c as string} seed={90 + i * 5} />
                  </g>
                ))}
              </g>
            ) : (
              <g transform="translate(236 1152) scale(1.0)">
                <Goddess
                  who="persephone"
                  arms={mixArms("bouquet", "startled", fall)}
                  sit={fall}
                  lean={-12 * fall}
                  face="shock"
                  look={0.9}
                  lookUp={0.3}
                  bouquet={t < 0.35}
                  wind={-0.8}
                  seed={560}
                />
              </g>
            )}
            <g transform={`translate(690 ${crackY})`}>
              <Crack w={720} open={crackOpen} glow={1} part="back" seed={83} />
            </g>
            <g clipPath="url(#aboveGround)">
              <g transform={`translate(${cx} ${cy}) rotate(${cang}) scale(0.85)`}>
                <Chariot
                  t={t}
                  speed={after ? 1.4 : 1}
                  rear={rear}
                  withPersephone={after}
                  wisps={after}
                  hadesLook={after ? 0.4 : -0.5}
                />
              </g>
            </g>
            <g transform={`translate(690 ${crackY})`}>
              <Crack w={720} open={crackOpen} glow={1} part="all" seed={83} />
            </g>
            <PetalBurst t={t} at={0.35} x={260} y={800} count={22} power={1.2} seed={41} />
          </Meadow>
          <Layer depth={1.1}>
            {t > since ? (
              <g
                transform={`translate(${300 + Math.sin(t * 1.3) * 40} ${interpolate(t, [since, T1.abduction], [700, 1120])}) rotate(${t * 60})`}
              >
                <ellipse rx={12} ry={7} fill={SPRING.pink} />
              </g>
            ) : null}
          </Layer>
        </Stage>
      </AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: "#6f7fa6", mixBlendMode: "multiply", opacity: 0.5 * quiet }} />
      {portrait ? (
        <AbsoluteFill style={{ opacity: interpolate(t, [hades - 0.35, hades - 0.1], [0, 1], CL) }}>
          <HadesPortrait t={t - hades} blink={blinkAt(t, [hades + 1.6])} />
        </AbsoluteFill>
      ) : null}
      <ShadowSweep k={sweepK} />
      <Narration line="p1_s3" from={Math.round(N * fps)} />
      <Sfx
        name="mus_dark"
        volume={interpolate(t, [0, 0.2, since, T1.abduction - TR, T1.abduction], [0, 0.38, 0.34, 0.2, 0], CL)}
      />
      <Sfx name="sfx_earth_split" volume={0.9} />
      <Sfx name="sfx_petals" from={Math.round(0.3 * fps)} volume={0.4} />
      <Sfx name="sfx_hooves" from={Math.round(0.8 * fps)} volume={0.6} />
      <Sfx name="sfx_paper" from={Math.round((take - 0.55) * fps)} volume={0.5} />
      <Sfx name="sfx_hooves" from={Math.round((take + 0.2) * fps)} volume={0.5} />
      <Sfx name="sfx_crack_soft" from={Math.round((since - 0.9) * fps)} volume={0.45} />
      <Sfx
        name="sfx_breeze"
        loop
        from={Math.round(since * fps)}
        volume={interpolate(t, [since, since + 1.5], [0, 0.18], CL)}
      />
    </AbsoluteFill>
  );
};

/* ============================================================ 4. Demeter's grief */

export const GriefScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.9;
  const sad = N + wordAt("p1_s4", "Saking");
  const die = N + wordAt("p1_s4", "mulai");
  const wide = N + wordAt("p1_s4", "penjuru");
  const walkEnd = sad - 0.1;
  const dx = interpolate(t, [0.1, walkEnd], [980, 540], CL);
  const walking = t > 0.1 && t < walkEnd;
  const kneel = interpolate(t, [sad + 0.1, sad + 1.0], [0, 1], ease);
  const call = bump(t, wide - 1.3, 0.4, 1.0, 0.4);
  const low: Arms = [
    [-62, -318],
    [-10, -352],
    [84, -326],
    [104, -262],
  ];
  const arms = mixArms(mixArms("torch", "call", call), low, kneel);
  const wither = interpolate(t, [0, die - 0.5, T1.grief - 0.6], [0.2, 0.45, 1.0], CL);
  const keys = [0, walkEnd, sad + 1.1, die - 0.3, T1.grief];
  const cam = {
    x: interpolate(t, keys, [900, 600, 560, 560, 540], ease),
    y: interpolate(t, keys, [930, 940, 1000, 985, 930], ease),
    zoom: interpolate(t, keys, [1.25, 1.25, 1.45, 1.4, 1.02], ease),
  };
  const D = 0.85;
  const handLocal = arms[3];
  const torchX = dx + handLocal[0] * D;
  const torchY = 1142 + kneel * 130 * D + (handLocal[1] - 70) * D;
  const [sx, sy] = toScreen(cam, torchX, torchY);
  const lightR = 260 * cam.zoom;
  return (
    <AbsoluteFill style={{ backgroundColor: "#262a4c" }}>
      <Stage camera={cam}>
        <Meadow t={t} wither={wither} night birds={0} sunX={260} flowers={60} seed={21}>
          <g transform="translate(160 1080) scale(0.95)">
            <Tree t={t} wither={wither} bare={interpolate(t, [die - 0.5, T1.grief], [0, 0.75], CL)} seed={131} />
          </g>
          <FallingLeaves t={t} amount={interpolate(t, [0, die, T1.grief], [0.3, 0.6, 1], CL)} x={160} y={700} seed={141} />
          <g transform="translate(560 1250)">
            <DryCracks amount={interpolate(t, [die - 0.2, T1.grief - 0.4], [0, 1], CL)} w={1100} seed={151} />
          </g>
          <g transform={`translate(${dx} 1142) scale(${D})`}>
            <Goddess
              who="demeter"
              arms={arms}
              torch={1}
              walking={walking}
              step={t * 1.15}
              sit={kneel}
              lean={kneel * 4}
              face={kneel > 0.4 ? "sad" : "worry"}
              look={kneel > 0.4 ? 0 : call > 0.3 ? -0.9 : -0.5}
              lookUp={kneel > 0.4 ? -1 : 0}
              blink={kneel > 0.6 && t > die}
              wind={-0.8 + Math.sin(t * 2) * 0.3}
              seed={510}
            />
          </g>
        </Meadow>
      </Stage>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${sx}px ${sy}px, #ffffff 0px, #fff1dc ${lightR * 0.45}px, #6b6fa6 ${lightR * 1.6}px, #4d5088 ${lightR * 3}px)`,
          mixBlendMode: "multiply",
        }}
      />
      <Narration line="p1_s4" from={Math.round(N * fps)} />
      <Sfx name="mus_sad" volume={musicVolume(t, T1.grief, 0.34, 0.8)} />
      <Sfx name="sfx_wind_cold" loop volume={interpolate(t, [0, 0.8, T1.grief - TR, T1.grief], [0, 0.3, 0.3, 0.15], CL)} />
      <Sfx name="sfx_torch" loop volume={interpolate(t, [0, 0.5, T1.grief - TR, T1.grief], [0, 0.28, 0.28, 0], CL)} />
    </AbsoluteFill>
  );
};

/* ============================================================ 5. Helios and Zeus */

export const HeliosScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.8;
  const sees = N + wordAt("p1_s5", "melihat");
  const tells = N + wordAt("p1_s5", "cerita");
  const finally_ = N + wordAt("p1_s5", "Akhirnya");
  const decides = N + wordAt("p1_s5", "memutuskan");
  const back = N + wordAt("p1_s5", "dikembalikan");
  const lift = interpolate(t, [finally_ - 0.4, finally_ + 0.45], [0, 1], ease);
  const beam = interpolate(t, [tells - 0.4, tells + 0.4], [0, 1], CL);
  const camA = {
    x: 540,
    y: interpolate(t, [0, sees - 0.4, sees + 0.8, T1.helios], [430, 480, 860, 880], ease),
    zoom: interpolate(t, [0, sees - 0.4, sees + 0.8, T1.helios], [1.35, 1.3, 0.95, 0.95], ease),
  };
  const kB = [finally_ - 0.4, decides, back, T1.helios];
  const camB = {
    x: interpolate(t, kB, [540, 540, 500, 480], ease),
    y: interpolate(t, kB, [1010, 990, 1000, 1010], ease),
    zoom: interpolate(t, kB, [1.0, 1.08, 1.05, 1.1], ease),
  };
  const raise = interpolate(t, [decides - 0.1, decides + 0.3], [0, 1], CL);
  const flash = bump(t, decides + 0.05, 0.08, 0.05, 0.5);
  const joy = interpolate(t, [back - 0.2, back + 0.4], [0, 1], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0d1f3f" }}>
      {lift > 0 ? (
        <AbsoluteFill>
          <Stage camera={camB}>
            <Layer depth={0.2}>
              <Bands
                back="#0d1f3f"
                bands={[
                  [500, "#173a6b"],
                  [900, "#2f5d97"],
                ]}
                bottom={2200}
                seed={41}
              />
            </Layer>
            <Layer depth={1}>
              <Glow x={540} y={760} r={700} color="cold" opacity={0.45} />
              <Glow x={540} y={760} r={560} color="gold" opacity={0.6 * flash + 0.5 * joy} />
              <g transform="translate(540 1235)">
                <Palace />
              </g>
              <g transform="translate(560 1228) scale(1.05)">
                <Throne />
              </g>
              <g transform="translate(560 1228) scale(1.22)">
                <Zeus seated arm={raise > 0.5 ? "raise" : "rest"} boltGlow={0.3 + raise * 0.4 + flash} />
              </g>
              <g transform="translate(150 1345)">
                <Cloud w={560} seed={60} />
              </g>
              <g transform="translate(930 1350)">
                <Cloud w={600} seed={62} />
              </g>
              <g transform="translate(250 1262) scale(0.72)">
                <Goddess
                  who="demeter"
                  arms="plead"
                  sit={1}
                  face={joy > 0.5 ? "smile" : "worry"}
                  look={1}
                  lookUp={0.6}
                  blink={blinkAt(t, [finally_ + 1.0])}
                  seed={510}
                />
              </g>
              <g transform="translate(250 1180)">
                <Embers count={14} spread={260} height={420} palette="gold" seed={7} speed={0.6} size={8} />
              </g>
              <g transform="translate(540 1430)">
                <Cloud w={820} seed={64} />
              </g>
              <g transform="translate(260 1560)">
                <Cloud w={700} seed={66} color="#c9d9ec" shade="#8fa9c9" />
              </g>
            </Layer>
          </Stage>
          <AbsoluteFill style={{ backgroundColor: "#fff4d6", opacity: flash * 0.3 }} />
        </AbsoluteFill>
      ) : null}
      {lift < 1 ? (
        <AbsoluteFill
          style={{
            translate: `0px ${-lift * 2200}px`,
            rotate: `${-lift * 5}deg`,
            filter: "drop-shadow(0 18px 0 rgba(30,15,5,0.45))",
          }}
        >
          <AbsoluteFill style={{ clipPath: tornClip(53, 34), backgroundColor: SPRING.skyHigh }}>
            <Stage camera={camA}>
              <Meadow t={t} wither={0.85} sun={false} groundY={1000} flowers={40} seed={27}>
                <g transform="translate(540 1080) scale(0.8)">
                  <Goddess
                    who="demeter"
                    arms={mixArms("down", "plead", beam)}
                    sit={1}
                    face={beam > 0.5 ? "calm" : "sad"}
                    lookUp={beam > 0.3 ? 1 : -1}
                    blink={blinkAt(t, [1.9])}
                    seed={510}
                  />
                </g>
                {beam > 0 ? (
                  <g opacity={beam}>
                    <path d="M 470 560 L 610 560 L 700 1100 L 380 1100 Z" fill="url(#glowGold)" style={{ mixBlendMode: "screen" }} />
                    <path d="M 500 560 L 580 560 L 640 1090 L 440 1090 Z" fill="#fff0c0" opacity={0.35} style={{ mixBlendMode: "screen" }} />
                  </g>
                ) : null}
              </Meadow>
              <Layer depth={0.6}>
                <g transform="translate(540 400)">
                  <HeliosSun r={180} t={t} pity={1} look={0} blink={blinkAt(t, [2.4, 4.0])} />
                </g>
              </Layer>
            </Stage>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      <Narration line="p1_s5" from={Math.round(N * fps)} />
      <Sfx name="mus_hope" volume={musicVolume(t, T1.helios, 0.32, 0.8)} />
      <Sfx name="sfx_wind_cold" loop volume={interpolate(t, [0, 0.5, 2.5, 4], [0, 0.18, 0.18, 0], CL)} />
      <Sfx name="sfx_shimmer" from={Math.round((tells - 0.4) * fps)} volume={0.5} />
      <Sfx name="sfx_paper" from={Math.round((finally_ - 0.4) * fps)} volume={0.45} />
      <Sfx name="sfx_thump" from={Math.round(decides * fps)} volume={0.4} />
      <Sfx name="sfx_shimmer" from={Math.round((back - 0.2) * fps)} volume={0.5} />
    </AbsoluteFill>
  );
};

/* ============================================================ Cliffhanger */

/** A small stone table with a pomegranate on a dark plate. Origin at its foot. */
export const PomegranateStand: React.FC<{ readonly t: number; readonly shine?: number }> = ({ shine = 0.6 }) => (
  <g>
    <Paper d="M -26 0 L -18 -150 L 18 -150 L 26 0 Z" fill={UNDER.stoneDark} seed={401} jitter={0} />
    <Paper d="M -90 -150 L 90 -150 L 80 -170 L -80 -170 Z" fill={UNDER.stoneLight} seed={402} jitter={0} />
    <Paper d="M -78 -172 Q 0 -150 78 -172 Q 60 -190 0 -192 Q -60 -190 -78 -172 Z" fill="#14111f" seed={403} jitter={0} />
    <g transform="translate(0 -232)">
      <Pomegranate r={58} shine={shine} />
    </g>
  </g>
);

export const TeaseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.9;
  const home = N + wordAt("p1_tease", "pulang");
  const keys = [0, home, T1.tease];
  const cam = {
    x: interpolate(t, keys, [610, 640, 800], ease),
    y: interpolate(t, keys, [1010, 990, 1000], ease),
    zoom: interpolate(t, keys, [1.1, 1.25, 1.45], ease),
  };
  const up = interpolate(t, [home - 0.5, home + 0.2], [0, 1], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: UNDER.sky }}>
      <Stage camera={cam}>
        <Layer depth={1}>
          <UnderHall t={t} light={0.35 + 0.25 * up} lightX={600} throne={false} seed={301} />
          <g transform="translate(920 1190)">
            <PomegranateStand t={t} shine={0.5 + 0.3 * Math.sin(t * 3)} />
          </g>
          <g transform="translate(620 1180) scale(1.3)">
            <Goddess
              who="persephone"
              arms="palms"
              sit={1}
              face="worry"
              lookUp={up}
              look={up > 0.5 ? 0 : 0.3}
              blink={blinkAt(t, [1.7])}
              seed={560}
            />
          </g>
        </Layer>
      </Stage>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 45%, rgba(0,0,0,0) 50%, rgba(10,6,24,0.55) 100%)" }} />
      <Narration line="p1_tease" from={Math.round(N * fps)} />
      <Sfx name="mus_tease" volume={interpolate(t, [0, 0.4, T1.tease - TR, T1.tease], [0, 0.36, 0.36, 0.3], CL)} />
      <Sfx name="sfx_wind_cold" loop volume={0.12} />
    </AbsoluteFill>
  );
};

/* ========================================================= Closing of Part 1 */

export const CloseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const handoff = (T1.tease - TR) * fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#1a1530" }}>
      <Stage camera={{ x: 540, y: 960, zoom: interpolate(t, [0, T1.close], [1.06, 1], CL) }}>
        <Layer depth={1}>
          <Bands
            back="#1a1530"
            bands={[
              [500, "#231b40"],
              [1300, "#2e2350"],
            ]}
            bottom={2300}
            seed={281}
          />
          <Glow x={540} y={1500} r={700} color="cold" opacity={0.6} />
          <g transform="translate(540 1520) rotate(-8)">
            <Pomegranate r={250} shine={0.7} />
          </g>
        </Layer>
      </Stage>
      <ToBeContinued delay={Math.round(0.2 * fps)} />
      <Narration line="p1_close" from={Math.round(0.5 * fps)} captions={false} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_thump" from={Math.round(0.25 * fps)} volume={0.55} />
      <Sfx
        name="mus_tease"
        startAt={Math.round(handoff)}
        volume={interpolate(t, [0, TR, T1.close - 0.9, T1.close], [0, 0.34, 0.28, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ========================================================= Part 1 composition */

export const PersephonePart1: React.FC = () => {
  const { fps } = useVideoConfig();
  const scenes: [string, number, React.FC][] = [
    ["1. Dunia yang hijau", T1.meadow, MeadowScene],
    ["2. Padang bunga", T1.flowers, FlowersScene],
    ["3. Penculikan", T1.abduction, AbductionScene],
    ["4. Duka Demeter", T1.grief, GriefScene],
    ["5. Helios dan Zeus", T1.helios, HeliosScene],
    ["Apa Persephone bisa pulang?", T1.tease, TeaseScene],
    ["Kita lanjut Part 2", T1.close, CloseScene],
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: "#1d140d" }}>
      <TransitionSeries name="Adegan Part 1">
        {scenes.flatMap(([name, len, Scene], i) => [
          ...(i > 0
            ? [
                <TransitionSeries.Transition
                  key={`tr${i}`}
                  presentation={paperTear(5 + i * 6)}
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

const T1_SCENES = Object.values(T1);
export const PART1_FRAMES =
  T1_SCENES.reduce((sum, sec) => sum + Math.round(sec * 30), 0) - (T1_SCENES.length - 1) * TRANSITION;

