import React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { limb } from "../Prometheus/characters";
import { Embers } from "../Prometheus/fire";
import { Glow, Layer, Paper, PaperOverlay, Stage, blob, ellipse, rand } from "../Prometheus/paper";
import { Bands } from "../Prometheus/scenery";
import { paperTear } from "../Prometheus/transition";
import { CL, EASE, TRANSITION, musicVolume } from "../Thermopylae/Part1";
import { EndTitle, Narration, Sfx, TitleBanner, wordAt } from "./Captions";
import { Crack, LooseSeeds, PetalBurst, Petals, Pomegranate, Snowfall, UnderHall } from "./land";
import { HADES, PERSEPHONE, SPRING, UNDER } from "./look";
import { Meadow } from "./meadow";
import { blinkAt, bump, toScreen } from "./Part1";
import { Goddess, Hades, mixArms, petalsPath, type Arms } from "./people";

/** Scene lengths in seconds. Transitions overlap neighbours by TRANSITION frames. */
export const T2 = {
  recap: 7.8,
  pomegranate: 12.6,
  agreement: 10.1,
  seasons: 16.8,
  ending: 10.8,
};
const TR = TRANSITION / 30;
const ease = { ...CL, easing: EASE };

/* ============================================================ Recap */

export const RecapScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.8;
  const zeus = N + wordAt("p2_recap", "Zeus");
  const home = N + wordAt("p2_recap", "pulang");
  const light = interpolate(t, [zeus - 0.2, zeus + 0.8], [0, 1], ease);
  const keys = [0, zeus, T2.recap];
  const cam = {
    x: interpolate(t, keys, [540, 580, 650], ease),
    y: interpolate(t, keys, [1000, 990, 960], ease),
    zoom: interpolate(t, keys, [1.0, 1.05, 1.22], ease),
  };
  return (
    <AbsoluteFill style={{ backgroundColor: UNDER.sky }}>
      <Stage camera={cam}>
        <Layer depth={1}>
          <UnderHall t={t} light={light} lightX={720} seed={311} />
          <g transform="translate(720 300)">
            <g opacity={light}>
              <Embers count={16} spread={260} height={880} fall palette="gold" seed={9} speed={0.5} size={9} />
            </g>
          </g>
          <g transform="translate(330 1180)">
            <Hades arms="rest" look={light > 0.4 ? 0.9 : 0.4} soft={light * 0.6} blink={blinkAt(t, [2.4])} />
          </g>
          <g transform="translate(720 1180) scale(1.15)">
            <Goddess
              who="persephone"
              arms="palms"
              sit={1}
              face={t > home - 0.3 ? "smile" : light > 0.3 ? "calm" : "sad"}
              lookUp={light > 0.2 ? 1 : -0.6}
              look={light > 0.2 ? 0 : -0.3}
              blink={blinkAt(t, [1.6])}
              seed={560}
            />
          </g>
        </Layer>
      </Stage>
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse 75% 60% at 55% 50%, rgba(0,0,0,0) 50%, rgba(10,6,24,0.5) 100%)",
        }}
      />
      <TitleBanner part="PART 2" outAt={3.4 * fps} title="PERSEPHONE" subtitle="DAN MUSIM" titleSize={96} />
      <Narration line="p2_recap" from={Math.round(N * fps)} />
      <Sfx name="mus_under" volume={interpolate(t, [0, 0.6, T2.recap - TR, T2.recap], [0.15, 0.32, 0.32, 0.26], CL)} />
      <Sfx name="sfx_wind_cold" loop volume={0.12} />
      <Sfx name="sfx_paper" volume={0.45} />
      <Sfx name="sfx_thump" from={Math.round(0.25 * fps)} volume={0.4} />
      <Sfx name="sfx_shimmer" from={Math.round((zeus - 0.3) * fps)} volume={0.5} />
    </AbsoluteFill>
  );
};

/* ============================================================ 6. The pomegranate */

/** Hades' pale hand holding up a pomegranate, seen close. */
const PomegranateCloseUp: React.FC<{
  readonly t: number;
  readonly open: number;
  readonly taken: number;
  readonly reach: number;
  readonly holding: boolean;
}> = ({ t, open, taken, reach, holding }) => {
  const hx = interpolate(reach, [0, 1], [1320, 700]);
  const hy = interpolate(reach, [0, 1], [1080, 770]) + Math.sin(t * 2) * 4;
  return (
    <Stage camera={{ x: 540, y: 960, zoom: interpolate(t, [0, 4], [1.0, 1.08], CL) }}>
      <Layer depth={0.3}>
        <Bands
          back="#120e22"
          bands={[
            [500, "#1a1530"],
            [1200, "#221b3e"],
          ]}
          bottom={2300}
          seed={331}
        />
        <Glow x={540} y={760} r={720} color="cold" opacity={0.7} />
      </Layer>
      <Layer depth={1}>
        {/* sleeve and hand of Hades, from below */}
        <Paper d={limb([560, 2000], [548, 1090], 210)} fill={HADES.robeLight} seed={341} />
        <Paper d={limb([556, 1240], [550, 1200], 230)} fill={HADES.lining} seed={342} />
        <Paper d="M 350 960 Q 540 1150 730 960 Q 740 1050 650 1100 Q 540 1150 430 1100 Q 340 1050 350 960 Z" fill={HADES.skin} seed={343} />
        <Glow x={540} y={760} r={520} color="warm" opacity={0.35 + 0.25 * open} />
        <g transform="translate(540 760)">
          <Pomegranate r={250} open={open} taken={taken} shine={open} />
        </g>
        {/* fingers curled up around the fruit, and the thumb */}
        {(
          [
            [370, 990, 318, 880],
            [410, 1040, 356, 960],
            [712, 990, 770, 900],
          ] as const
        ).map(([x0, y0, x1, y1], i) => (
          <Paper key={i} d={limb([x0, y0], [x1, y1], 50 - i * 4)} fill={i === 2 ? HADES.skinShade : HADES.skin} seed={344 + i} />
        ))}
        {/* her hand comes in from the right for a few seeds */}
        {reach > 0.01 ? (
          <g>
            <Paper d={limb([1400, 1300], [hx + 40, hy + 30], 80)} fill={PERSEPHONE.skin} seed={351} />
            <Paper d={ellipse(hx, hy, 50, 40)} fill={PERSEPHONE.skin} seed={352} />
            <Paper d={limb([hx - 20, hy - 18], [hx - 64, hy - 30], 24)} fill={PERSEPHONE.skinShade} seed={353} />
            <Paper d={limb([hx - 20, hy + 10], [hx - 62, hy + 6], 24)} fill={PERSEPHONE.skin} seed={354} />
            {holding ? (
              <g transform={`translate(${hx - 60} ${hy - 12})`}>
                <LooseSeeds n={3} size={13} seed={5} />
              </g>
            ) : null}
          </g>
        ) : null}
      </Layer>
    </Stage>
  );
};

/** A close portrait of Persephone in the underworld. */
const PersephoneClose: React.FC<{
  readonly arms: Arms;
  readonly face: "worry" | "calm" | "sad" | "shock";
  readonly look: number;
  readonly lookUp: number;
  readonly blink: boolean;
  readonly glint: number;
  readonly seeds: boolean;
  readonly t: number;
}> = ({ arms, face, look, lookUp, blink, glint, seeds, t }) => (
  <Stage camera={{ x: 540, y: 960, zoom: interpolate(t, [0, 3.4], [1.0, 1.05], CL) }}>
    <Layer depth={0.3}>
      <Bands
        back="#140f26"
        bands={[
          [520, "#1b1534"],
          [1150, "#251d44"],
        ]}
        bottom={2300}
        seed={361}
      />
      <Glow x={700} y={500} r={620} color="gold" opacity={0.35} />
      <Glow x={540} y={760} r={640} color="cold" opacity={0.6} />
    </Layer>
    <Layer depth={1}>
      <g transform="translate(540 2420) scale(4)">
        <Goddess who="persephone" arms={arms} face={face} look={look} lookUp={lookUp} blink={blink} glint={glint} seed={560} />
        {seeds ? (
          <g transform={`translate(${arms[3][0] * 0.9} ${arms[3][1] * 0.9 - 14})`}>
            <LooseSeeds n={3} size={5} seed={5} />
          </g>
        ) : null}
      </g>
      {glint > 0 ? <Glow x={540} y={760} r={420} color="warm" opacity={0.3 * glint} /> : null}
    </Layer>
  </Stage>
);

/** Thin red threads of light winding up from the floor (drawn on by k, 0..1). */
const Threads: React.FC<{ readonly k: number; readonly pulse: number; readonly to: [number, number][] }> = ({ k, pulse, to }) => {
  if (k <= 0) return null;
  const from: [number, number][] = [
    [470, 1215],
    [820, 1225],
    [600, 1260],
    [700, 1250],
  ];
  return (
    <g>
      <defs>
        <filter id="threadGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {from.map(([x, y], i) => {
        const [tx, ty] = to[i % to.length];
        const mx = (x + tx) / 2 + (i % 2 ? 90 : -90);
        return (
          <path
            key={i}
            d={`M ${x} ${y} C ${mx} ${y - 120} ${mx * 0.5 + tx * 0.5 + (i % 2 ? -70 : 70)} ${ty + 160} ${tx} ${ty}`}
            pathLength={1}
            filter="url(#threadGlow)"
            stroke="#ff5466"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
            strokeDasharray="1"
            strokeDashoffset={1 - Math.min(1, k * (1 + i * 0.15))}
            opacity={0.75 + 0.25 * pulse}
          />
        );
      })}
      {to.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={28} fill="url(#glowWarm)" opacity={k * (0.7 + 0.3 * pulse)} style={{ mixBlendMode: "screen" }} />
      ))}
    </g>
  );
};

export const PomegranateScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.8;
  const pers = N + wordAt("p2_s6a", "Persephone");
  const some = N + wordAt("p2_s6a", "beberapa");
  const shotB = pers + 0.2;
  const shotC = N + 4.6;
  const bite = shotC + 0.9;
  const N2 = bite + 1.3;
  const bound = N2 + wordAt("p2_s6b", "terikat");
  const shotD = N2 + 1.2;
  // shot A: Hades offers the fruit as she turns to the light
  const camA = {
    x: interpolate(t, [0, shotB], [560, 520], ease),
    y: interpolate(t, [0, shotB], [1010, 1040], ease),
    zoom: interpolate(t, [0, shotB], [1.05, 1.35], ease),
  };
  // shot B: the seeds
  const open = interpolate(t, [shotB + 0.2, shotB + 0.5], [0, 1], CL);
  const reach = bump(t, some - 0.35, 0.45, 0.35, 0.6);
  const taken = interpolate(t, [some + 0.15, some + 0.3], [0, 1], CL);
  // shot C: she hesitates, eats, and the red glint
  const toMouth = interpolate(t, [bite - 0.45, bite - 0.08], [0, 1], ease);
  const armsC = mixArms(
    [
      [-70, -312],
      [-76, -228],
      [70, -312],
      [60, -270],
    ],
    "eat",
    toMouth,
  );
  const glint = interpolate(t, [bite + 0.9, bite + 1.4], [0, 1], CL);
  // shot D: bound to the underworld
  const camD = {
    x: interpolate(t, [shotD, T2.pomegranate], [610, 560], ease),
    y: interpolate(t, [shotD, T2.pomegranate], [1050, 1030], ease),
    zoom: interpolate(t, [shotD, T2.pomegranate], [1.45, 1.2], ease),
  };
  const k = interpolate(t, [bound - 0.5, bound + 1.2], [0, 1], CL);
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  const fade = (at: number) => interpolate(t, [at, at + 0.2], [0, 1], CL);
  const S = 1.2 * 0.9;
  const wrists: [number, number][] = [
    [640 - 30 * S, 1180 - 330 * S],
    [640 + 30 * S, 1180 - 330 * S],
  ];
  return (
    <AbsoluteFill style={{ backgroundColor: UNDER.sky }}>
      {/* A */}
      {t < shotB + 0.2 ? (
        <AbsoluteFill>
          <Stage camera={camA}>
            <Layer depth={1}>
              <UnderHall t={t} light={0.9} lightX={860} seed={321} />
              <g transform="translate(400 1180)">
                <Hades arms="offer" look={0.9} soft={0.6} />
                <g transform="translate(186 -430)">
                  <Pomegranate r={40} shine={0.6} />
                </g>
              </g>
              <g transform="translate(720 1180) scale(1.1)">
                <Goddess
                  who="persephone"
                  face={t > pers - 0.2 ? "worry" : "calm"}
                  look={t > pers - 0.2 ? -1 : 0.8}
                  blink={blinkAt(t, [1.2])}
                  seed={560}
                />
              </g>
            </Layer>
          </Stage>
        </AbsoluteFill>
      ) : null}
      {/* B */}
      {t > shotB && t < shotC + 0.2 ? (
        <AbsoluteFill style={{ opacity: fade(shotB) }}>
          <PomegranateCloseUp t={t - shotB} open={open} taken={taken} reach={reach} holding={t > some + 0.2} />
        </AbsoluteFill>
      ) : null}
      {/* C */}
      {t > shotC && t < shotD + 0.2 ? (
        <AbsoluteFill style={{ opacity: fade(shotC) }}>
          <PersephoneClose
            t={t - shotC}
            arms={armsC}
            face={t > bite + 0.2 ? "calm" : "worry"}
            look={t < bite - 0.8 ? -0.7 : 0}
            lookUp={t < bite - 0.8 ? -0.5 : 0}
            blink={(t > bite && t < bite + 0.9) || blinkAt(t, [shotC + 0.3])}
            glint={glint}
            seeds={toMouth < 0.95}
          />
        </AbsoluteFill>
      ) : null}
      {/* D */}
      {t > shotD ? (
        <AbsoluteFill style={{ opacity: fade(shotD) }}>
          <Stage camera={camD}>
            <Layer depth={1}>
              <UnderHall t={t} light={interpolate(t, [shotD, T2.pomegranate], [0.8, 0.45], CL)} lightX={860} seed={321} />
              <g transform="translate(240 1180) scale(0.9)">
                <Hades arms="rest" look={0.9} soft={0.4} />
              </g>
              <g transform="translate(640 1180) scale(1.2)">
                <Goddess
                  who="persephone"
                  arms="palms"
                  face="worry"
                  lookUp={-0.8}
                  glint={glint * 0.8}
                  blink={blinkAt(t, [T2.pomegranate - 1.8])}
                  seed={560}
                />
              </g>
              <Threads k={k} pulse={pulse} to={wrists} />
            </Layer>
          </Stage>
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 50%, rgba(10,6,24,0.5) 100%)",
        }}
      />
      <Narration line="p2_s6a" from={Math.round(N * fps)} />
      <Narration line="p2_s6b" from={Math.round(N2 * fps)} />
      <Sfx
        name="mus_under"
        startAt={Math.round((T2.recap - TR) * fps)}
        volume={interpolate(t, [0, TR, bite - 0.3, bite, N2 + 1.2, N2 + 3, T2.pomegranate - TR, T2.pomegranate], [0.26, 0.3, 0.3, 0, 0, 0.2, 0.2, 0], CL)}
      />
      <Sfx name="sfx_wind_cold" loop volume={interpolate(t, [0, bite - 0.3, bite], [0.12, 0.12, 0.05], CL)} />
      <Sfx name="sfx_shimmer" from={Math.round((shotB + 0.15) * fps)} volume={0.45} />
      <Sfx name="sfx_bite" from={Math.round((bite - 0.12) * fps)} volume={0.85} />
      <Sfx name="sfx_shimmer" from={Math.round((bound - 0.4) * fps)} volume={0.3} />
    </AbsoluteFill>
  );
};

/* ============================================================ 7. The agreement */

/** The year as a paper wheel: one half with Hades below, one half on the green earth. */
const YearWheel: React.FC<{ readonly r: number; readonly under: number; readonly earth: number }> = ({ r, under, earth }) => (
  <g>
    <Glow x={-r * 0.5} y={0} r={r * 1.6} color="cold" opacity={under} />
    <Glow x={r * 0.5} y={0} r={r * 1.6} color="gold" opacity={earth} />
    <Paper d={ellipse(0, 0, r + 16, r + 16)} fill="#e3b23d" seed={601} />
    <Paper d={`M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} Z`} fill={UNDER.purple} seed={602} />
    <Paper d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill={SPRING.grass} seed={603} />
    <g transform={`translate(${-r * 0.48} 6)`}>
      <Pomegranate r={r * 0.26} />
    </g>
    <Paper d={petalsPath(r * 0.48, 0, r * 0.3, 0.3)} fill={SPRING.pink} seed={604} />
    <circle cx={r * 0.48} cy={0} r={r * 0.09} fill={SPRING.center} />
    <path d={`M 0 ${-r} A ${r} ${r} 0 0 0 0 ${r} Z`} fill="#0a0614" opacity={0.45 * (1 - under) * Math.max(under, earth)} />
    <path d={`M 0 ${-r} A ${r} ${r} 0 0 1 0 ${r} Z`} fill="#0a0614" opacity={0.45 * (1 - earth) * Math.max(under, earth)} />
    <Paper d={`M -5 ${-r - 10} L 5 ${-r - 10} L 5 ${r + 10} L -5 ${r + 10} Z`} fill="#b4852a" seed={605} />
  </g>
);

/** A ragged circle (in screen space) for revealing the spring. */
const growBlob = (cx: number, cy: number, r: number, seed: number) =>
  blob(
    Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const rr = r * (0.82 + rand(seed + i) * 0.3);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.9] as [number, number];
    }),
  );

export const AgreementScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.8;
  const part = N + wordAt("p2_s7", "sebagian");
  const hades = N + wordAt("p2_s7", "Hades");
  const rest = N + wordAt("p2_s7", "sisanya");
  const earthW = N + wordAt("p2_s7", "bumi");
  const rise = interpolate(t, [0.5, 2.1], [0, 1], { ...CL, easing: (x) => 1 - (1 - x) ** 2 });
  const stand = interpolate(t, [1.8, 2.6], [0, 1], ease);
  const meet = interpolate(t, [2.7, 4.2], [0, 1], ease);
  const hugging = t > 4.2;
  const pX = interpolate(meet, [0, 1], [770, 585]);
  const dX = interpolate(meet, [0, 1], [320, 495]);
  const cam = {
    x: interpolate(t, [0, 4.2, T2.agreement], [540, 540, 540], ease),
    y: interpolate(t, [0, 4.2, T2.agreement], [960, 930, 900], ease),
    zoom: interpolate(t, [0, 4.2, T2.agreement], [1.05, 1.25, 1.12], ease),
  };
  const [hx, hy] = toScreen(cam, 540, 900);
  const R = interpolate(t, [4.3, 9.0], [0, 1500], { ...CL, easing: (x) => x * x * (3 - 2 * x) });
  const wheel = interpolate(t, [part - 0.3, part + 0.2], [0, 1], { ...CL, easing: (x) => 1 - (1 - x) ** 3 });
  const under = bump(t, hades - 1.0, 0.3, 1.2, 0.3);
  const earth = interpolate(t, [rest + 0.9, rest + 1.3], [0, 1], CL);
  const crackOpen = interpolate(t, [0, 0.5, 2.3, 3.0], [0, 0.5, 0.5, 0], CL);
  return (
    <AbsoluteFill style={{ backgroundColor: SPRING.skyHigh }}>
      <Stage camera={cam}>
        <defs>
          <clipPath id="spring7">
            <path d={growBlob(hx, hy, R, 7)} />
          </clipPath>
          <clipPath id="rise7">
            <rect x={-1000} y={-2000} width={3200} height={2000 + 1150} />
          </clipPath>
        </defs>
        <Meadow t={t} wither={0.9} sun={false} birds={0} flowers={40} seed={41} />
        {R > 1 ? (
          <g clipPath="url(#spring7)">
            <Meadow t={t} birds={3} flowers={70} seed={41} />
          </g>
        ) : null}
        <Layer depth={1}>
          <g transform="translate(770 1150)">
            <Crack w={340} open={crackOpen} glow={1} seed={91} />
          </g>
          {!hugging ? (
            <>
              <g transform={`translate(${dX} 1142) scale(0.9)`}>
                <Goddess
                  who="demeter"
                  arms={mixArms("down", "open", Math.max(stand * 0.4, meet))}
                  sit={1 - stand}
                  walking={meet > 0 && meet < 1}
                  step={t * 1.6}
                  face={stand > 0.3 ? "smile" : "sad"}
                  look={0.9}
                  lookUp={stand > 0.3 ? 0 : -0.8}
                  seed={510}
                />
              </g>
              <g clipPath="url(#rise7)">
                <g transform={`translate(${pX} ${1142 + (1 - rise) * 520}) scale(0.9)`}>
                  <Goddess
                    who="persephone"
                    arms={mixArms("down", "open", meet)}
                    walking={meet > 0 && meet < 1}
                    step={t * 1.8}
                    face={rise > 0.8 ? "smile" : "calm"}
                    look={-0.9}
                    seed={560}
                  />
                </g>
              </g>
            </>
          ) : (
            <>
              <g transform="translate(500 1142) scale(0.9)">
                <Goddess who="demeter" part="body" face="laugh" look={0.4} seed={510} />
              </g>
              <g transform="translate(575 1150) scale(0.9)">
                <Goddess
                  who="persephone"
                  arms={[
                    [-66, -330],
                    [-110, -360],
                    [66, -318],
                    [40, -300],
                  ]}
                  face="laugh"
                  look={-0.4}
                  seed={560}
                />
              </g>
              <g transform="translate(500 1142) scale(0.9)">
                <Goddess
                  who="demeter"
                  part="arms"
                  arms={[
                    [-40, -330],
                    [40, -312],
                    [130, -326],
                    [150, -300],
                  ]}
                  seed={510}
                />
              </g>
            </>
          )}
          <PetalBurst t={t} at={4.3} x={540} y={760} count={20} power={0.9} seed={61} />
        </Layer>
        {wheel > 0 ? (
          <Layer depth={0.2}>
            <g transform={`translate(540 ${420}) scale(${wheel})`}>
              <YearWheel r={150} under={under} earth={earth} />
            </g>
          </Layer>
        ) : null}
      </Stage>
      <Narration line="p2_s7" from={Math.round(N * fps)} />
      <Sfx name="mus_tender" volume={musicVolume(t, T2.agreement, 0.32, 0.8)} />
      <Sfx name="sfx_shimmer" from={Math.round(0.4 * fps)} volume={0.45} />
      <Sfx name="sfx_petals" from={Math.round(4.15 * fps)} volume={0.35} />
      <Sfx name="sfx_bloom" from={Math.round(4.5 * fps)} volume={0.4} />
      <Sfx name="sfx_paper" from={Math.round((part - 0.3) * fps)} volume={0.35} />
      <Sfx name="sfx_bloom" from={Math.round((earthW - 0.6) * fps)} volume={0.35} />
      <Sfx name="sfx_breeze" loop volume={0.18} />
      <Sfx name="sfx_birds" loop from={Math.round(5 * fps)} volume={interpolate(t, [5, 7], [0, 0.28], CL)} />
    </AbsoluteFill>
  );
};

/* ============================================================ 8. The seasons */

/** A horizontal torn edge at y, as points across the frame. */
const edgePts = (y: number, seed: number, jag = 18) =>
  Array.from({ length: 25 }, (_, i) => [(i / 24) * 1080, y + (rand(seed + i) - 0.5) * jag] as [number, number]);

const SeasonHalf: React.FC<{
  readonly t: number;
  readonly winter: number;
  readonly wither: number;
  readonly bloom: number;
  readonly descend: number;
  readonly ascend: number;
  readonly demeter: { sit: number; face: "sad" | "smile" | "laugh" | "worry"; arms: "down" | "open" | "joy" | "plead" };
  readonly crack: number;
  readonly mode: "leave" | "return";
  readonly feetY: number;
  readonly scale: number;
  readonly seed: number;
}> = ({ t, winter, wither, bloom, descend, ascend, demeter, crack, mode, feetY, scale, seed }) => {
  // Persephone walks into the crack and sinks (leave), or rises out of it (return)
  const pX = mode === "leave" ? interpolate(descend, [0, 0.4, 1], [640, 740, 740]) : 740;
  const sink = mode === "leave" ? interpolate(descend, [0.4, 1], [0, 1], CL) : 1 - ascend;
  const shown = sink < 0.99;
  return (
    <Stage camera={{ x: 540, y: 960, zoom: 1.0 }}>
      <defs>
        <clipPath id={`ground${seed}`}>
          <rect x={-1000} y={-2000} width={3200} height={2000 + feetY + 10} />
        </clipPath>
      </defs>
      <Meadow
        t={t}
        wither={wither}
        snow={winter}
        sun={winter < 0.5}
        birds={winter < 0.5 ? 2 : 0}
        flowers={70}
        bloom={(x) => interpolate(bloom * 1400 - Math.abs(x - 600), [0, 200], [0, 1], CL)}
        seed={seed}
      >
        <g transform={`translate(760 ${feetY + 8})`}>
          <Crack w={340 * scale} open={crack} glow={1} ground={SPRING.grass} seed={seed + 5} />
        </g>
        <g transform={`translate(330 ${feetY}) scale(${scale})`}>
          <Goddess who="demeter" sit={demeter.sit} face={demeter.face} arms={demeter.arms} look={0.8} lookUp={demeter.sit > 0.5 ? -0.8 : 0} seed={510} />
        </g>
        {shown ? (
          <g clipPath={`url(#ground${seed})`}>
            <g transform={`translate(${pX} ${feetY + sink * 560 * scale}) scale(${scale})`}>
              <Goddess
                who="persephone"
                face={mode === "leave" ? (descend > 0 ? "sad" : "smile") : "smile"}
                arms={mode === "return" && ascend > 0.6 ? "joy" : "down"}
                walking={descend > 0 && descend < 0.4}
                step={t * 1.5}
                look={mode === "leave" && descend > 0 ? -0.7 : -0.6}
                seed={560}
              />
            </g>
          </g>
        ) : null}
      </Meadow>
      <Layer depth={1.1}>
        <Snowfall t={t} count={60} opacity={interpolate(winter, [0.05, 0.5], [0, 1], CL)} seed={seed + 9} />
        {bloom > 0.3 ? <Petals t={t} count={10} y0={200} y1={1400} seed={seed + 11} opacity={interpolate(bloom, [0.3, 0.8], [0, 1], CL)} /> : null}
      </Layer>
    </Stage>
  );
};

export const SeasonsScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 1.4;
  const N2 = 11.6;
  const seasons = N + wordAt("p2_s8a", "musim");
  const when = N + wordAt("p2_s8a", "Waktu");
  const cold = N + wordAt("p2_s8a", "dingin");
  const earth = N + wordAt("p2_s8a", "bumi");
  const back = N2 + wordAt("p2_s8b", "pulang");
  const alive = N2 + wordAt("p2_s8b", "hidup");
  // the split: the top story shrinks to the top half, then at the end the bottom one takes over
  const split = interpolate(t, [seasons - 0.2, seasons + 1.0], [0, 1], ease);
  const merge = interpolate(t, [N2 + 3.9, T2.seasons - 0.1], [0, 1], ease);
  const Y = 1920 - 960 * split + -960 * merge;
  const topShift = -280 * split;
  const botShift = 490 * (1 - merge);
  // top: she leaves, the field yellows, then snow
  const descend = interpolate(t, [when - 0.2, when + 2.4], [0, 1], CL);
  const wither = interpolate(t, [when + 0.6, earth], [0.1, 1], CL);
  const winterTop = interpolate(t, [earth - 0.3, cold + 0.4], [0, 1], CL);
  // bottom: winter waits, then she comes back and it blooms
  const ascend = interpolate(t, [N2 - 0.2, back + 0.3], [0, 1], { ...CL, easing: (x) => 1 - (1 - x) ** 2 });
  const winterBot = interpolate(t, [back - 0.2, alive + 0.2], [1, 0], CL);
  const bloom = interpolate(t, [alive - 0.4, T2.seasons], [0, 1], CL);
  const top = edgePts(Y, 17);
  const clipTop = `polygon(0px 0px, 1080px 0px, ${top
    .slice()
    .reverse()
    .map(([x, y]) => `${x}px ${y}px`)
    .join(", ")})`;
  const clipBot = `polygon(${top.map(([x, y]) => `${x}px ${y}px`).join(", ")}, 1080px 1920px, 0px 1920px)`;
  return (
    <AbsoluteFill style={{ backgroundColor: "#1d140d" }}>
      {split > 0 ? (
        <AbsoluteFill style={{ clipPath: clipBot }}>
          <AbsoluteFill style={{ translate: `0px ${botShift}px` }}>
            <SeasonHalf
              t={t}
              winter={winterBot}
              wither={interpolate(winterBot, [0, 1], [0, 0.8])}
              bloom={bloom}
              descend={0}
              ascend={ascend}
              mode="return"
              feetY={1350}
              scale={0.72}
              crack={interpolate(t, [N2 - 0.4, N2, back + 0.4, back + 1.0], [0, 0.45, 0.45, 0], CL)}
              demeter={{
                sit: interpolate(t, [back, back + 0.7], [1, 0], ease),
                face: t > back ? "laugh" : "sad",
                arms: t > back + 0.3 ? "joy" : "down",
              }}
              seed={71}
            />
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      {merge < 1 ? (
        <AbsoluteFill style={{ clipPath: clipTop }}>
          <AbsoluteFill style={{ translate: `0px ${topShift}px` }}>
            <SeasonHalf
              t={t}
              winter={winterTop}
              wither={wither}
              bloom={1}
              descend={descend}
              ascend={0}
              mode="leave"
              feetY={1142}
              scale={0.95}
              crack={interpolate(t, [when - 0.6, when, when + 2.4, when + 3.0], [0, 0.45, 0.45, 0], CL)}
              demeter={{
                sit: interpolate(t, [when + 1.2, when + 2.0], [0, 1], ease),
                face: t > when + 0.6 ? "sad" : "smile",
                arms: t > when + 0.3 && t < when + 1.4 ? "plead" : "down",
              }}
              seed={51}
            />
          </AbsoluteFill>
        </AbsoluteFill>
      ) : null}
      {split > 0 && merge < 1 ? (
        <AbsoluteFill>
          <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", overflow: "visible" }}>
            <path
              d={`M ${top.map(([x, y]) => `${x} ${y - 9}`).join(" L ")} L ${top
                .slice()
                .reverse()
                .map(([x, y]) => `${x} ${y + 9}`)
                .join(" L ")} Z`}
              fill="#efe2c6"
              style={{ filter: "drop-shadow(0 6px 6px rgba(20,10,5,0.45))" }}
            />
          </svg>
        </AbsoluteFill>
      ) : null}
      <Narration line="p2_s8a" from={Math.round(N * fps)} />
      <Narration line="p2_s8b" from={Math.round(N2 * fps)} />
      <Sfx name="mus_seasons" volume={musicVolume(t, T2.seasons, 0.34, 0.8)} />
      <Sfx name="sfx_paper" from={Math.round((seasons - 0.2) * fps)} volume={0.45} />
      <Sfx name="sfx_crack_soft" from={Math.round((when - 0.6) * fps)} volume={0.4} />
      <Sfx
        name="sfx_wind_cold"
        loop
        volume={interpolate(t, [when, earth, N2 - 0.4, back + 0.6], [0, 0.32, 0.32, 0], CL)}
      />
      <Sfx name="sfx_shimmer" from={Math.round((N2 - 0.2) * fps)} volume={0.45} />
      <Sfx name="sfx_bloom" from={Math.round((alive - 0.4) * fps)} volume={0.45} />
      <Sfx
        name="sfx_birds"
        loop
        from={Math.round(N2 * fps)}
        volume={interpolate(t, [N2, alive], [0, 0.3], CL)}
      />
    </AbsoluteFill>
  );
};

/* ============================================================ 9. Ending */

export const EndingScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const N = 0.9;
  const girl = N + wordAt("p2_s9", "gadis");
  const title = 7.4;
  const keys = [0, girl, title, T2.ending];
  const cam = {
    x: interpolate(t, keys, [540, 540, 540, 540], ease),
    y: interpolate(t, keys, [990, 960, 880, 860], ease),
    zoom: interpolate(t, keys, [1.25, 1.12, 1.0, 0.98], ease),
  };
  const joy = interpolate(t, [girl - 0.2, girl + 0.4], [0, 1], ease);
  return (
    <AbsoluteFill style={{ backgroundColor: SPRING.skyHigh }}>
      <Stage camera={cam}>
        <Meadow t={t} birds={4} sunX={930} seed={61}>
          <g transform="translate(540 1142) scale(1.0)">
            <Goddess
              who="persephone"
              arms={mixArms("bouquet", "joy", joy)}
              bouquet={joy < 0.5}
              face={joy > 0.5 ? "laugh" : "smile"}
              look={0}
              blink={blinkAt(t, [2.2, 5.0])}
              wind={Math.sin(t * 1.4) * 0.6}
              seed={560}
            />
          </g>
          <PetalBurst t={t} at={girl} x={540} y={700} count={22} power={0.9} seed={71} />
        </Meadow>
        <Layer depth={1.1}>
          <Petals t={t} count={12} y0={300} y1={1300} speed={60} seed={73} />
        </Layer>
      </Stage>
      <AbsoluteFill style={{ backgroundColor: "#140c06", opacity: interpolate(t, [T2.ending - 0.8, T2.ending], [0, 0.6], CL) }} />
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse 70% 16% at 50% 22%, rgba(18,28,60,0.55) 0%, rgba(18,28,60,0) 100%)",
          opacity: interpolate(t, [title, title + 0.8], [0, 1], CL),
        }}
      />
      <EndTitle delay={Math.round(title * fps)} title="PERSEPHONE" subtitle="DAN MUSIM" />
      <Narration line="p2_s9" from={Math.round(N * fps)} />
      <Sfx name="mus_end" volume={interpolate(t, [0, 0.8, T2.ending - 1.2, T2.ending], [0, 0.34, 0.3, 0], CL)} />
      <Sfx name="sfx_birds" loop volume={interpolate(t, [0, 1, T2.ending - 1.2, T2.ending], [0.15, 0.28, 0.25, 0], CL)} />
      <Sfx name="sfx_breeze" loop volume={interpolate(t, [0, T2.ending - 1.2, T2.ending], [0.18, 0.18, 0], CL)} />
      <Sfx name="sfx_petals" from={Math.round((girl - 0.15) * fps)} volume={0.35} />
      <Sfx name="sfx_paper" from={Math.round(title * fps)} volume={0.4} />
    </AbsoluteFill>
  );
};

/* ========================================================= Part 2 composition */

export const PersephonePart2: React.FC = () => {
  const { fps } = useVideoConfig();
  const scenes: [string, number, React.FC][] = [
    ["Sebelumnya", T2.recap, RecapScene],
    ["6. Biji delima", T2.pomegranate, PomegranateScene],
    ["7. Kesepakatan", T2.agreement, AgreementScene],
    ["8. Musim dingin dan musim semi", T2.seasons, SeasonsScene],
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
                  presentation={paperTear(7 + i * 6)}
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
export const PART2_FRAMES =
  T2_SCENES.reduce((sum, sec) => sum + Math.round(sec * 30), 0) - (T2_SCENES.length - 1) * TRANSITION;

