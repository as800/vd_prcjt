import React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { tornClip } from "../Prometheus/Captions";
import {
  Glow,
  Layer,
  Paper,
  PaperOverlay,
  Stage,
  wavyBand,
} from "../Prometheus/paper";
import { Bands, Moon, Stars, Sun } from "../Prometheus/scenery";
import { paperTear } from "../Prometheus/transition";
import { Narration, Sfx, TitleBanner, ToBeContinued, wordAt } from "./Captions";
import {
  Banner,
  CliffWall,
  FireDot,
  Road,
  Rocks,
  Sea,
  ShieldRow,
  Tent,
  Xerxes,
} from "./land";
import { DRY, NIGHT, Dust, Silhouette, ridge, Piece } from "./look";
import {
  ArmyRow,
  Ephialtes,
  Hoplite,
  HopliteSide,
  LeonidasPortrait,
  Persian,
  Shield,
} from "./people";

export const CL = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
export const EASE = Easing.bezier(0.45, 0, 0.25, 1);

/** Scene lengths in seconds. Transitions overlap neighbours by TRANSITION frames. */
export const T1 = {
  army: 9.5,
  pass: 12.0,
  leonidas: 11.5,
  defense: 9.5,
  betrayal: 11.3,
  tease: 7.8,
  close: 4.5,
};
export const TRANSITION = 18;
const TR = TRANSITION / 30;

/** Fade music in at the start of a scene and out over the closing transition. */
export const musicVolume = (
  t: number,
  len: number,
  level: number,
  fadeIn = 0.8,
) => interpolate(t, [0, fadeIn, len - TR, len], [0, level, level, 0], CL);

/* ============================================================ 1. The army */

const ARMY_ROWS: {
  y: number;
  s: number;
  gap: number;
  color: string;
  speed: number;
  depth: number;
}[] = [
  { y: 862, s: 0.16, gap: 15, color: "#ad8f6b", speed: -12, depth: 0.55 },
  { y: 886, s: 0.21, gap: 19, color: "#9e8060", speed: -16, depth: 0.62 },
  { y: 916, s: 0.27, gap: 23, color: "#8c6e51", speed: -21, depth: 0.7 },
  { y: 956, s: 0.35, gap: 29, color: "#785b43", speed: -27, depth: 0.8 },
  { y: 1006, s: 0.45, gap: 37, color: "#614835", speed: -34, depth: 0.9 },
  { y: 1066, s: 0.58, gap: 48, color: "#4a362a", speed: -42, depth: 1 },
  { y: 1140, s: 0.74, gap: 60, color: "#35271d", speed: -52, depth: 1 },
];
/** Nearer rows, in front of the king's knoll. */
const NEAR_ROWS: typeof ARMY_ROWS = [
  { y: 1240, s: 0.95, gap: 76, color: "#2c2017", speed: -62, depth: 1.05 },
  { y: 1365, s: 1.2, gap: 96, color: "#251a13", speed: -74, depth: 1.12 },
  { y: 1520, s: 1.5, gap: 120, color: "#1f1610", speed: -86, depth: 1.2 },
];

export const ArmyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.9;
  const xerxes = N + wordAt("t1_s1", "Xerxes");
  const vast = N + wordAt("t1_s1", "pasukan");
  const keys = [0, xerxes - 0.35, xerxes + 0.9, vast + 0.5, T1.army];
  const ease = { ...CL, easing: EASE };
  const camera = {
    x: interpolate(t, keys, [540, 540, 680, 590, 560], ease),
    y: interpolate(t, keys, [930, 935, 985, 930, 915], ease),
    zoom: interpolate(t, keys, [1.0, 1.03, 1.36, 1.05, 1.0], ease),
  };
  return (
    <AbsoluteFill style={{ backgroundColor: DRY.skyHigh }}>
      <Stage camera={camera}>
        <Layer depth={0.1}>
          <Bands
            back={DRY.skyHigh}
            bands={[
              [420, "#ecca8f"],
              [640, DRY.skyLow],
            ]}
            bottom={1300}
            seed={11}
          />
          <Sun x={300} y={560} r={84} />
        </Layer>
        <Layer depth={0.3}>
          <Paper
            d={ridge(830, 170, 5, 21)}
            fill="#c2a27b"
            kind="torn"
            jitter={0}
            seed={21}
          />
          <Paper
            d={ridge(850, 90, 8, 23)}
            fill="#b39169"
            kind="torn"
            jitter={0}
            seed={23}
          />
        </Layer>
        <Layer depth={0.5}>
          <Paper
            d={wavyBand(850, 6, 3, 31, 2400)}
            fill={DRY.sand}
            kind="torn"
            jitter={0}
            seed={31}
          />
          {[
            [70, 858, 0.3],
            [160, 852, 0.36],
            [262, 860, 0.28],
            [930, 856, 0.3],
            [1010, 860, 0.26],
          ].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <Tent
                seed={700 + i * 10}
                stripe={i % 2 ? "#8e2a3a" : "#3b3f6e"}
              />
            </g>
          ))}
        </Layer>
        {ARMY_ROWS.map((r, i) => (
          <Layer key={i} depth={r.depth}>
            {i === 2 || i === 4
              ? [0, 1, 2].map((b) => {
                  const span = 1680;
                  const x =
                    -300 +
                    ((((b * 560 + i * 130 + t * r.speed) % span) + span) %
                      span);
                  return (
                    <g
                      key={b}
                      transform={`translate(${x} ${r.y - 4}) scale(${r.s * 0.75})`}
                    >
                      <Banner
                        seed={720 + i * 7 + b}
                        color={b % 2 ? "#3b3f6e" : "#8e2a3a"}
                      />
                    </g>
                  );
                })
              : null}
            <ArmyRow
              y={r.y}
              scale={r.s}
              gap={r.gap}
              t={t}
              speed={r.speed}
              color={r.color}
              seed={40 + i * 17}
            />
          </Layer>
        ))}
        <Layer depth={1}>
          <Paper
            d="M 500 1210 Q 590 1112 800 1104 Q 1010 1110 1140 1210 Z"
            fill={DRY.stoneDark}
            kind="torn"
            jitter={0}
            seed={61}
          />
          <Paper
            d="M 560 1210 Q 640 1150 760 1140 Q 700 1170 690 1210 Z"
            fill={DRY.stone}
            jitter={0}
            seed={62}
          />
          <g transform="translate(800 1124) scale(0.5)">
            <Xerxes />
          </g>
          <g transform="translate(1000 1146) scale(0.42)">
            <Persian seed={3} tunic="#8e2a3a" />
          </g>
          <g transform="translate(610 1150) scale(0.4)">
            <Persian seed={4} />
          </g>
        </Layer>
        {NEAR_ROWS.map((r, i) => (
          <Layer key={i} depth={r.depth}>
            <ArmyRow
              y={r.y}
              scale={r.s}
              gap={r.gap}
              t={t}
              speed={r.speed}
              color={r.color}
              seed={160 + i * 17}
            />
          </Layer>
        ))}
        <Layer depth={1.1}>
          <Dust
            t={t}
            count={46}
            y0={820}
            y1={1400}
            speed={-70}
            color="#f1dcae"
            opacity={0.55}
            seed={71}
          />
        </Layer>
        <Layer depth={1.4}>
          <ArmyRow
            y={1860}
            scale={2.4}
            gap={190}
            t={t}
            speed={-100}
            color="#1a120c"
            seed={81}
          />
        </Layer>
      </Stage>
      <TitleBanner
        part="PART 1"
        outAt={3.4 * fps}
        title="TIGA RATUS"
        subtitle="DI THERMOPYLAE"
        titleSize={100}
      />
      <Narration line="t1_s1" from={Math.round(N * fps)} />
      <Sfx name="mus_army" volume={musicVolume(t, T1.army, 0.38, 1.2)} />
      <Sfx
        name="sfx_march"
        volume={interpolate(
          t,
          [0, 1, T1.army - TR, T1.army],
          [0, 0.55, 0.55, 0],
          CL,
        )}
      />
      <Sfx
        name="sfx_drums_far"
        from={Math.round(0.3 * fps)}
        loop
        volume={interpolate(
          t,
          [0, 1, T1.army - TR, T1.army],
          [0, 0.45, 0.45, 0],
          CL,
        )}
      />
      <Sfx
        name="sfx_wind_hot"
        volume={interpolate(
          t,
          [0, 1, T1.army - TR, T1.army],
          [0, 0.3, 0.3, 0],
          CL,
        )}
      />
    </AbsoluteFill>
  );
};

/* ============================================================ 2. The pass */

/** Tufts of dry grass along a line, cut from dark paper. */
export const Grass: React.FC<{
  readonly y: number;
  readonly seed: number;
  readonly color?: string;
  readonly xs?: number[];
}> = ({ y, seed, color = "#6e5532", xs = [120, 300, 760, 940] }) => (
  <>
    {xs.map((x, i) => (
      <Paper
        key={i}
        d={`M ${x - 40} ${y} L ${x - 30} ${y - 50} L ${x - 14} ${y - 8} L ${x - 4} ${y - 74} L ${x + 8} ${y - 6} L ${x + 22} ${y - 58} L ${x + 34} ${y - 4} L ${x + 44} ${y - 36} L ${x + 50} ${y} Z`}
        fill={color}
        seed={seed + i}
        jitter={0.6}
      />
    ))}
  </>
);

/** The narrow pass between the cliff and the sea, seen along the road. */
export const PassLand: React.FC<{
  readonly t: number;
  readonly tone?: "day" | "gold" | "night";
}> = ({ t, tone = "day" }) => {
  const night = tone === "night";
  const gold = tone === "gold";
  return (
    <>
      <Sea
        t={t}
        horizon={800}
        shoreTop={600}
        shoreBottom={1500}
        gold={gold}
        night={night}
      />
      <Paper
        d={ridge(805, 40, 4, 91, 812, 760, 1500)}
        fill={gold ? "#a87d54" : night ? "#262a3a" : "#8f8a7c"}
        kind="torn"
        jitter={0}
        seed={91}
      />
      <Road
        horizon={800}
        left={[440, -320]}
        right={[640, 1460]}
        color={night ? "#4a4557" : gold ? "#dcb279" : DRY.sand}
        stones={night ? "#373344" : DRY.sandDark}
      />
      <CliffWall
        edgeTop={360}
        edgeBottom={470}
        top={-1500}
        bottom={810}
        seed={300}
        tone={tone}
      />
      <Paper
        d="M -500 780 L 474 792 L 420 900 L 250 1200 L -100 1900 L -500 2400 Z"
        fill={gold ? "#7e5634" : night ? "#2a2a37" : DRY.stoneDark}
        kind="torn"
        jitter={0}
        seed={95}
      />
      <g transform="translate(150 1120)">
        <Rocks
          w={260}
          seed={96}
          color={night ? "#31313f" : DRY.stoneDark}
          shade={night ? "#23232e" : DRY.rock}
        />
      </g>
    </>
  );
};

/** The Spartan line on the road: ranks of shields behind, full figures in front. */
export const Phalanx: React.FC<{
  readonly sway?: number;
  readonly front?: boolean;
}> = ({ sway = 0, front = true }) => (
  <>
    <ShieldRow n={9} x0={452} gap={22} y={884} scale={0.12} seed={810} />
    <ShieldRow n={9} x0={420} gap={30} y={912} scale={0.16} seed={820} />
    <ShieldRow n={8} x0={386} gap={42} y={950} scale={0.22} seed={830} />
    <ShieldRow
      n={7}
      x0={346}
      gap={58}
      y={1000}
      scale={0.29}
      seed={840}
      sway={sway}
    />
    <ShieldRow
      n={7}
      x0={300}
      gap={78}
      y={1060}
      scale={0.36}
      seed={850}
      sway={sway}
    />
    {front
      ? [270, 372, 474, 576, 678, 780].map((x, i) => (
          <g
            key={i}
            transform={`translate(${x} ${1128 + (i % 2) * 6}) scale(0.41)`}
          >
            <Hoplite seed={i + 1} wind={1.3} />
          </g>
        ))
      : null}
  </>
);

export const PassScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 2.6;
  const keys = [0, 0.8, 6.2, T1.pass];
  const camera = {
    x: 540,
    y: interpolate(t, keys, [-260, -260, 985, 1010], { ...CL, easing: EASE }),
    zoom: interpolate(t, keys, [1.0, 1.0, 1.06, 1.34], { ...CL, easing: EASE }),
  };
  const clink = [6.4, 7.3, 7.55, 8.6].reduce(
    (a, c) => a + Math.max(0, 1 - Math.abs(t - c) * 5),
    0,
  );
  return (
    <AbsoluteFill style={{ backgroundColor: DRY.skyHigh }}>
      <Stage camera={camera}>
        <Layer depth={0.15}>
          <Bands
            back="#e3bd80"
            top={-1700}
            bands={[
              [-500, "#e8c68c"],
              [200, "#eed3a0"],
              [560, DRY.skyLow],
            ]}
            bottom={1300}
            seed={101}
          />
          <Sun x={790} y={-120} r={80} />
        </Layer>
        <Layer depth={0.35}>
          <Paper
            d={ridge(812, 360, 3, 111, 2400, 300, 1500)}
            fill="#b89c7d"
            kind="torn"
            jitter={0}
            seed={111}
          />
          <Paper
            d={ridge(812, 170, 5, 113, 2400, 500, 1500)}
            fill="#a98a69"
            kind="torn"
            jitter={0}
            seed={113}
          />
        </Layer>
        <Layer depth={1}>
          <PassLand t={t} />
          <Phalanx sway={clink * 6} />
        </Layer>
        <Layer depth={1.3}>
          <Dust
            t={t}
            count={30}
            y0={700}
            y1={1500}
            speed={50}
            color="#f3e0b6"
            opacity={0.5}
            seed={121}
          />
          <g transform="translate(1010 1620)">
            <Rocks w={340} color={DRY.rock} shade={DRY.umber} seed={122} />
          </g>
          <g transform="translate(60 1700)">
            <Rocks w={420} color={DRY.umber} shade="#2c2219" seed={123} />
          </g>
          <Grass y={1560} seed={124} />
        </Layer>
      </Stage>
      <Narration line="t1_s2" from={Math.round(N * fps)} />
      <Sfx
        name="mus_pass"
        from={Math.round(1.2 * fps)}
        volume={interpolate(
          t,
          [1.2, 3.5, T1.pass - TR, T1.pass],
          [0, 0.32, 0.32, 0],
          CL,
        )}
      />
      <Sfx
        name="sfx_wind_hot"
        volume={interpolate(
          t,
          [0, 0.6, T1.pass - TR, T1.pass],
          [0, 0.32, 0.25, 0],
          CL,
        )}
      />
      <Sfx name="sfx_shields" from={Math.round(6.0 * fps)} volume={0.55} />
    </AbsoluteFill>
  );
};

/* ======================================================= 3. King Leonidas */

export const LeonidasScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 1.6;
  const reveal = N + wordAt("t1_s3", "Baginya") - 0.35;
  const lift = interpolate(t, [reveal, reveal + 0.8], [0, 1], {
    ...CL,
    easing: Easing.bezier(0.55, 0, 0.35, 1),
  });
  const walkStart = reveal + 0.15;
  const walkEnd = walkStart + 3.0;
  const lx = interpolate(t, [walkStart, walkEnd], [150, 560], CL);
  const walking = t > walkStart && t < walkEnd;
  const step = walking ? (t - walkStart - 0.2) / 1.4 + 0.25 : 0;
  const inspect = interpolate(
    t,
    [walkEnd + 0.3, walkEnd + 1.0, 10.4, 11.0],
    [0, 1, 1, 0],
    { ...CL, easing: EASE },
  );
  const blink = Math.abs(t - 2.7) < 0.07 || Math.abs(t - reveal + 0.9) < 0.06;
  const gaze = t < N + wordAt("t1_s3", "ini") ? "front" : "right";
  return (
    <AbsoluteFill style={{ backgroundColor: DRY.skyHigh }}>
      {lift > 0 ? (
        <Stage
          camera={{
            x: 540 + (lx - 540) * 0.35,
            y: interpolate(t, [reveal, T1.leonidas], [900, 890], CL),
            zoom: interpolate(t, [reveal, T1.leonidas], [1.38, 1.5], {
              ...CL,
              easing: EASE,
            }),
          }}
        >
          <Layer depth={0.15}>
            <Bands
              back={DRY.skyHigh}
              bands={[[560, DRY.skyLow]]}
              bottom={1300}
              seed={131}
            />
          </Layer>
          <Layer depth={0.4}>
            <Paper
              d={ridge(800, 220, 4, 133)}
              fill="#b89c7d"
              kind="torn"
              jitter={0}
              seed={133}
            />
            <CliffWall
              edgeTop={60}
              edgeBottom={140}
              top={-900}
              bottom={880}
              seed={330}
            />
          </Layer>
          <Layer depth={1}>
            <Paper
              d={wavyBand(865, 8, 3, 141, 2400)}
              fill={DRY.sand}
              kind="torn"
              jitter={0}
              seed={141}
            />
            <ShieldRow
              n={12}
              x0={-60}
              gap={98}
              y={890}
              scale={0.42}
              seed={860}
            />
            <Paper
              d={wavyBand(960, 6, 2, 143, 2400)}
              fill={DRY.sandDark}
              kind="torn"
              jitter={0}
              seed={143}
            />
            <g
              transform={`translate(${lx} ${1020 - Math.abs(Math.sin(step * Math.PI * 2)) * 5}) scale(0.66)`}
            >
              <HopliteSide
                open
                king
                step={step}
                inspect={inspect}
                spearUp
                seed={7}
                wind={1.2}
              />
            </g>
          </Layer>
          <Layer depth={1.2}>
            <Dust
              t={t}
              count={22}
              y0={800}
              y1={1300}
              speed={40}
              color="#f3e0b6"
              opacity={0.5}
              seed={151}
            />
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
          <AbsoluteFill
            style={{ clipPath: tornClip(41, 34), backgroundColor: "#d9a35e" }}
          >
            <Stage
              camera={{
                x: 540,
                y: 960,
                zoom: interpolate(t, [0, reveal], [1.0, 1.1], CL),
              }}
            >
              <Layer depth={0.2}>
                <Bands
                  back="#cf9655"
                  bands={[
                    [300, "#d9a35e"],
                    [900, "#e2b46f"],
                  ]}
                  bottom={2200}
                  seed={161}
                />
              </Layer>
              <Layer depth={0.45}>
                <g opacity={0.55}>
                  <ShieldRow
                    n={6}
                    x0={-40}
                    gap={230}
                    y={1900}
                    scale={1.1}
                    seed={870}
                  />
                </g>
              </Layer>
              <Layer depth={1}>
                <Glow x={560} y={560} r={720} color="gold" opacity={0.85} />
                <g transform="translate(540 700) scale(1.2)">
                  <LeonidasPortrait gaze={gaze} blink={blink} />
                </g>
              </Layer>
            </Stage>
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      <Narration line="t1_s3" from={Math.round(N * fps)} />
      <Sfx
        name="mus_leonidas"
        volume={musicVolume(t, T1.leonidas, 0.34, 1.0)}
      />
      <Sfx name="sfx_paper" from={Math.round(reveal * fps)} volume={0.45} />
      <Sfx
        name="sfx_steps_firm"
        from={Math.round(walkStart * fps)}
        volume={0.75}
      />
      <Sfx
        name="sfx_shields"
        from={Math.round((walkEnd + 0.2) * fps)}
        volume={interpolate(
          t,
          [walkEnd + 0.2, walkEnd + 1.6, walkEnd + 2.2],
          [0.45, 0.45, 0],
          CL,
        )}
      />
    </AbsoluteFill>
  );
};

/* ======================================================= 4. Days of defence */

const SKY_T = [0, 2.3, 2.8, 3.3, 3.8, 6.6, 7.4, 9.5];
const SKY_HI = [
  "#e9b673",
  "#e39a58",
  "#2c3157",
  "#262b4c",
  "#ebb878",
  "#e29655",
  "#c96a43",
  "#b9583a",
];
const SKY_LO = [
  "#f4d49a",
  "#f0bd78",
  "#495180",
  "#3d4470",
  "#f5d69c",
  "#efb470",
  "#e59a5e",
  "#dc8752",
];

/** One wave of attackers: they come from the right, meet the line and are pushed back. */
const wave = (t: number, start: number, end: number) => {
  const p = (t - start) / (end - start);
  if (p <= 0 || p >= 1) return null;
  // in: 0..0.35, held at the shields: 0.35..0.75, pushed back: 0.75..1
  const x = interpolate(p, [0, 0.35, 0.75, 1], [760, 0, 30, 820], {
    ...CL,
    easing: EASE,
  });
  return { x, fighting: p > 0.3 && p < 0.8 };
};

export const DefenseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.8;
  const clashStart = 0.9;
  const sky = interpolateColors(t, SKY_T, SKY_HI);
  const skyLo = interpolateColors(t, SKY_T, SKY_LO);
  const night = interpolate(t, [2.4, 2.8, 3.3, 3.7], [0, 1, 1, 0], CL);
  const sunX = interpolate(
    t,
    [0, 2.6, 3.6, 7.4, 9.5],
    [220, 820, 160, 760, 880],
    CL,
  );
  const sunY = interpolate(
    t,
    [0, 1.3, 2.6, 3.6, 5.5, 7.4, 9.5],
    [520, 360, 560, 560, 350, 520, 600],
    CL,
  );
  const waves = [wave(t, 0.5, 3.1), wave(t, 3.6, 6.6), wave(t, 6.5, 8.3)];
  const fighting = waves.some((w) => w?.fighting);
  const beat = ((t - clashStart - 0.05) / 0.4545) % 1;
  const pulse = fighting ? Math.exp(-Math.max(0, beat) * 6) : 0;
  const shake = fighting ? Math.sin(t * 41) * 5 * pulse : 0;
  const ease = { ...CL, easing: EASE };
  const keys = [0, 1.2, 2.4, 3.6, 4.8, 6.4, 7.6, T1.defense];
  const camera = {
    x:
      interpolate(t, keys, [600, 560, 640, 520, 600, 660, 540, 540], ease) +
      shake,
    y:
      interpolate(t, keys, [930, 950, 920, 940, 960, 930, 940, 940], ease) +
      shake * 0.6,
    zoom: interpolate(
      t,
      keys,
      [1.15, 1.3, 1.18, 1.32, 1.22, 1.35, 1.1, 1.06],
      ease,
    ),
  };
  const ink = "#1b120c";
  return (
    <AbsoluteFill style={{ backgroundColor: sky }}>
      <Stage camera={camera}>
        <Layer depth={0.1}>
          <rect x={-400} y={-400} width={1880} height={2800} fill={sky} />
          <Paper
            d={wavyBand(640, 18, 2, 171, 1500)}
            fill={skyLo}
            kind="torn"
            jitter={0}
            seed={171}
          />
          <g opacity={night}>
            <Stars count={22} seed={172} top={-100} bottom={700} />
            <Moon x={760} y={330} r={62} />
          </g>
          <g opacity={1 - night}>
            <Sun x={sunX} y={sunY} r={70} />
          </g>
        </Layer>
        <Layer depth={0.4}>
          <Silhouette
            color={interpolateColors(night, [0, 1], ["#9c6a48", "#2a2c46"])}
            kind="none"
          >
            <Piece d={ridge(960, 200, 4, 181)} fill="#000" kind="none" jitter={0} />
          </Silhouette>
        </Layer>
        <Layer depth={1}>
          <Paper
            d={wavyBand(1092, 8, 3, 191, 2400, -500, 1600)}
            fill={interpolateColors(night, [0, 1], ["#3b2618", "#1d1c2c"])}
            kind="torn"
            jitter={0}
            seed={191}
          />
          <Paper
            d={wavyBand(1240, 12, 2, 192, 2400, -500, 1600)}
            fill={interpolateColors(night, [0, 1], ["#4a3020", "#232236"])}
            kind="torn"
            jitter={0}
            seed={192}
          />
          <Paper
            d={wavyBand(1450, 14, 3, 193, 2400, -500, 1600)}
            fill={interpolateColors(night, [0, 1], ["#5a3a24", "#2a2940"])}
            kind="torn"
            jitter={0}
            seed={193}
          />
          <Silhouette color={ink}>
            <Piece d="M -500 -400 L 140 -400 L 120 200 L 170 520 L 90 820 L 130 1100 L -500 1100 Z" fill="#000" kind="none" jitter={0} />
            <Piece d={wavyBand(1090, 6, 3, 194, 1130, -500, 1600)} fill="#000" kind="none" jitter={0} />
            {/* second rank */}
            {[150, 260, 370].map((x, i) => (
              <g key={i} transform={`translate(${x} 1078) scale(0.56)`}>
                <HopliteSide
                  seed={20 + i}
                  thrust={fighting ? pulse * (i % 2 ? 0.4 : 0.7) : 0}
                  spearUp={!fighting && i === 1}
                />
              </g>
            ))}
            {/* front rank */}
            {[230, 340, 450].map((x, i) => (
              <g key={i} transform={`translate(${x} 1100) scale(0.64)`}>
                <HopliteSide
                  seed={30 + i}
                  thrust={
                    fighting
                      ? i % 2
                        ? Math.exp(-((beat + 0.5) % 1) * 6)
                        : pulse
                      : 0
                  }
                />
              </g>
            ))}
            {waves.map((w, wi) =>
              w
                ? [0, 1, 2, 3, 4].map((k) => {
                    const x = 640 + w.x + k * 120 + (k % 2) * 30 + wi * 12;
                    const rock = w.fighting ? Math.sin(t * 9 + k) * 6 : 0;
                    return (
                      <g
                        key={`${wi}-${k}`}
                        transform={`translate(${x + rock} ${1096 - (k % 2) * 16}) scale(${0.6 - (k % 2) * 0.05})`}
                      >
                        <Persian
                          seed={wi * 5 + k}
                          step={t * 1.6 + k * 0.3}
                          thrust={
                            w.fighting
                              ? Math.exp(-((beat + 0.25 + k * 0.2) % 1) * 5)
                              : 0
                          }
                        />
                      </g>
                    );
                  })
                : null,
            )}
          </Silhouette>
        </Layer>
        <Layer depth={1.25}>
          <Dust
            t={t}
            count={30}
            y0={950}
            y1={1180}
            speed={-160}
            color={ink}
            opacity={0.6}
            seed={195}
          />
        </Layer>
      </Stage>
      <Narration line="t1_s4" from={Math.round(N * fps)} />
      <Sfx name="mus_battle" volume={musicVolume(t, T1.defense, 0.36, 0.4)} />
      <Sfx
        name="sfx_clash"
        from={Math.round(clashStart * fps)}
        volume={interpolate(t, [clashStart, 7.6, 8.3], [0.6, 0.6, 0], CL)}
      />
      <Sfx name="sfx_cries" from={Math.round(1.4 * fps)} volume={0.32} />
      <Sfx name="sfx_cries" from={Math.round(4.4 * fps)} volume={0.3} />
      <Sfx name="sfx_sigh" from={Math.round(8.25 * fps)} volume={0.55} />
    </AbsoluteFill>
  );
};

/* ===================================================== 5. Betrayal in the mountains */

/** The mountain path the Persians were shown, from the foot of the mountain over the col and down. */
export const PATH: [number, number][] = [
  [260, 1060],
  [430, 990],
  [300, 905],
  [480, 830],
  [350, 735],
  [560, 655],
  [450, 575],
  [640, 505],
  [720, 470],
  [800, 540],
  [740, 640],
  [880, 720],
  [820, 810],
  [960, 900],
];
const along = (f: number): [number, number] => {
  const lens = PATH.slice(1).map((p, i) =>
    Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]),
  );
  const total = lens.reduce((a, b) => a + b, 0);
  let d = Math.max(0, Math.min(1, f)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) {
      const k = d / lens[i];
      return [
        PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * k,
        PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * k,
      ];
    }
    d -= lens[i];
  }
  return PATH[PATH.length - 1];
};

/** The mountain at night with the path, the torches of the column and the Greek fires below. */
export const MountainNight: React.FC<{
  readonly t: number;
  readonly progress: number;
  readonly trail?: number;
}> = ({ t, progress, trail = 0 }) => {
  const torches = 24;
  return (
    <>
      <Paper
        d={ridge(600, 330, 2, 201, 2400, -400, 1500)}
        fill={NIGHT.hill}
        kind="torn"
        jitter={0}
        seed={201}
      />
      <Paper
        d="M -400 2400 L -400 1000 L 120 900 L 320 640 L 520 520 L 720 440 L 860 560 L 1000 760 L 1500 860 L 1500 2400 Z"
        fill="#30344a"
        kind="torn"
        jitter={0}
        seed={203}
      />
      {/* the pass below on the right: a strip of sea and the Greek fires */}
      <Paper
        d="M 900 960 L 1500 930 L 1500 1100 L 1000 1060 Z"
        fill="#1d2c40"
        kind="torn"
        jitter={0}
        seed={205}
      />
      <Paper
        d="M 760 1010 L 1500 1000 L 1500 2400 L 600 2400 Z"
        fill="#262a3a"
        kind="torn"
        jitter={0}
        seed={206}
      />
      {[
        [935, 990],
        [990, 1002],
        [1045, 985],
      ].map(([x, y], i) => (
        <FireDot key={i} x={x} y={y} r={7} seed={210 + i} />
      ))}
      {trail > 0 ? (
        <path
          d={`M ${PATH.map((p) => p.join(" ")).join(" L ")}`}
          fill="none"
          stroke="#e9d6a8"
          strokeWidth={5}
          strokeDasharray="4 18"
          strokeLinecap="round"
          opacity={0.6 * trail}
        />
      ) : null}
      {Array.from({ length: torches }, (_, i) => {
        const f = progress - i * 0.035;
        if (f <= 0) return null;
        const [x, y] = along(f);
        return (
          <FireDot
            key={i}
            x={x + Math.sin(t * 2 + i) * 2}
            y={y - 6}
            r={5}
            seed={220 + i}
            glow={0.8}
          />
        );
      })}
    </>
  );
};

export const BetrayalScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.8;
  const shows = N + wordAt("t1_s5", "menunjukkan");
  const surround = N + wordAt("t1_s5", "Persia");
  const ex = interpolate(t, [0, shows - 0.2], [70, 300], CL);
  const walking = t < shows - 0.2;
  const point = interpolate(t, [shows - 0.1, shows + 0.5], [0, 1], {
    ...CL,
    easing: EASE,
  });
  const progress = interpolate(t, [0.6, T1.betrayal], [0, 1.15], CL);
  const ease = { ...CL, easing: EASE };
  const keys = [
    0,
    shows + 0.7,
    shows + 2.4,
    surround - 0.4,
    surround + 1.6,
    T1.betrayal,
  ];
  const camera = {
    x: interpolate(t, keys, [380, 400, 520, 540, 600, 600], ease),
    y: interpolate(t, keys, [930, 920, 690, 700, 820, 830], ease),
    zoom: interpolate(t, keys, [1.3, 1.28, 1.32, 1.24, 0.92, 0.9], ease),
  };
  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT.sky }}>
      <Stage camera={camera}>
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
          <MountainNight
            t={t}
            progress={progress}
            trail={interpolate(t, [surround, surround + 1.2], [0, 1], CL)}
          />
          <Silhouette color="#141420">
            <ArmyRow
              y={1095}
              scale={0.56}
              gap={58}
              x0={-300}
              x1={600}
              t={t}
              speed={34}
              color="#000"
              seed={241}
              kind="none"
            />
          </Silhouette>
        </Layer>
        <Layer depth={1.2}>
          <Paper
            d={wavyBand(1140, 10, 2, 251, 2600, -600, 1800)}
            fill="#1c1d2a"
            kind="torn"
            jitter={0}
            seed={251}
          />
          <Glow x={ex + 60} y={760} r={260} color="cold" opacity={0.25} />
          <g transform={`translate(${ex} 1152) scale(0.72)`}>
            <Ephialtes
              step={walking ? t * 0.9 : 0}
              point={point}
              look={interpolate(t, [surround, surround + 0.6], [0, 1], CL)}
            />
          </g>
        </Layer>
      </Stage>
      <Narration line="t1_s5" from={Math.round(N * fps)} />
      <Sfx name="mus_tense" volume={musicVolume(t, T1.betrayal, 0.36, 1.0)} />
      <Sfx name="sfx_whisper" from={Math.round(0.4 * fps)} volume={0.35} />
      <Sfx
        name="sfx_stones"
        from={Math.round(0.1 * fps)}
        volume={interpolate(t, [0, 4, 7], [0.55, 0.45, 0.2], CL)}
      />
    </AbsoluteFill>
  );
};

/* ===================================================== Teaser: what will he do? */

/** Leonidas at night, lit only by the campfire below him, with the enemy's torches far behind. */
export const NightPortrait: React.FC<{
  readonly zoom: number;
  readonly gaze: "front" | "right" | "left" | "down";
  readonly blink: boolean;
}> = ({ zoom, gaze, blink }) => (
  <>
    <Stage camera={{ x: 540, y: 960, zoom }}>
      <Layer depth={0.2}>
        <Bands
          back={NIGHT.sky}
          bands={[[600, NIGHT.skyHigh]]}
          bottom={2200}
          seed={261}
        />
        <Stars count={20} seed={262} top={-200} bottom={700} opacity={0.8} />
      </Layer>
      <Layer depth={0.35}>
        <Paper
          d={ridge(1000, 420, 2, 263, 2400, 500, 1600)}
          fill={NIGHT.hill}
          kind="torn"
          jitter={0}
          seed={263}
        />
        {Array.from({ length: 9 }, (_, i) => (
          <FireDot
            key={i}
            x={1000 - i * 22 + Math.sin(i) * 14}
            y={640 + i * 34}
            r={5}
            seed={270 + i}
            glow={0.7}
          />
        ))}
      </Layer>
      <Layer depth={1}>
        <Glow x={330} y={1120} r={760} color="warm" opacity={1} />
        <Glow x={420} y={820} r={420} color="warm" opacity={0.6} />
        <g transform="translate(500 760) scale(1.12)">
          <LeonidasPortrait gaze={gaze} blink={blink} wind={0.6} />
        </g>
      </Layer>
    </Stage>
    {/* night: everything dark except the firelight from below left */}
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse 48% 34% at 42% 46%, rgba(255,190,120,0) 0%, rgba(30,30,60,0.35) 55%, rgba(8,10,26,0.86) 100%)",
        mixBlendMode: "multiply",
      }}
    />
  </>
);

export const TeaseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.6;
  const retreat = N + wordAt("t1_tease", "mundur");
  const stand = N + wordAt("t1_tease", "tetap");
  const gaze = t < retreat - 0.2 ? "right" : t < stand ? "down" : "front";
  const blink = Math.abs(t - 2.2) < 0.07 || Math.abs(t - (stand - 0.25)) < 0.07;
  const handoff = (T1.betrayal - TR) * fps;
  return (
    <AbsoluteFill style={{ backgroundColor: NIGHT.sky }}>
      <NightPortrait
        zoom={interpolate(t, [0, T1.tease], [1.0, 1.22], {
          ...CL,
          easing: EASE,
        })}
        gaze={gaze}
        blink={blink}
      />
      <Narration line="t1_tease" from={Math.round(N * fps)} />
      <Sfx
        name="mus_tense"
        startAt={Math.round(handoff)}
        volume={interpolate(
          t,
          [0, TR, T1.tease - TR, T1.tease],
          [0, 0.36, 0.36, 0],
          CL,
        )}
      />
      <Sfx
        name="sfx_fire"
        volume={interpolate(
          t,
          [0, 0.6, T1.tease - TR, T1.tease],
          [0, 0.4, 0.4, 0],
          CL,
        )}
      />
    </AbsoluteFill>
  );
};

/* ========================================================= Closing of Part 1 */

export const CloseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const handoff = (T1.betrayal - TR + T1.tease - TR) * fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#2a1410" }}>
      <Stage
        camera={{
          x: 540,
          y: 960,
          zoom: interpolate(t, [0, T1.close], [1.06, 1], CL),
        }}
      >
        <Layer depth={1}>
          <Bands
            back="#2a1410"
            bands={[
              [500, "#3a1a12"],
              [1300, "#4a2115"],
            ]}
            bottom={2300}
            seed={281}
          />
          <Glow x={540} y={1500} r={700} color="warm" opacity={0.5} />
          <g transform="translate(540 1560) rotate(-8)">
            <Shield cx={0} cy={0} r={330} seed={290} />
          </g>
        </Layer>
      </Stage>
      <ToBeContinued delay={Math.round(0.2 * fps)} />
      <Narration
        line="t1_close"
        from={Math.round(0.5 * fps)}
        captions={false}
      />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_thump" from={Math.round(0.25 * fps)} volume={0.55} />
      <Sfx
        name="mus_tense"
        startAt={Math.round(handoff)}
        volume={interpolate(
          t,
          [0, TR, T1.close - 0.9, T1.close],
          [0, 0.36, 0.3, 0],
          CL,
        )}
      />
    </AbsoluteFill>
  );
};

/* ========================================================= Part 1 composition */

export const ThermopylaePart1: React.FC = () => {
  const { fps } = useVideoConfig();
  const scenes: [string, number, React.FC][] = [
    ["1. Lautan pasukan", T1.army, ArmyScene],
    ["2. Celah sempit", T1.pass, PassScene],
    ["3. Raja Leonidas", T1.leonidas, LeonidasScene],
    ["4. Hari-hari pertahanan", T1.defense, DefenseScene],
    ["5. Pengkhianatan", T1.betrayal, BetrayalScene],
    ["Apa yang akan dilakukan Leonidas?", T1.tease, TeaseScene],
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
          <TransitionSeries.Sequence
            key={name}
            name={name}
            durationInFrames={Math.round(len * fps)}
          >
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
  T1_SCENES.reduce((sum, sec) => sum + Math.round(sec * 30), 0) -
  (T1_SCENES.length - 1) * TRANSITION;
