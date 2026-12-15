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
import { Narration, Sfx, TitleBanner, ToBeContinued } from "./Captions";
import { Bolt, Human, Prometheus, Zeus } from "./characters";
import { Brazier, Campfire, Embers, Flame, Reed, Stick } from "./fire";
import {
  EARTH,
  Glow,
  Layer,
  OLYMPUS,
  Paper,
  PaperOverlay,
  Stage,
  Tint,
  blob,
  ellipse,
  wavyBand,
} from "./paper";
import {
  BareTree,
  Bands,
  Cloud,
  Leaves,
  MarbleFloor,
  Mound,
  Palace,
  Pillar,
  Stars,
  Throne,
} from "./scenery";
import { paperTear } from "./transition";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const EASE = Easing.bezier(0.45, 0, 0.25, 1);
const OUT = Easing.bezier(0.16, 1, 0.3, 1);

/** Scene lengths in seconds. Transitions overlap neighbours by TRANSITION frames. */
export const P1 = {
  valley: 12.0,
  olympus: 10.0,
  theft: 14.0,
  fire: 12.0,
  tease: 8.7,
  close: 4.8,
};
export const TRANSITION = 18;

/* -------------------------------------------------------------- helpers */

/** A puff of breath in the cold air, now and then. */
export const Breath: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly seed: number;
}> = ({ x, y, seed }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const period = 1.7 + (seed % 3) * 0.2;
  const p = ((frame / fps + seed * 0.53) % period) / period;
  if (p > 0.5) return null;
  const k = p / 0.5;
  return (
    <g opacity={0.4 * (1 - k)}>
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={x + k * 34 + i * 10}
          cy={y - k * 22 - i * 4}
          r={(5 + i * 3) * (0.5 + k)}
          fill="#d9d2cc"
        />
      ))}
    </g>
  );
};

/** Grass tufts cut from dark paper. */
export const Tufts: React.FC<{ readonly y: number; readonly seed: number; readonly color: string }> = ({
  y,
  seed,
  color,
}) => (
  <g>
    {[60, 210, 380, 640, 820, 990].map((x, i) => (
      <Paper
        key={i}
        d={`M ${x - 30} ${y} L ${x - 18} ${y - 40 - (i % 2) * 14} L ${x - 6} ${y - 6} L ${x + 4} ${y - 56} L ${x + 12} ${y - 4} L ${x + 24} ${y - 36} L ${x + 32} ${y} Z`}
        fill={color}
        seed={seed + i}
        jitter={0.5}
      />
    ))}
  </g>
);

/* ============================================== 1. A world without fire */

export const ValleyScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const creak =
    t > 5.2 && t < 6.6 ? Math.sin((t - 5.2) * 7) * 1.6 * (6.6 - t) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#141019" }}>
      <Stage
        camera={{
          x: 540,
          y: interpolate(t, [0, P1.valley], [960, 1000], CL),
          zoom: interpolate(t, [0, P1.valley], [1, 1.12], { ...CL, easing: EASE }),
        }}
      >
        <Layer depth={0.1}>
          <Bands
            back="#141019"
            bands={[
              [420, "#19141f"],
              [660, "#201926"],
              [830, "#29202a"],
            ]}
            bottom={1300}
            seed={3}
          />
          <Stars count={34} seed={4} top={-160} bottom={760} />
        </Layer>
        <Layer depth={0.35}>
          <Glow x={540} y={880} r={620} color="cold" opacity={0.22} />
          <Bands
            bands={[
              [860, "#2c2127"],
              [935, "#33251f"],
            ]}
            bottom={1500}
            seed={9}
            amp={34}
          />
        </Layer>
        <Layer depth={0.7}>
          <g transform="translate(900 1010) scale(0.95)">
            <BareTree sway={creak + Math.sin(t * 1.3) * 0.6} />
          </g>
        </Layer>
        <Layer depth={1}>
          <Bands bands={[[1010, "#3b2a20"]]} bottom={2300} seed={15} amp={14} />
          <g transform="translate(540 1075)">
            <Mound w={460} color="#4a3426" />
          </g>
          <g transform="translate(468 958)">
            <Human kind="woman" pose="crouch" shiver={1.6} seed={2} />
          </g>
          <g transform="translate(598 962)">
            <Human kind="child" pose="crouch" shiver={2.2} seed={3} />
          </g>
          <g transform="translate(290 1090)">
            <Human kind="man" pose="huddle" shiver={1.8} seed={1} />
          </g>
          <g transform="translate(735 1098)">
            <Human kind="man" pose="crouch" shiver={1.5} seed={4} />
          </g>
          <g transform="translate(852 1100)">
            <Human kind="child" pose="huddle" shiver={2.4} seed={5} />
          </g>
          <Breath x={298} y={852} seed={1} />
          <Breath x={478} y={760} seed={2} />
          <Breath x={603} y={850} seed={3} />
          <Breath x={745} y={898} seed={4} />
        </Layer>
        <Layer depth={1.15}>
          <Leaves count={6} seed={5} top={820} bottom={1180} />
        </Layer>
        <Layer depth={1.35}>
          <Bands bands={[[1340, "#24180f"]]} bottom={2500} seed={21} amp={26} />
          <Tufts y={1360} seed={30} color="#1a110b" />
        </Layer>
      </Stage>
      <TitleBanner part="PART 1" outAt={3.6 * fps} />
      <Narration line="p1_s1" from={1 * fps} />
      <Sfx name="mus_cold" volume={interpolate(t, [0, 1.5, P1.valley - 0.8, P1.valley], [0, 0.42, 0.42, 0], CL)} />
      <Sfx name="sfx_wind_soft" loop volume={0.55} />
      <Sfx name="sfx_thump" from={0.35 * fps} volume={0.5} />
      <Sfx name="sfx_breath" from={2 * fps} volume={0.55} />
      <Sfx name="sfx_creak" from={5.1 * fps} volume={0.6} />
    </AbsoluteFill>
  );
};

/* ====================================================== 2. Olympus */

export const OlympusScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const rise = interpolate(t, [0.2, 2.8], [3300, 960], { ...CL, easing: EASE });
  const camY = t < 2.8 ? rise : interpolate(t, [2.8, P1.olympus], [960, 920], CL);
  const zoom = interpolate(t, [2.8, P1.olympus], [1, 1.12], { ...CL, easing: EASE });
  const flash = Math.max(
    interpolate(t, [2.65, 2.72, 3.1], [0, 1, 0], CL),
    interpolate(t, [6.9, 6.96, 7.3], [0, 0.6, 0], CL),
  );
  const flare = interpolate(t, [5.3, 5.8, 7.0], [1, 1.3, 1.05], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: OLYMPUS.deep }}>
      <Stage camera={{ x: 540, y: camY, zoom }}>
        <Layer depth={1}>
          <Bands
            back={OLYMPUS.deep}
            top={-400}
            bottom={4700}
            bands={[
              [200, "#112958"],
              [600, "#1a3c70"],
              [980, "#2a5690"],
              [1500, "#1a2b4b"],
              [2300, "#17172a"],
              [3100, "#1a1520"],
              [3650, "#211a26"],
            ]}
            seed={41}
          />
          <Stars count={70} seed={42} top={-300} bottom={3900} color="#f3e3a8" />
          <Bands
            bands={[
              [4030, "#2c2127"],
              [4120, "#33251f"],
              [4210, "#3b2a20"],
            ]}
            bottom={4700}
            seed={44}
            amp={30}
          />
          <g transform="translate(540 4232) scale(0.4)">
            <Mound w={460} color="#4a3426" />
            <g transform="translate(-60 -110)">
              <Human pose="crouch" kind="woman" seed={2} />
            </g>
            <g transform="translate(70 -106)">
              <Human pose="crouch" kind="child" seed={3} />
            </g>
          </g>
          {/* palace on the clouds */}
          <Glow x={540} y={760} r={700} color="cold" opacity={0.45} />
          <g transform="translate(540 1235)">
            <Palace />
          </g>
          <g transform="translate(540 1228) scale(1.05)">
            <Throne />
          </g>
          <g transform="translate(540 1228) scale(1.22)">
            <Zeus
              seated
              arm="raise"
              boltGlow={0.45 + 0.25 * Math.sin(t * 9) + flash}
            />
          </g>
          <g transform="translate(205 1262) scale(0.72)">
            <Brazier flame={flare} seed={40} />
          </g>
          <g transform="translate(875 1262) scale(0.72)">
            <Brazier flame={flare} seed={50} />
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
        <Layer depth={1.25}>
          <g transform="translate(200 2050)">
            <Cloud w={640} seed={70} color="#a9bdd8" shade="#7891b4" />
          </g>
          <g transform="translate(860 2450)">
            <Cloud w={720} seed={72} color="#8ea3c2" shade="#647a9b" />
          </g>
          <g transform="translate(300 2900)">
            <Cloud w={600} seed={74} color="#6f7f9c" shade="#4f5d78" />
          </g>
        </Layer>
      </Stage>
      <AbsoluteFill style={{ backgroundColor: "#e6f0ff", opacity: flash * 0.35 }} />
      <Narration line="p1_s2" from={3 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_whoosh_up" from={0.25 * fps} volume={0.55} />
      <Sfx name="sfx_thunder_low" from={2.6 * fps} volume={0.75} />
      <Sfx
        name="mus_olympus"
        from={2.3 * fps}
        volume={interpolate(t, [2.3, 3.0, P1.olympus - 0.8, P1.olympus], [0, 0.34, 0.34, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ===================================================== 3. The theft */

/** Shot A: Prometheus on the edge of the clouds sees the humans below. */
const SeeShot: React.FC<{ readonly t: number }> = ({ t }) => {
  const decided = t > 3.85;
  return (
    <Stage
      camera={{
        x: interpolate(t, [0, 4.6], [540, 560], CL),
        y: interpolate(t, [0, 4.6], [960, 930], CL),
        zoom: interpolate(t, [0, 4.6], [1, 1.1], { ...CL, easing: EASE }),
      }}
    >
      <Layer depth={0.2}>
        <Bands
          back={OLYMPUS.deep}
          bands={[
            [180, "#112958"],
            [520, "#1a3c70"],
            [820, "#2a5690"],
          ]}
          bottom={1100}
          seed={81}
        />
        <Stars count={20} seed={82} top={-100} bottom={700} />
      </Layer>
      <Layer depth={0.45}>
        <g transform="translate(250 760) scale(0.42)">
          <Palace />
        </g>
        <g transform="translate(250 790)">
          <Cloud w={520} seed={83} />
        </g>
      </Layer>
      <Layer depth={1}>
        {/* a floor of cloud, with a gap through which the valley shows far below */}
        <Paper
          d={wavyBand(930, 18, 3, 86, 2400, -400, 1500)}
          fill="#bcd0e8"
          kind="torn"
          jitter={0}
        />
        <defs>
          <clipPath id="valleyGap">
            <path d={ellipse(330, 1060, 280, 125)} />
          </clipPath>
        </defs>
        <path d={ellipse(330, 1066, 288, 131)} fill="#7f97b9" />
        <g clipPath="url(#valleyGap)">
          <rect x={0} y={900} width={700} height={320} fill="#16121b" />
          <Stars count={6} seed={85} top={950} bottom={1000} />
          <Paper d={wavyBand(1050, 10, 2, 87, 1300, 0, 700)} fill="#2c2127" jitter={0} kind="none" />
          <Paper d={wavyBand(1100, 8, 3, 88, 1300, 0, 700)} fill="#3b2a20" jitter={0} kind="none" />
          <g transform="translate(330 1122) scale(0.4)">
            <Mound w={460} color="#4a3426" />
            <g transform="translate(-70 -110)">
              <Human pose="crouch" kind="woman" seed={2} shiver={3} />
            </g>
            <g transform="translate(60 -106)">
              <Human pose="crouch" kind="child" seed={3} shiver={4} />
            </g>
            <g transform="translate(-230 40)">
              <Human pose="huddle" seed={1} shiver={3} />
            </g>
            <g transform="translate(235 44)">
              <Human pose="crouch" seed={4} shiver={3} />
            </g>
          </g>
        </g>
        <g transform="translate(110 1010)">
          <Cloud w={320} seed={86} />
        </g>
        <g transform="translate(600 1030)">
          <Cloud w={260} seed={93} />
        </g>
        <g transform="translate(340 1215)">
          <Cloud w={600} seed={94} color="#d4e2f2" shade="#9fb6d4" />
        </g>
        <g transform="translate(770 1000) scale(-1 1)">
          <Prometheus
            pose={decided ? "stand" : "look"}
            eyes={decided ? "sharp" : "down"}
          />
        </g>
      </Layer>
      <Layer depth={1.15}>
        <g transform="translate(160 1520)">
          <Cloud w={760} seed={89} />
        </g>
        <g transform="translate(860 1640)">
          <Cloud w={820} seed={90} color="#c9d9ec" shade="#8fa9c9" />
        </g>
        <g transform="translate(300 1800)">
          <Cloud w={900} seed={91} />
        </g>
        <g transform="translate(900 1960)">
          <Cloud w={800} seed={92} color="#c9d9ec" shade="#8fa9c9" />
        </g>
      </Layer>
    </Stage>
  );
};

/** Shot B: sneaking between golden pillars. */
const SneakShot: React.FC<{ readonly t: number }> = ({ t }) => {
  const k = interpolate(t, [4.6, 8.0], [0, 1], CL);
  const px = 220 + k * 900;
  const bounce = -Math.abs(Math.sin(t * Math.PI * 2.2)) * 10;
  return (
    <Stage camera={{ x: 540 + k * 560, y: 980, zoom: 1.1 }}>
      <Layer depth={0.3}>
        <Bands
          back="#0f2448"
          bands={[
            [300, "#12295a"],
            [1240, "#25406d"],
          ]}
          bottom={2200}
          left={-300}
          right={2200}
          seed={91}
        />
      </Layer>
      <Layer depth={0.6}>
        {[-220, 80, 380, 680, 980, 1280, 1580, 1880].map((x, i) => (
          <g key={i} transform={`translate(${x} 1180) scale(0.85)`}>
            <Pillar h={1000} w={110} seed={100 + i * 6} />
          </g>
        ))}
        <rect x={-600} y={0} width={3200} height={1300} fill="#0d1f3f" opacity={0.42} />
      </Layer>
      <Layer depth={1}>
        <MarbleFloor y={1236} vx={540 + k * 560} />
        <Glow x={1750} y={900} r={700} color="gold" opacity={interpolate(k, [0.5, 1], [0.2, 0.75], CL)} />
        <g transform={`translate(${px} ${1250 + bounce}) scale(-0.98 0.98)`}>
          <Prometheus pose="sneak" eyes="side" step={(t * 2.2) % 1} />
        </g>
      </Layer>
      <Layer depth={1.6}>
        {[1000, 1950].map((x, i) => (
          <g key={i} transform={`translate(${x} 1700) scale(1.45)`}>
            <Tint color="#6d4f17">
              <Pillar h={1300} w={120} seed={140 + i * 6} />
            </Tint>
          </g>
        ))}
      </Layer>
    </Stage>
  );
};

/** Shot C: the reed is lit at the eternal fire, close on his face. */
const LightShot: React.FC<{ readonly t: number }> = ({ t }) => {
  const lit = interpolate(t, [8.55, 8.85], [0, 1], CL);
  const hold = t > 9.05;
  const zoomIn = interpolate(t, [9.05, 9.9], [0, 1], { ...CL, easing: OUT });
  return (
    <Stage
      camera={{
        x: 560 + (440 - 560) * zoomIn,
        y: 980 + (770 - 980) * zoomIn,
        zoom: 1 + 1.05 * zoomIn,
      }}
    >
      <Layer depth={0.3}>
        <Bands back="#0f2448" bands={[[1240, "#25406d"]]} bottom={2200} seed={95} />
        {[60, 1020].map((x, i) => (
          <g key={i} transform={`translate(${x} 1180) scale(0.85)`}>
            <Pillar h={1000} w={110} seed={160 + i * 6} />
          </g>
        ))}
        <rect x={-600} y={0} width={2400} height={1300} fill="#0d1f3f" opacity={0.42} />
      </Layer>
      <Layer depth={1}>
        <MarbleFloor y={1236} left={-600} right={1800} />
        <g transform="translate(810 1236) scale(1.05)">
          <Brazier seed={44} />
        </g>
        <g transform="translate(380 1250) scale(1.1)">
          <Prometheus pose={hold ? "hold" : "reach"} eyes={hold ? "side" : "sharp"} />
        </g>
        {hold ? (
          <g transform="translate(486 846)">
            <Reed length={150} angle={12} lit={1} />
          </g>
        ) : (
          <g transform="translate(616 822)">
            <Reed length={205} angle={118} lit={lit} />
          </g>
        )}
        {hold ? (
          <>
            <Glow x={470} y={720} r={320} color="warm" opacity={0.7} />
            <g transform="translate(517 700)">
              <Embers count={10} spread={90} height={150} seed={7} fall speed={0.6} size={5} />
            </g>
          </>
        ) : null}
      </Layer>
    </Stage>
  );
};

/** Shot D: in slow motion, a spark of fire falls from the sky to the earth. */
const FallShot: React.FC<{ readonly t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const sparkY = (tt: number) =>
    interpolate(tt, [10.6, 14.0], [420, 2330], { ...CL, easing: Easing.bezier(0.3, 0.1, 0.6, 1) });
  const sx = (tt: number) => 540 + Math.sin(tt * 1.4) * 40;
  const camY = interpolate(t, [10.6, 14.0], [900, 2080], { ...CL, easing: Easing.bezier(0.35, 0, 0.5, 1) });
  return (
    <Stage camera={{ x: 540, y: camY, zoom: 1 }}>
      <Layer depth={1}>
        <Bands
          back="#112958"
          top={-300}
          bottom={3400}
          bands={[
            [500, "#1a3c70"],
            [1100, "#1a2b4b"],
            [1600, "#1a1726"],
            [2100, "#1d1720"],
            [2560, "#2c2127"],
            [2640, "#3b2a20"],
          ]}
          seed={111}
        />
        <Stars count={40} seed={112} top={-200} bottom={2500} />
        <g transform="translate(540 2655) scale(0.7)">
          <Mound w={460} color="#4a3426" />
          <g transform="translate(-70 -110)">
            <Human pose="crouch" kind="woman" seed={2} lit={interpolate(t, [13.2, 14], [0, 0.35], CL)} />
          </g>
          <g transform="translate(60 -106)">
            <Human pose="crouch" kind="child" seed={3} lit={interpolate(t, [13.2, 14], [0, 0.35], CL)} />
          </g>
        </g>
        <g transform="translate(200 300)">
          <Cloud w={640} seed={113} />
        </g>
        <g transform="translate(900 380)">
          <Cloud w={620} seed={114} />
        </g>
        {/* the falling spark, with a slow-motion trail */}
        {[6, 5, 4, 3, 2, 1].map((k) => {
          const tt = t - k * 0.07;
          return (
            <g
              key={k}
              transform={`translate(${sx(tt)} ${sparkY(tt)}) scale(${1 - k * 0.09})`}
              opacity={0.45 * (1 - k / 7)}
            >
              <Flame size={96} seed={120 + k} glow={0} />
            </g>
          );
        })}
        <g transform={`translate(${sx(t)} ${sparkY(t)})`}>
          <Glow x={0} y={-40} r={340} color="warm" opacity={0.95} />
          <Flame size={110} seed={121} />
          <Embers count={12} spread={120} height={260} seed={9} speed={0.25} />
          <Embers count={8} spread={90} height={200} seed={19} speed={0.25} fall />
        </g>
      </Layer>
      <Layer depth={1.35}>
        <g transform="translate(150 1150)">
          <Cloud w={700} seed={115} color="#8ea3c2" shade="#647a9b" />
        </g>
        <g transform="translate(900 1500)">
          <Cloud w={640} seed={116} color="#6f7f9c" shade="#4f5d78" />
        </g>
      </Layer>
      {/* slow-motion streaks of light around the spark */}
      <Layer depth={1}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M ${sx(t) + (i - 2.5) * 70} ${sparkY(t) - 260 - (i % 2) * 80} l 0 ${150 + (i % 3) * 40}`}
            stroke="#ffd27a"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.25 + 0.1 * Math.sin((t * fps) / 4 + i)}
          />
        ))}
      </Layer>
    </Stage>
  );
};

export const TheftScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: OLYMPUS.deep }}>
      {t < 4.6 ? (
        <SeeShot t={t} />
      ) : t < 8.0 ? (
        <SneakShot t={t} />
      ) : t < 10.6 ? (
        <LightShot t={t} />
      ) : (
        <FallShot t={t} />
      )}
      <Narration line="p1_s3a" from={0.4 * fps} />
      <Narration line="p1_s3b" from={8.3 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_wind_soft" volume={interpolate(t, [0, 4.4, 4.6], [0.3, 0.3, 0], CL)} />
      <Sfx
        name="mus_stealth"
        volume={interpolate(t, [0, 0.6, 10.2, 11.0], [0, 0.4, 0.4, 0], CL)}
      />
      <Sfx name="sfx_steps" from={4.7 * fps} volume={0.75} />
      <Sfx name="sfx_ignite" from={8.45 * fps} volume={0.8} />
      <Sfx
        name="sfx_hiss"
        from={8.8 * fps}
        volume={interpolate(t, [8.8, 10.4, 10.7], [0.5, 0.5, 0], CL)}
      />
      <Sfx name="sfx_slowmo" from={10.45 * fps} volume={0.85} />
    </AbsoluteFill>
  );
};

/* ================================================ 4. Fire for humans */

type Who = {
  readonly x: number;
  readonly y: number;
  readonly s: number;
  readonly flip?: boolean;
  readonly node: React.ReactNode;
};

export const FireScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const lit = interpolate(t, [1.6, 2.9], [0, 1], { ...CL, easing: EASE });
  const fire = interpolate(t, [1.55, 2.0, 2.4], [0, 1.15, 1], CL);
  const times = [0, 4.0, 4.6, 6.2, 6.8, 8.0, 8.6, 10.3, 11.1];
  const cam = {
    x: interpolate(t, times, [540, 540, 400, 400, 720, 720, 800, 800, 540], { ...CL, easing: EASE }),
    y: interpolate(t, times, [960, 960, 990, 990, 1010, 1010, 950, 950, 960], { ...CL, easing: EASE }),
    zoom: interpolate(t, times, [1, 1, 1.4, 1.4, 1.4, 1.4, 1.5, 1.5, 1.04], { ...CL, easing: EASE }),
  };
  const warm = (cold: string, hot: string) => interpolateColors(lit, [0, 1], [cold, hot]);
  const cook = t > 3.0;
  const reach = t > 1.0 && !cook;
  const bounce = (i: number) => -Math.abs(Math.sin(t * 6 + i)) * 18 * lit;
  // the small first flame: falls onto the stick, then goes into the fire
  const dropY = interpolate(t, [0.1, 0.7], [200, 799], { ...CL, easing: Easing.in(Easing.quad) });
  const people: Who[] = [
    {
      x: 290,
      y: 1165,
      s: 1,
      node: (
        <Human
          kind="man"
          pose={cook ? "hold" : reach ? "reach" : "hold"}
          lit={lit}
          happy={lit > 0.5}
          seed={1}
        />
      ),
    },
    {
      x: 120,
      y: 1180 + bounce(0),
      s: 1,
      node: <Human kind="child" pose={lit > 0.5 ? "cheer" : "huddle"} lit={lit} happy seed={3} />,
    },
    {
      x: 930,
      y: 1040,
      s: 0.72,
      flip: true,
      node: <Human kind="man" pose="work" lit={lit} happy={lit > 0.5} seed={4} tunic="#7a4a28" />,
    },
    {
      x: 800,
      y: 1170,
      s: 0.95,
      flip: true,
      node: <Human kind="woman" pose={lit > 0.3 ? "reach" : "huddle"} lit={lit} happy={lit > 0.5} seed={2} />,
    },
    {
      x: 905,
      y: 1215 + bounce(1.3),
      s: 1,
      node: <Human kind="child" pose={lit > 0.5 ? "cheer" : "huddle"} lit={lit} happy seed={5} tunic="#d08a3c" />,
    },
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: "#141019" }}>
      <Stage camera={cam}>
        <Layer depth={0.15}>
          <Bands back="#141019" bands={[[380, "#1d1720"]]} bottom={1000} seed={131} />
          <Stars count={20} seed={132} top={-150} bottom={420} />
        </Layer>
        <Layer depth={1}>
          {/* cave wall */}
          <Paper
            d={blob([
              [-260, 1200],
              [-220, 520],
              [60, 360],
              [420, 300],
              [760, 330],
              [1080, 280],
              [1340, 460],
              [1340, 1200],
            ])}
            fill={warm("#2a2026", "#7a4a2e")}
            kind="torn"
            jitter={0}
          />
          <Paper
            d="M 70 1110 Q 60 700 230 600 Q 380 660 400 1110 Z"
            fill={warm("#17121a", "#2e1a12")}
            jitter={0}
          />
          <Glow x={540} y={980} r={900} color="warm" opacity={0.55 * lit} />
          {/* shadows dancing on the wall */}
          <g opacity={0.5 * lit}>
            <Tint color="#2a140b">
              {people.map((p, i) => (
                <g
                  key={i}
                  transform={`translate(${540 + (p.x - 540) * 1.55 + Math.sin(t * 7 + i) * 8} ${1060 - (1180 - p.y) * 0.6}) scale(${(p.flip ? -1 : 1) * p.s * 1.55 * (1 + 0.04 * Math.sin(t * 11 + i))} ${p.s * 1.55})`}
                >
                  {p.node}
                </g>
              ))}
            </Tint>
          </g>
          <Paper
            d="M -400 1090 Q 540 1060 1480 1095 L 1480 2400 L -400 2400 Z"
            fill={warm("#2c2018", "#6b4129")}
            kind="torn"
            jitter={0}
          />
          <Glow x={540} y={1150} r={520} color="warm" opacity={0.5 * lit} />
          <g transform="translate(540 1150) scale(1.1)">
            <Campfire intensity={fire} size={175} />
          </g>
          {people.map((p, i) => (
            <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.flip ? -p.s : p.s} ${p.s})`}>
              {p.node}
            </g>
          ))}
          {/* the stick: carries the first flame, then roasts food */}
          {cook ? (
            <g transform="translate(408 959)">
              <Stick angle={100} length={175} food />
            </g>
          ) : reach ? (
            <g transform="translate(418 995)">
              <Stick angle={125} length={140} lit={t < 1.6 ? 1 : 0} />
            </g>
          ) : (
            <g transform="translate(408 959)">
              <Stick angle={18} length={170} lit={t > 0.65 ? 1 : 0} />
            </g>
          )}
          {t < 0.7 ? (
            <g transform={`translate(${460 + (1 - t) * 20} ${dropY})`}>
              <Glow x={0} y={-20} r={150} opacity={0.8} />
              <Flame size={36} seed={9} glow={0} />
            </g>
          ) : null}
        </Layer>
        <Layer depth={1.3}>
          <Paper
            d="M -400 1420 Q 300 1380 1480 1430 L 1480 2600 L -400 2600 Z"
            fill={warm("#1a120c", "#3a2416")}
            kind="torn"
            jitter={0}
          />
          <Tufts y={1436} seed={140} color={warm("#120c08", "#2a1a10")} />
        </Layer>
      </Stage>
      <Narration line="p1_s4" from={2.4 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_wind_soft" volume={interpolate(t, [0, 1.6, 2.6], [0.45, 0.45, 0.1], CL)} loop />
      <Sfx name="sfx_ignite" from={1.45 * fps} volume={0.9} />
      <Sfx name="sfx_shimmer" from={1.7 * fps} volume={0.55} />
      <Sfx
        name="sfx_fire"
        from={1.6 * fps}
        loop
        volume={interpolate(t, [1.6, 2.4, P1.fire - 0.8, P1.fire], [0, 0.5, 0.5, 0], CL)}
      />
      <Sfx
        name="mus_warm"
        from={2.0 * fps}
        volume={interpolate(t, [2.0, 3.0, P1.fire - 1.0, P1.fire], [0, 0.34, 0.34, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ================================================ Teaser: what will Zeus do? */

/** Where the teaser music has got to when the closing card takes over. */
const TEASER_MUSIC_HANDOFF = () => P1.tease - TRANSITION / 30;

export const TeaserScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // Wide: Zeus up in his clouds, Prometheus by the fire far below. On the second
  // question the camera rises to Zeus, the sky darkens and he lifts his bolt.
  const dark = interpolate(t, [4.2, 6.0], [0, 1], CL);
  const angry = interpolate(t, [0.4, 2.4, 4.8, 5.8], [0.15, 0.5, 0.5, 1], CL);
  const raise = t > 6.35;
  const strikes = [5.3, 7.55];
  const flash = Math.max(
    ...strikes.map((s, i) => interpolate(t, [s, s + 0.06, s + 0.45], [0, i ? 1 : 0.45, 0], CL)),
  );
  const camT = [0, 2.2, 3.9, 5.7, P1.tease];
  const cam = {
    x: 540,
    y: interpolate(t, camT, [960, 975, 1000, 712, 700], { ...CL, easing: EASE }),
    zoom: interpolate(t, camT, [1, 1.03, 1.07, 1.7, 1.8], { ...CL, easing: EASE }),
  };
  const sky = (c: string, d: string) => interpolateColors(dark, [0, 1], [c, d]);
  return (
    <AbsoluteFill style={{ backgroundColor: OLYMPUS.deep }}>
      <Stage camera={cam}>
        <Layer depth={0.5}>
          <Bands
            back={sky(OLYMPUS.deep, "#060b18")}
            bands={[
              [260, sky("#112958", "#0a1226")],
              [640, sky("#1a3c70", "#101a33")],
            ]}
            bottom={1300}
            seed={171}
          />
          <Stars count={28} seed={172} top={-300} bottom={760} opacity={1 - dark} />
          <g transform={`translate(${interpolate(dark, [0, 1], [-520, 140])} 230)`}>
            <Cloud w={720} seed={174} color="#2b3550" shade="#161d30" />
          </g>
          <g transform={`translate(${interpolate(dark, [0, 1], [1620, 930])} 170)`}>
            <Cloud w={780} seed={175} color="#2b3550" shade="#161d30" />
          </g>
        </Layer>
        <Layer depth={1}>
          {/* the earth far below, warm with the stolen fire */}
          <Paper d={wavyBand(900, 16, 3, 176, 2400, -400, 1480)} fill="#2a2026" kind="torn" jitter={0} />
          <Paper d={wavyBand(1040, 12, 2, 177, 2400, -400, 1480)} fill="#3a2a24" kind="torn" jitter={0} />
          <Glow x={620} y={1110} r={470} color="warm" opacity={0.6} />
          <Paper d={wavyBand(1135, 8, 2, 178, 2400, -400, 1480)} fill="#5a3826" kind="torn" jitter={0} />
          {/* Zeus on his cloud, watching */}
          <g transform="translate(540 960) scale(1.1)">
            <Zeus
              seated
              angry={angry}
              arm={raise ? "raise" : "rest"}
              boltGlow={0.5 + 0.35 * dark * (0.6 + 0.4 * Math.sin(t * 14)) + flash}
            />
          </g>
          <g transform="translate(280 888)">
            <Cloud w={720} seed={180} />
          </g>
          <g transform="translate(810 893)">
            <Cloud w={720} seed={181} />
          </g>
          <g transform="translate(540 958)">
            <Cloud w={900} seed={182} color="#c9d9ec" shade="#8fa9c9" />
          </g>
          {/* Prometheus with the people around the new fire, looking up */}
          <g transform="translate(625 1162) scale(0.5)">
            <Campfire size={150} seed={183} />
          </g>
          <g transform="translate(455 1172) scale(0.42)">
            <Prometheus pose="look" eyes="sharp" />
          </g>
          <g transform="translate(790 1170) scale(-0.36 0.36)">
            <Human kind="woman" pose="stand" lit={0.85} seed={2} />
          </g>
          <g transform="translate(860 1180) scale(-0.3 0.3)">
            <Human kind="child" pose="stand" lit={0.85} seed={5} tunic="#d08a3c" />
          </g>
        </Layer>
        <Layer depth={1.25}>
          <Paper
            d="M -400 1330 Q 300 1300 1480 1340 L 1480 2600 L -400 2600 Z"
            fill="#2a1c13"
            kind="torn"
            jitter={0}
          />
          <Glow x={620} y={1250} r={520} color="warm" opacity={0.28} />
          <Tufts y={1344} seed={185} color="#1a110b" />
        </Layer>
      </Stage>
      <AbsoluteFill
        style={{ backgroundColor: "#2c3c6a", mixBlendMode: "multiply", opacity: dark * 0.55 }}
      />
      <Stage camera={cam}>
        <Layer depth={0.5}>
          {strikes.map((s, i) =>
            t > s && t < s + 0.35 ? (
              <g
                key={i}
                transform={`translate(${[250, 860][i]} ${[380, 330][i]}) rotate(${[12, -10][i]}) scale(${[2.2, 3.4][i]})`}
              >
                <Bolt glow={1} seed={186 + i} />
              </g>
            ) : null,
          )}
        </Layer>
      </Stage>
      <AbsoluteFill style={{ backgroundColor: "#eef4ff", opacity: flash * 0.4 }} />
      <Narration line="p1_tease" from={0.6 * fps} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_fire" volume={interpolate(t, [0, 3.6, 5.4], [0.32, 0.32, 0], CL)} loop />
      <Sfx name="sfx_wind_soft" volume={interpolate(t, [0, 4.0, 6.0], [0.2, 0.25, 0.45], CL)} loop />
      <Sfx name="sfx_thunder_low" from={5.2 * fps} volume={0.55} />
      <Sfx name="sfx_thunder" from={7.45 * fps} volume={0.9} />
      <Sfx
        name="mus_tense"
        volume={interpolate(t, [0, 0.8, P1.tease - TRANSITION / fps, P1.tease], [0, 0.3, 0.34, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ================================================ Closing of Part 1 */

export const ToBeContinuedScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const flash = interpolate(t, [2.6, 2.67, 3.05], [0, 0.7, 0], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: OLYMPUS.deep }}>
      <Stage camera={{ x: 540, y: 960, zoom: interpolate(t, [0, P1.close], [1.05, 1], CL) }}>
        <Layer depth={1}>
          <Bands
            back={OLYMPUS.deep}
            bands={[
              [500, "#112958"],
              [1300, "#1a3c70"],
            ]}
            bottom={2300}
            seed={151}
          />
          <Stars count={24} seed={152} top={-100} bottom={1800} />
          <g transform="translate(540 1720) scale(0.55)" opacity={0.85}>
            <Tint color="#081630">
              <Palace />
            </Tint>
          </g>
          <g transform="translate(540 1780)">
            <Cloud w={900} seed={153} color="#24457a" shade="#16305a" />
          </g>
          {flash > 0.01 ? (
            <g transform="translate(870 760) rotate(14) scale(2.2)" opacity={flash}>
              <Bolt glow={1} />
            </g>
          ) : null}
        </Layer>
      </Stage>
      <AbsoluteFill style={{ backgroundColor: "#e6f0ff", opacity: flash * 0.3 }} />
      <ToBeContinued delay={0.2 * fps} />
      <Narration line="p1_close" from={0.5 * fps} captions={false} />
      <Sfx name="sfx_paper" volume={0.5} />
      <Sfx name="sfx_thump" from={0.25 * fps} volume={0.55} />
      <Sfx name="sfx_thunder_low" from={2.5 * fps} volume={0.5} />
      <Sfx
        name="mus_tense"
        startAt={Math.round(TEASER_MUSIC_HANDOFF() * fps)}
        volume={interpolate(t, [0, TRANSITION / fps, P1.close - 0.9, P1.close], [0, 0.34, 0.3, 0], CL)}
      />
    </AbsoluteFill>
  );
};

/* ================================================ Part 1 composition */

export const PrometheusPart1: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: EARTH.night }}>
      <TransitionSeries name="Adegan Part 1">
        <TransitionSeries.Sequence name="1. Dunia tanpa api" durationInFrames={Math.round(P1.valley * fps)}>
          <ValleyScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(3)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="2. Olympus" durationInFrames={Math.round(P1.olympus * fps)}>
          <OlympusScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(8)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="3. Pencurian" durationInFrames={Math.round(P1.theft * fps)}>
          <TheftScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(14)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="4. Api untuk manusia" durationInFrames={Math.round(P1.fire * fps)}>
          <FireScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(21)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="Apa yang akan dilakukan Zeus?" durationInFrames={Math.round(P1.tease * fps)}>
          <TeaserScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={paperTear(27)}
          timing={linearTiming({ durationInFrames: TRANSITION })}
        />
        <TransitionSeries.Sequence name="Kita lanjut Part 2" durationInFrames={Math.round(P1.close * fps)}>
          <ToBeContinuedScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      <PaperOverlay />
    </AbsoluteFill>
  );
};

const P1_SCENES = [P1.valley, P1.olympus, P1.theft, P1.fire, P1.tease, P1.close];
export const PART1_FRAMES =
  P1_SCENES.reduce((sum, sec) => sum + Math.round(sec * 30), 0) - (P1_SCENES.length - 1) * TRANSITION;
