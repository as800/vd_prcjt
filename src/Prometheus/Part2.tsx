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
import { EndTitle, Narration, Sfx, TitleBanner } from "./Captions";
import { Bolt, Eagle, Human, Prometheus, Zeus } from "./characters";
import { Brazier, Campfire, Embers, Flame, Reed } from "./fire";
import { Tufts, TRANSITION } from "./Part1";
import {
  EARTH,
  Glow,
  Layer,
  OLYMPUS,
  Paper,
  PaperOverlay,
  Stage,
  Tint,
  ellipse,
  wavyBand,
} from "./paper";
import {
  Bands,
  Chain,
  Cliff,
  Cloud,
  House,
  Ledge,
  Moon,
  Palace,
  Stars,
  Sun,
  Throne,
} from "./scenery";
import { paperTear } from "./transition";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.45, 0, 0.25, 1);
const OUT = Easing.bezier(0.16, 1, 0.3, 1);

/** Scene lengths in seconds. */
export const P2 = {
  recap: 9.0,
  anger: 10.4,
  punishment: 18.5,
  fireLives: 16.3,
  ending: 12.0,
};

/** Moonlight: a cool multiply wash over the stage. */
const NightWash: React.FC<{ readonly opacity: number }> = ({ opacity }) => (
  <AbsoluteFill
    style={{
      backgroundColor: "#3d5c94",
      mixBlendMode: "multiply",
      opacity,
    }}
  />
);

/** A family around a campfire, lit and happy. Origin: the fire's base. */
const Family: React.FC<{ readonly seed?: number }> = ({ seed = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <g>
      <Glow x={0} y={-60} r={520} opacity={0.6} />
      <g transform="translate(-230 10)">
        <Human kind="man" pose="reach" lit={1} happy seed={seed + 1} />
      </g>
      <g transform="translate(230 14) scale(-0.95 0.95)">
        <Human kind="woman" pose="reach" lit={1} happy seed={seed + 2} />
      </g>
      <g transform={`translate(-120 ${40 - Math.abs(Math.sin(t * 5)) * 14})`}>
        <Human kind="child" pose="cheer" lit={1} happy seed={seed + 3} />
      </g>
      <Campfire size={150} seed={seed + 80} />
    </g>
  );
};

/* ============================================================ Recap */

export const RecapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const camY = interpolate(t, [3.9, 5.8], [960, 2760], { ...CL, easing: EASE });
  const sparkY = interpolate(t, [3.7, 5.9], [870, 2840], { ...CL, easing: EASE });
  return (
    <AbsoluteFill style={{ backgroundColor: OLYMPUS.deep }}>
      <Stage camera={{ x: 540, y: camY, zoom: interpolate(t, [0, 3.8], [1, 1.06], CL) }}>
        <Layer depth={1}>
          <Bands
            back={OLYMPUS.deep}
            top={-400}
            bottom={3800}
            bands={[
              [300, "#112958"],
              [760, "#1a3c70"],
              [1300, "#1a2b4b"],
              [1900, "#17172a"],
              [2400, "#1a1520"],
              [2780, "#33251f"],
              [2860, "#4a3022"],
            ]}
            seed={201}
          />
          <Stars count={60} seed={202} top={-300} bottom={2700} />
          <g transform="translate(240 860) scale(0.4)">
            <Palace />
          </g>
          <Paper d={wavyBand(1170, 16, 3, 203, 1500, -400, 1500)} fill="#bcd0e8" kind="torn" jitter={0} />
          <g transform="translate(200 1260)">
            <Cloud w={700} seed={204} />
          </g>
          <g transform="translate(860 1300)">
            <Cloud w={700} seed={205} color="#d4e2f2" shade="#9fb6d4" />
          </g>
          <g transform="translate(560 1180) scale(0.78)">
            <Prometheus pose="hold" eyes="down" />
            <g transform="translate(96 -360)">
              <Reed length={170} angle={10} lit={t < 3.9 ? 1 : 0} />
            </g>
          </g>
          <g transform="translate(560 2905) scale(1.25)">
            <Family seed={10} />
          </g>
          <Paper d={wavyBand(3170, 22, 3, 210, 4200, -400, 1500)} fill="#24180f" kind="torn" jitter={0} />
          <Tufts y={3190} seed={211} color="#1a110b" />
          {t > 3.7 && t < 6.0 ? (
            <g transform={`translate(${600 - (sparkY - 870) * 0.02} ${sparkY})`}>
              <Glow x={0} y={-30} r={220} opacity={0.9} />
              <Flame size={70} seed={206} />
              <Embers count={8} spread={80} height={160} seed={207} speed={0.4} />
            </g>
          ) : null}
        </Layer>
        <Layer depth={1.3}>
          <g transform="translate(150 1700)">
            <Cloud w={700} seed={208} color="#8ea3c2" shade="#647a9b" />
          </g>
          <g transform="translate(900 2100)">
            <Cloud w={640} seed={209} color="#6f7f9c" shade="#4f5d78" />
          </g>
        </Layer>
      </Stage>
      <TitleBanner part="PART 2" outAt={3.6 * fps} />
      <Narration line="p2_recap" from={1.0 * fps} />
      <Sfx name="sfx_thump" from={0.35 * fps} volume={0.5} />
      <Sfx name="sfx_hiss" volume={interpolate(t, [0, 3.6, 4.0], [0.4, 0.4, 0], CL)} />
      <Sfx name="sfx_whoosh_up" from={3.8 * fps} volume={0.45} />
      <Sfx
        name="sfx_fire"
        from={5.4 * fps}
        volume={interpolate(t, [5.4, 6.2, P2.recap - 0.6, P2.recap], [0, 0.4, 0.4, 0], CL)}
      />
      <Sfx
        name="mus_warm"
        volume={interpolate(t, [0, 1, P2.recap - 1, P2.recap], [0, 0.3, 0.3, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ===================================================== 5. Zeus's anger */

export const AngerScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const standing = t > 1.9;
  const rise = interpolate(t, [1.9, 2.2], [70, 0], { ...CL, easing: OUT });
  const angry = interpolate(t, [1.1, 1.7], [0, 1], CL);
  const dark = interpolate(t, [1.8, 3.2], [0, 1], CL);
  const strikes = [2.45, 5.25, 7.4];
  const flash = Math.max(
    ...strikes.map((s) => interpolate(t, [s, s + 0.06, s + 0.45], [0, 1, 0], CL)),
  );
  const camT = [0, 3.4, 6.6, 7.3, 7.6, P2.anger];
  const cam = {
    x: 540,
    y: interpolate(t, camT, [960, 960, 700, 700, 860, 900], { ...CL, easing: EASE }),
    zoom: interpolate(t, camT, [1, 1, 1.75, 1.75, 1.15, 1.08], { ...CL, easing: EASE }),
  };
  const sky = (c: string, d: string) => interpolateColors(dark, [0, 1], [c, d]);
  return (
    <AbsoluteFill style={{ backgroundColor: OLYMPUS.deep }}>
      <Stage camera={cam}>
        <Layer depth={0.6}>
          <Bands
            back={sky(OLYMPUS.deep, "#060b18")}
            bands={[
              [200, sky("#112958", "#0a1226")],
              [600, sky("#1a3c70", "#101a33")],
              [980, sky("#2a5690", "#172443")],
            ]}
            bottom={2000}
            seed={41}
          />
          <Stars count={30} seed={42} top={-300} bottom={900} opacity={1 - dark} />
          {/* storm clouds rolling in */}
          <g transform={`translate(${interpolate(dark, [0, 1], [-500, 120])} 260)`}>
            <Cloud w={760} seed={300} color="#2b3550" shade="#161d30" />
          </g>
          <g transform={`translate(${interpolate(dark, [0, 1], [1600, 940])} 200)`}>
            <Cloud w={820} seed={301} color="#2b3550" shade="#161d30" />
          </g>
          <g transform={`translate(${interpolate(dark, [0, 1], [-400, 300])} 120)`}>
            <Cloud w={600} seed={302} color="#222a42" shade="#121827" />
          </g>
        </Layer>
        <Layer depth={1}>
          <g transform="translate(540 1235)">
            <Palace />
          </g>
          <g transform="translate(540 1228) scale(1.05)">
            <Throne />
          </g>
          <g transform="translate(205 1262) scale(0.72)">
            <Brazier seed={40} flame={1 + 0.3 * dark} />
          </g>
          <g transform="translate(875 1262) scale(0.72)">
            <Brazier seed={50} flame={1 + 0.3 * dark} />
          </g>
          <g transform={`translate(540 ${1228 + rise}) scale(1.22)`}>
            <Zeus
              seated={!standing}
              angry={angry}
              arm={t > 7.2 && t < 9.4 ? "point" : "raise"}
              boltGlow={0.6 + 0.3 * Math.sin(t * 14) * dark + flash}
            />
          </g>
          <g transform="translate(150 1345)">
            <Cloud w={560} seed={60} />
          </g>
          <g transform="translate(930 1350)">
            <Cloud w={600} seed={62} />
          </g>
          <g transform="translate(540 1430)">
            <Cloud w={820} seed={64} />
          </g>
          <g transform="translate(260 1560)">
            <Cloud w={700} seed={66} color="#c9d9ec" shade="#8fa9c9" />
          </g>
          <g transform="translate(820 1640)">
            <Cloud w={760} seed={68} color="#c9d9ec" shade="#8fa9c9" />
          </g>
        </Layer>
      </Stage>
      <AbsoluteFill
        style={{ backgroundColor: "#2c3c6a", mixBlendMode: "multiply", opacity: dark * 0.6 }}
      />
      <Stage camera={cam}>
        <Layer depth={0.6}>
          {strikes.map((s, i) =>
            t > s && t < s + 0.35 ? (
              <g
                key={i}
                transform={`translate(${[230, 860, 420][i]} ${[620, 560, 700][i]}) rotate(${[12, -10, 6][i]}) scale(${[3.2, 2.8, 3.6][i]})`}
              >
                <Bolt glow={1} seed={310 + i} />
              </g>
            ) : null,
          )}
        </Layer>
      </Stage>
      <AbsoluteFill style={{ backgroundColor: "#eef4ff", opacity: flash * 0.4 }} />
      <Narration line="p2_s5" from={0.8 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_thunder" from={2.35 * fps} volume={0.9} />
      <Sfx name="sfx_thunder" from={5.15 * fps} volume={0.6} />
      <Sfx name="sfx_thunder" from={7.3 * fps} volume={0.95} />
      <Sfx
        name="mus_tense"
        from={0.6 * fps}
        volume={interpolate(t, [0.6, 1.5, P2.anger - 0.8, P2.anger], [0, 0.4, 0.4, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ================================================= 6. Punishment */

/** The cliff with Prometheus chained to it. Origin: the ledge under his feet. */
const ChainedOnCliff: React.FC<{
  readonly eyes?: "sharp" | "closed";
  readonly heal?: number;
  /** Shadow play: the rock and the figure each cut from one colour. */
  readonly rockTint?: string | null;
  readonly figureTint?: string | null;
}> = ({ eyes = "closed", heal = 0, rockTint = null, figureTint = null }) => (
  <g>
    <Tint color={rockTint}>
      <g transform="translate(0 500)">
        <Cliff />
      </g>
      <Ledge w={300} />
      <Paper d={ellipse(-300, -350, 22, 22)} fill="#3a414b" seed={330} />
      <Paper d={ellipse(300, -350, 22, 22)} fill="#3a414b" seed={331} />
    </Tint>
    <Chain a={[-300, -350]} b={[-128, -290]} />
    <Chain a={[300, -350]} b={[128, -290]} />
    <Tint color={figureTint}>
      <g transform="scale(0.62)">
        <Prometheus pose="chained" eyes={eyes} />
      </g>
    </Tint>
    {heal > 0 ? <Glow x={0} y={-180} r={130} color="gold" opacity={heal} /> : null}
  </g>
);

export const PunishmentScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shotB = t >= 3.0 && t < 7.4;
  const shotD = t >= 15.0;
  // Day and night: 0 = night, 1 = day.
  const cycle = (t - 11.4) / 1.8;
  const dayness = shotB
    ? 1
    : t < 3.0
      ? 0.8
      : t < 9.0
        ? interpolate(t, [7.4, 9.0], [0.6, 0], CL)
        : t < 11.4
          ? 0
          : t < 15.0
            ? (1 - Math.cos(2 * Math.PI * cycle)) / 2
            : 0;
  const skyTop = interpolateColors(dayness, [0, 1], ["#0b1428", "#7d8fa8"]);
  const skyMid = interpolateColors(dayness, [0, 1], ["#132241", "#9aa9bd"]);
  const skyLow = interpolateColors(dayness, [0, 1], ["#1c2e52", "#b7c1cd"]);
  const zoomFace = interpolate(t, [16.0, 18.4], [0, 1], { ...CL, easing: EASE });
  const cam = shotB
    ? { x: 540, y: 900, zoom: 1.45 }
    : shotD
      ? {
          x: 540,
          y: interpolate(zoomFace, [0, 1], [960, 800]),
          zoom: interpolate(zoomFace, [0, 1], [1.05, 2.7]),
        }
      : {
          x: 540,
          y: 960,
          zoom: t < 3 ? interpolate(t, [0, 3], [1, 1.1], CL) : 1.05,
        };
  // the eagle: dives in, then beats its wings in front of him
  const wing = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2.4);
  const eagleIn = interpolate(t, [3.1, 4.4], [0, 1], { ...CL, easing: OUT });
  const eyes = shotD && t > 17.3 ? "sharp" : "closed";
  const heal = t > 9.0 && t < 11.4 ? 0.35 + 0.35 * Math.sin((t - 9.0) * 4) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1428" }}>
      <Stage camera={cam}>
        {shotB ? (
          <>
            {/* shadow play against a pale morning sky */}
            <Layer depth={0.3}>
              <Bands
                back="#ecd3a0"
                bands={[
                  [400, "#f1dcae"],
                  [800, "#f5e5c0"],
                ]}
                bottom={2000}
                seed={340}
              />
              <Sun x={250} y={540} r={90} />
              <Bands bands={[[1150, "#c9ad84"], [1300, "#b0946c"]]} bottom={2200} seed={341} amp={40} />
            </Layer>
            <Layer depth={1}>
              <g transform="translate(540 1060)">
                <ChainedOnCliff rockTint="#8f6f50" figureTint="#1d1612" />
              </g>
              <Tint color="#1d1612">
                <g
                  transform={`translate(${interpolate(eagleIn, [0, 1], [1150, 570])} ${interpolate(eagleIn, [0, 1], [180, 850]) + Math.sin(t * 9) * 8}) scale(0.62)`}
                >
                  <Eagle wing={wing} />
                </g>
              </Tint>
            </Layer>
          </>
        ) : (
          <>
            <Layer depth={0.2}>
              <Bands
                back={skyTop}
                bands={[
                  [450, skyMid],
                  [850, skyLow],
                ]}
                bottom={2000}
                seed={350}
              />
              <Stars count={36} seed={351} top={-200} bottom={900} opacity={1 - dayness} />
              {t >= 7.4 ? (
                <g opacity={1 - dayness}>
                  <Moon x={820} y={interpolate(t, [7.4, 9.5], [760, 380], { ...CL, easing: OUT })} r={80} />
                </g>
              ) : null}
              {t >= 11.4 && t < 15.0 ? (
                <g opacity={dayness}>
                  <Sun x={1100 - (cycle % 1) * 1200} y={600 - Math.sin(Math.PI * (cycle % 1)) * 300} r={70} />
                </g>
              ) : null}
            </Layer>
            <Layer depth={0.45}>
              <Bands
                bands={[
                  [980, interpolateColors(dayness, [0, 1], ["#1b2640", "#6f7f96"])],
                  [1120, interpolateColors(dayness, [0, 1], ["#151d33", "#5c6a80"])],
                ]}
                bottom={2200}
                seed={352}
                amp={60}
              />
            </Layer>
            <Layer depth={1}>
              <g transform="translate(540 1060)">
                <ChainedOnCliff eyes={eyes} heal={heal} />
              </g>
              {/* the eagle comes back each day, crossing the sky */}
              {t >= 11.4 && t < 15.0 && dayness > 0.5 ? (
                <g transform={`translate(${-100 + (cycle % 1) * 1300} ${520 + Math.sin(cycle * 6) * 40}) scale(0.3)`}>
                  <Tint color="#1d1612">
                    <Eagle wing={wing} />
                  </Tint>
                </g>
              ) : null}
              {/* the eagle leaving at dusk */}
              {t >= 7.4 && t < 9.2 ? (
                <g
                  transform={`translate(${interpolate(t, [7.4, 9.2], [600, 1250], CL)} ${interpolate(t, [7.4, 9.2], [820, 180], CL)}) scale(${interpolate(t, [7.4, 9.2], [0.55, 0.25], CL)})`}
                >
                  <Tint color="#1d1612">
                    <Eagle wing={wing} />
                  </Tint>
                </g>
              ) : null}
              <g transform="translate(540 300)">
                <Embers count={26} spread={1300} height={1700} seed={360} fall speed={0.7} size={6} palette="snow" />
              </g>
            </Layer>
          </>
        )}
      </Stage>
      {!shotB ? <NightWash opacity={(1 - dayness) * 0.45} /> : null}
      <Narration line="p2_s6a" from={2.2 * fps} />
      <Narration line="p2_s6b" from={7.4 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_wind_mountain" loop volume={0.5} />
      <Sfx name="sfx_chains" from={0.6 * fps} volume={0.55} />
      <Sfx name="sfx_wings" from={3.1 * fps} volume={0.75} />
      <Sfx name="sfx_groan" from={5.0 * fps} volume={0.45} />
      <Sfx name="sfx_chains" from={5.6 * fps} volume={0.35} />
      <Sfx name="sfx_wings" from={11.9 * fps} volume={0.35} />
      <Sfx name="sfx_shimmer" from={9.1 * fps} volume={0.3} />
      <Sfx name="sfx_groan" from={15.4 * fps} volume={0.4} />
      <Sfx name="sfx_chains" from={17.2 * fps} volume={0.3} />
      <Sfx
        name="mus_lament"
        volume={interpolate(t, [0, 1.5, P2.punishment - 1, P2.punishment], [0, 0.36, 0.36, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ========================================= 7. The fire stays alight */

const HOUSES: [number, number, number, number][] = [
  // x, y, scale, depth index (0 far, 1 mid)
  [80, 905, 0.22, 0],
  [250, 895, 0.2, 0],
  [470, 910, 0.22, 0],
  [690, 900, 0.2, 0],
  [930, 906, 0.22, 0],
  [1120, 900, 0.2, 0],
  [-60, 1000, 0.36, 1],
  [170, 1010, 0.38, 1],
  [760, 1005, 0.36, 1],
  [990, 1012, 0.38, 1],
];

export const FireLivesScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pull = interpolate(t, [0.4, 7.0], [0, 1], { ...CL, easing: EASE });
  const tilt = interpolate(t, [7.9, 14.8], [0, 1], { ...CL, easing: EASE });
  const cam = {
    x: interpolate(pull, [0, 1], [500, 540]),
    y: interpolate(pull, [0, 1], [1070, 960]) - tilt * 110,
    zoom: interpolate(pull, [0, 1], [2.0, 1.0]) + tilt * 0.06,
  };
  const lightOn = (x: number, row: number) =>
    interpolate(t, [1.5 + Math.abs(x - 540) / 260 + row * 0.6, 2.2 + Math.abs(x - 540) / 260 + row * 0.6], [0, 1], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: EARTH.night }}>
      <Stage camera={cam}>
        <Layer depth={0.15}>
          <Bands
            back="#120f1a"
            bands={[
              [380, "#18131f"],
              [640, "#1f1825"],
            ]}
            bottom={1600}
            seed={401}
          />
          <Stars count={40} seed={402} top={-250} bottom={700} />
          <Moon x={840} y={300} r={70} />
        </Layer>
        <Layer depth={0.3}>
          {/* the far mountain where Prometheus is chained */}
          <Paper
            d="M -300 900 L 300 620 L 420 560 L 470 500 L 520 560 L 700 650 L 1400 900 L 1400 1600 L -300 1600 Z"
            fill="#2a2433"
            kind="torn"
            jitter={0}
          />
          <g transform="translate(470 508) scale(0.06)">
            <Tint color="#141019">
              <Prometheus pose="chained" />
            </Tint>
          </g>
          <g transform="translate(470 520)">
            <Glow x={0} y={0} r={60} color="gold" opacity={0.4 + 0.2 * Math.sin(t * 2)} />
          </g>
        </Layer>
        <Layer depth={0.5}>
          <Bands bands={[[880, "#2c2127"]]} bottom={1800} seed={403} amp={30} />
          {HOUSES.filter((h) => h[3] === 0).map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <House scale={s} lit={lightOn(x, 0)} seed={410 + i * 4} wall="#3e2a20" roof="#22160f" />
            </g>
          ))}
        </Layer>
        <Layer depth={0.75}>
          <Bands bands={[[985, "#33251f"]]} bottom={1900} seed={404} amp={26} />
          {HOUSES.filter((h) => h[3] === 1).map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <House scale={s} lit={lightOn(x, 1)} seed={450 + i * 4} wall="#4d3224" roof="#2a1a12" />
            </g>
          ))}
          <g transform="translate(560 1012) scale(0.3)">
            <Campfire size={150} seed={470} embers={false} />
          </g>
        </Layer>
        <Layer depth={1}>
          <Bands bands={[[1100, "#3b2a20"]]} bottom={2200} seed={405} amp={16} />
          <g transform="translate(300 1118) scale(0.9)">
            <House lit={1} seed={480} />
          </g>
          <g transform="translate(560 1140) scale(0.62)">
            <Family seed={20} />
          </g>
        </Layer>
        <Layer depth={1.3}>
          <Bands bands={[[1390, "#22170f"]]} bottom={2600} seed={406} amp={24} />
          <Tufts y={1410} seed={407} color="#160f0a" />
        </Layer>
      </Stage>
      <Narration line="p2_s7a" from={0.8 * fps} />
      <Narration line="p2_s7b" from={7.9 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx
        name="sfx_fire"
        loop
        volume={interpolate(t, [0, 0.6, 4, 7], [0, 0.4, 0.4, 0.08], CL)}
      />
      <Sfx
        name="mus_finale"
        from={0.3 * fps}
        volume={interpolate(t, [0.3, 1.2, P2.fireLives - 1.0, P2.fireLives], [0, 0.4, 0.4, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ===================================================== 8. Ending */

export const EndingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1428" }}>
      <Stage
        camera={{
          x: 540,
          y: interpolate(t, [0, P2.ending], [980, 940], CL),
          zoom: interpolate(t, [0, P2.ending], [1, 1.1], { ...CL, easing: EASE }),
        }}
      >
        <Layer depth={0.2}>
          <Bands
            back="#0b1428"
            bands={[
              [450, "#132241"],
              [850, "#1c2e52"],
            ]}
            bottom={2000}
            seed={501}
          />
          <Stars count={44} seed={502} top={-200} bottom={950} />
          <Moon x={800} y={760} r={95} />
        </Layer>
        <Layer depth={0.45}>
          <Bands
            bands={[
              [1000, "#1b2640"],
              [1130, "#151d33"],
            ]}
            bottom={2200}
            seed={503}
            amp={60}
          />
        </Layer>
        <Layer depth={1}>
          <g transform="translate(470 980) scale(0.72)">
            <ChainedOnCliff eyes="closed" />
          </g>
          <Bands bands={[[1250, "#20283b"]]} bottom={2300} seed={504} amp={14} />
          {/* the small fire that is still burning */}
          <g transform="translate(720 1262) scale(0.5)">
            <Campfire size={150} seed={505} />
          </g>
          <Glow x={720} y={1230} r={300} opacity={0.55} />
        </Layer>
        <Layer depth={1.3}>
          <Bands bands={[[1420, "#121828"]]} bottom={2600} seed={506} amp={20} />
          <Tufts y={1438} seed={507} color="#0c101b" />
        </Layer>
      </Stage>
      <NightWash opacity={0.3} />
      <EndTitle delay={6.4 * fps} />
      <AbsoluteFill
        style={{
          backgroundColor: "#000000",
          opacity: interpolate(t, [P2.ending - 0.9, P2.ending], [0, 1], CL),
        }}
      />
      <Narration line="p2_s8" from={1.4 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx
        name="sfx_wind_mountain"
        volume={interpolate(t, [0, 1, P2.ending - 1.5, P2.ending], [0, 0.3, 0.3, 0], CL)}
      />
      <Sfx name="sfx_hiss" volume={0.25} />
      <Sfx name="sfx_chime" from={6.4 * fps} volume={0.45} />
      <Sfx
        name="mus_end"
        from={6.7 * fps}
        volume={interpolate(t, [6.7, 7.2, P2.ending - 0.6, P2.ending], [0, 0.5, 0.5, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* =============================================== Part 2 composition */

export const PrometheusPart2: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: OLYMPUS.deep }}>
      <TransitionSeries name="Adegan Part 2">
        <TransitionSeries.Sequence name="Rekap" durationInFrames={Math.round(P2.recap * fps)}>
          <RecapScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(5)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="5. Kemarahan Zeus" durationInFrames={Math.round(P2.anger * fps)}>
          <AngerScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(11)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="6. Hukuman" durationInFrames={Math.round(P2.punishment * fps)}>
          <PunishmentScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(17)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="7. Api tetap menyala" durationInFrames={Math.round(P2.fireLives * fps)}>
          <FireLivesScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(23)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="8. Penutup" durationInFrames={Math.round(P2.ending * fps)}>
          <EndingScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <PaperOverlay />
    </AbsoluteFill>
  );
};

const P2_SCENES = [P2.recap, P2.anger, P2.punishment, P2.fireLives, P2.ending];
export const PART2_FRAMES =
  P2_SCENES.reduce((sum, sec) => sum + Math.round(sec * 30), 0) - (P2_SCENES.length - 1) * TRANSITION;
