import React from "react";
import { blink, noise, saccade } from "../buku/anim";
import { type Gaze, type Mood, useUid } from "../buku/kit";

export type PikoMood = Mood | "worried";
export type PikoPose = "stand" | "slide";

const NAVY = "#2e4266";
const NAVY_LINE = "#1b2740";
const WHITE = "#fdfbf5";
const WHITE_SHADE = "#e2e3e6";
const BEAK = "#f6a23e";
const BEAK_LINE = "#b8661f";
const SCARF = "#e4553c";

/** A darker shade of a #rrggbb colour, for outlines. */
const darken = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k));
  return `rgb(${c.join(",")})`;
};
const STRIPE = "#ffd166";
const CHEEK = "#f59a9a";

type PikoProps = {
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  /** Face left instead of right. */
  readonly flip?: boolean;
  /** Turning around like a paper puppet: 1 faces right, -1 left (instead of `flip`). */
  readonly face?: number;
  readonly pose?: PikoPose;
  /** Between the poses: 0 standing, 1 flat on the belly (instead of `pose`). */
  readonly lie?: number;
  readonly mood?: PikoMood;
  /** 0..1 beak opening while speaking. */
  readonly talk?: number;
  readonly gaze?: Gaze;
  /** Waddle speed (radians per frame); 0 stands still. */
  readonly waddle?: number;
  /** 0..1: flapping the flippers with excitement. */
  readonly flap?: number;
  /** 0..1: the front flipper raised, waving. */
  readonly wave?: number;
  /** Hopping from foot to foot (hot sand), 0..1. */
  readonly hot?: number;
  /** Scripted jump: lift in px (positive = up) and squash/stretch. */
  readonly lift?: number;
  readonly squash?: number;
  /** Whole-body tilt, degrees (positive leans forward). */
  readonly lean?: number;
  /** 0..1: sweat drops (it is hot). */
  readonly sweat?: number;
  /** Colour of the scarf (each penguin has its own). */
  readonly scarf?: string;
  /** Wind on the scarf: 0 calm, 1 streaming back. */
  readonly wind?: number;
  readonly shadow?: boolean;
  readonly seed?: number;
};

const Flipper: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly a: number;
  readonly fill: string;
}> = ({ x, y, a, fill }) => (
  <path
    transform={`translate(${x} ${y}) rotate(${a})`}
    d="M -8 -2 C -14 16 -12 38 -3 50 C 4 47 10 30 9 -2 Z"
    fill={fill}
    stroke={NAVY_LINE}
    strokeWidth={3}
    strokeLinejoin="round"
  />
);

const Eyes: React.FC<{
  readonly cx: number;
  readonly cy: number;
  readonly gap: number;
  readonly r: number;
  readonly mood: PikoMood;
  readonly g: Gaze;
  readonly b: number;
}> = ({ cx, cy, gap, r, mood, g, b }) => {
  const xs = [cx - gap / 2, cx + gap / 2];
  if (mood === "squint") {
    return (
      <g stroke={NAVY_LINE} strokeWidth={3.2} fill="none" strokeLinecap="round">
        {xs.map((ex) => (
          <path
            key={ex}
            d={`M ${ex - r} ${cy + 1} Q ${ex} ${cy - r * 1.3} ${ex + r} ${cy + 1}`}
          />
        ))}
      </g>
    );
  }
  if (mood === "sleepy" || b < 0.3) {
    return (
      <g stroke={NAVY_LINE} strokeWidth={3} fill="none" strokeLinecap="round">
        {xs.map((ex) => (
          <path
            key={ex}
            d={`M ${ex - r} ${cy - 1} Q ${ex} ${cy + r * 0.8} ${ex + r} ${cy - 1}`}
          />
        ))}
      </g>
    );
  }
  const big = mood === "surprised" ? 1.15 : 1;
  const pr = mood === "surprised" ? r * 0.45 : r * 0.62;
  return (
    <g>
      {xs.map((ex) => (
        <g
          key={ex}
          transform={`translate(${ex} ${cy}) scale(${big} ${big * b})`}
        >
          <ellipse
            rx={r}
            ry={r * 1.18}
            fill="#fff"
            stroke={NAVY_LINE}
            strokeWidth={1.8}
          />
          <circle
            cx={r * 0.38 * g.x}
            cy={r * 0.38 * g.y}
            r={pr}
            fill="#1d1b22"
          />
          <circle
            cx={r * 0.38 * g.x + pr * 0.4}
            cy={r * 0.38 * g.y - pr * 0.45}
            r={pr * 0.38}
            fill="#fff"
          />
        </g>
      ))}
      {mood === "worried" || mood === "sad" ? (
        <g stroke={NAVY_LINE} strokeWidth={2.6} strokeLinecap="round">
          <path
            d={`M ${xs[0] - r} ${cy - r * 1.6} L ${xs[0] + r * 0.6} ${cy - r * 2.1}`}
          />
          <path
            d={`M ${xs[1] - r * 0.6} ${cy - r * 2.1} L ${xs[1] + r} ${cy - r * 1.6}`}
          />
        </g>
      ) : null}
    </g>
  );
};

/** Beak pointing right from its hinge at (hx, hy); open 0..1. */
const Beak: React.FC<{
  readonly hx: number;
  readonly hy: number;
  readonly open: number;
  readonly len?: number;
}> = ({ hx, hy, open, len = 26 }) => (
  <g transform={`translate(${hx} ${hy})`}>
    {open > 0.05 ? (
      <ellipse
        cx={len * 0.45}
        cy={3 + 3 * open}
        rx={len * 0.35}
        ry={2 + 6 * open}
        fill="#7a3434"
      />
    ) : null}
    <path
      transform={`rotate(${4 + 26 * open})`}
      d={`M 0 0 Q ${len * 0.5} 2 ${len * 0.85} 0 Q ${len * 0.5} 9 2 7 Z`}
      fill="#e98a2c"
      stroke={BEAK_LINE}
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <path
      transform={`rotate(${-6 * open})`}
      d={`M -2 -6 Q ${len * 0.45} -10 ${len} 0 Q ${len * 0.5} 3 -1 2 Z`}
      fill={BEAK}
      stroke={BEAK_LINE}
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </g>
);

/** World position of the tip of Piko's front flipper when raised (for waving at someone). */
export const pikoTop = (x: number, y: number, s: number) => ({
  x,
  y: y - 128 * s,
});

/**
 * Piko the little penguin with a red scarf. Origin on the ground between the feet, facing right.
 * About 130 px tall at s = 1.
 */
export const Piko: React.FC<PikoProps> = (props) => {
  const {
    x,
    y,
    s = 1,
    flip = false,
    face = flip ? -1 : 1,
    pose = "stand",
    lie = pose === "slide" ? 1 : 0,
    lift = 0,
    squash = 1,
    lean = 0,
    shadow = true,
  } = props;
  return (
    <g transform={`translate(${x} ${y}) scale(${face * s} ${s})`}>
      {shadow ? (
        <ellipse
          cx={0}
          cy={2}
          rx={(44 + 26 * lie) * (1 - Math.min(0.5, lift / 160))}
          ry={8}
          fill="rgba(30,40,60,0.22)"
        />
      ) : null}
      <g transform={`translate(0 ${-lift}) rotate(${lean} 0 -40)`}>
        <g transform={`scale(${2 - squash} ${squash})`}>
          {/* tipping over: both drawings turn around the middle of the body and swap halfway */}
          {lie >= 0.5 ? (
            <g transform={`translate(0 ${-22 * (1 - lie)}) rotate(${-90 * (1 - lie)} 0 -42)`}>
              <Sliding {...props} />
            </g>
          ) : (
            <g transform={`translate(0 ${22 * lie}) rotate(${90 * lie} 0 -64)`}>
              <Standing {...props} />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};

const Standing: React.FC<PikoProps> = ({
  f,
  mood = "happy",
  talk = 0,
  gaze,
  waddle = 0,
  flap = 0,
  wave = 0,
  hot = 0,
  sweat = 0,
  wind = 0,
  scarf = SCARF,
  seed = 1,
}) => {
  const id = useUid();
  const scarfLine = darken(scarf, 0.72);
  const ph = f * waddle;
  const walking = waddle > 0;
  const hotPh = f * 0.75;
  const footL = walking
    ? 6 * Math.max(0, Math.sin(ph))
    : hot * 10 * Math.max(0, Math.sin(hotPh));
  const footR = walking
    ? 6 * Math.max(0, -Math.sin(ph))
    : hot * 10 * Math.max(0, -Math.sin(hotPh));
  const rock = walking
    ? 8 * Math.sin(ph)
    : hot
      ? 6 * hot * Math.sin(hotPh)
      : 1.5 * noise(f, seed);
  const bob = walking
    ? -2.5 * Math.abs(Math.sin(ph))
    : hot
      ? -4 * hot * Math.abs(Math.sin(hotPh))
      : 0;
  const breathe = 1 + 0.014 * Math.sin(f / 14 + seed);
  const b = blink(f, seed);
  const g = gaze ?? saccade(f, seed);
  const flapA = flap * (34 + 30 * Math.sin(f * 0.95));
  const idle = 3 * noise(f * 1.4, seed + 2);
  const backA = 16 + flapA + idle + (walking ? 6 * Math.sin(ph) : 0);
  const frontRest = -(
    16 +
    flap * (34 + 30 * Math.sin(f * 0.95 + 0.4)) +
    idle +
    (walking ? 6 * Math.sin(ph + Math.PI) : 0)
  );
  const frontA =
    frontRest * (1 - wave) + wave * (-150 + 24 * Math.sin(f * 0.42));
  const headTilt = 3 * noise(f, seed + 5) + (talk > 0.05 ? 3 * talk : 0);
  const tail =
    10 * Math.sin(f / 11 + seed) * (1 - wind) +
    wind * (60 + 10 * Math.sin(f * 0.8));
  return (
    <g>
      {/* feet stay on the ground while the body rocks */}
      <ellipse
        cx={-14}
        cy={-3 - footL}
        rx={15}
        ry={6.5}
        fill={BEAK}
        stroke={BEAK_LINE}
        strokeWidth={2.5}
      />
      <ellipse
        cx={20}
        cy={-3 - footR}
        rx={15}
        ry={6.5}
        fill={BEAK}
        stroke={BEAK_LINE}
        strokeWidth={2.5}
      />
      <g transform={`translate(0 ${bob}) rotate(${rock} 0 -6)`}>
        <Flipper x={-46} y={-84} a={backA} fill="#24365a" />
        <g
          transform={`translate(0 -6) scale(${1 + (1 - breathe) * 0.6} ${breathe}) translate(0 6)`}
        >
          <clipPath id={`${id}-body`}>
            <path d="M 0 -128 C 33 -128 53 -101 54 -64 C 55 -28 37 -5 0 -5 C -37 -5 -55 -28 -54 -64 C -53 -101 -33 -128 0 -128 Z" />
          </clipPath>
          <path
            d="M 0 -128 C 33 -128 53 -101 54 -64 C 55 -28 37 -5 0 -5 C -37 -5 -55 -28 -54 -64 C -53 -101 -33 -128 0 -128 Z"
            fill={NAVY}
          />
          <g clipPath={`url(#${id}-body)`}>
            <ellipse
              cx={-30}
              cy={-60}
              rx={26}
              ry={64}
              fill="rgba(255,255,255,0.06)"
            />
            <path
              d="M 14 -10 C -16 -10 -30 -32 -28 -56 C -26 -78 -10 -88 12 -88 C 36 -88 50 -72 50 -50 C 50 -26 40 -10 14 -10 Z"
              fill={WHITE}
            />
            <path
              d="M 14 -10 C -16 -10 -30 -32 -28 -56 C -20 -30 0 -18 40 -22 C 34 -14 26 -10 14 -10 Z"
              fill={WHITE_SHADE}
            />
          </g>
          <path
            d="M 0 -128 C 33 -128 53 -101 54 -64 C 55 -28 37 -5 0 -5 C -37 -5 -55 -28 -54 -64 C -53 -101 -33 -128 0 -128 Z"
            fill="none"
            stroke={NAVY_LINE}
            strokeWidth={3.5}
          />
          {/* head: face, eyes, beak, a tuft of feathers */}
          <g transform={`rotate(${headTilt} 10 -70)`}>
            <path
              d={`M -1 -124 C -6 -134 0 -142 8 -138 M 4 -126 C 8 -136 16 -136 17 -129`}
              stroke={NAVY_LINE}
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              transform={`rotate(${6 * noise(f * 2, seed + 7)} 4 -126)`}
            />
            <path
              d="M 13 -70 C -3 -68 -20 -74 -21 -91 C -22 -108 -4 -117 9 -104 C 22 -119 47 -111 46 -91 C 45 -75 29 -70 13 -70 Z"
              fill={WHITE}
              stroke="#c9ccd4"
              strokeWidth={1.5}
            />
            <ellipse
              cx={-16}
              cy={-113}
              rx={10}
              ry={4.5}
              fill="rgba(255,255,255,0.22)"
              transform="rotate(-28 -16 -113)"
            />
            <Eyes cx={13} cy={-94} gap={25} r={7.5} mood={mood} g={g} b={b} />
            <ellipse
              cx={-9}
              cy={-79}
              rx={6}
              ry={3.6}
              fill={CHEEK}
              opacity={0.6}
            />
            <ellipse
              cx={37}
              cy={-79}
              rx={6}
              ry={3.6}
              fill={CHEEK}
              opacity={0.6}
            />
            <Beak
              hx={5}
              hy={-83}
              open={Math.max(
                talk,
                mood === "surprised" ? 0.5 : 0,
                mood === "squint" ? 0.35 : 0,
              )}
            />
          </g>
          {/* scarf */}
          <g>
            <path
              transform={`rotate(${tail} -38 -64)`}
              d="M -36 -66 C -50 -58 -56 -42 -54 -26 L -42 -27 C -44 -40 -40 -52 -30 -60 Z"
              fill={scarf}
              stroke={scarfLine}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <path
              d="M -52 -76 Q 0 -60 53 -76 L 54 -63 Q 0 -45 -53 -63 Z"
              fill={scarf}
              stroke={scarfLine}
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
            <path
              d="M -50 -70 Q 0 -54 51 -70"
              stroke={STRIPE}
              strokeWidth={2.5}
              fill="none"
            />
            <circle
              cx={-38}
              cy={-64}
              r={6}
              fill={scarf}
              stroke={scarfLine}
              strokeWidth={2.5}
            />
          </g>
        </g>
        <Flipper x={47} y={-84} a={frontA} fill={NAVY} />
        {sweat > 0
          ? [0, 1].map((k) => {
              const u = ((f + k * 17 + seed * 5) % 34) / 34;
              const sx = k ? 50 : -30;
              return (
                <path
                  key={k}
                  transform={`translate(${sx} ${-108 + 18 * u}) scale(${0.8 + 0.2 * k})`}
                  d="M 0 -7 C 3 -2 5 1 5 3 C 5 6 -5 6 -5 3 C -5 1 -3 -2 0 -7 Z"
                  fill="#8fd3ff"
                  stroke="#4b9bd1"
                  strokeWidth={1.5}
                  opacity={sweat * Math.sin(Math.PI * u)}
                />
              );
            })
          : null}
      </g>
    </g>
  );
};

/** Lying on the belly, head first: sliding on ice or sand, swimming, or asleep. */
const Sliding: React.FC<PikoProps> = ({
  f,
  mood = "happy",
  talk = 0,
  gaze,
  flap = 0,
  wind = 1,
  scarf = SCARF,
  seed = 1,
}) => {
  const id = useUid();
  const scarfLine = darken(scarf, 0.72);
  const b = blink(f, seed);
  const g = gaze ?? { x: 1, y: 0.1 };
  const paddle = flap * 16 * Math.sin(f * 0.7);
  const kick = 10 * Math.sin(f * 0.5 + seed);
  const breathe = mood === "sleepy" ? 1 + 0.03 * Math.sin(f / 18) : 1;
  const body =
    "M 66 -42 C 66 -68 32 -78 -4 -76 C -42 -74 -70 -60 -70 -38 C -70 -18 -42 -6 -4 -6 C 32 -6 66 -14 66 -42 Z";
  return (
    <g>
      <g transform={`rotate(${kick} -60 -16)`}>
        <ellipse
          cx={-76}
          cy={-22}
          rx={13}
          ry={6}
          fill={BEAK}
          stroke={BEAK_LINE}
          strokeWidth={2.5}
          transform="rotate(-20 -76 -22)"
        />
        <ellipse
          cx={-72}
          cy={-12}
          rx={13}
          ry={6}
          fill={BEAK}
          stroke={BEAK_LINE}
          strokeWidth={2.5}
          transform="rotate(10 -72 -12)"
        />
      </g>
      <Flipper x={18} y={-62} a={96 - paddle} fill="#24365a" />
      <g transform={`translate(0 -40) scale(1 ${breathe}) translate(0 40)`}>
        <clipPath id={`${id}-sb`}>
          <path d={body} />
        </clipPath>
        <path d={body} fill={NAVY} />
        <g clipPath={`url(#${id}-sb)`}>
          <ellipse cx={0} cy={-8} rx={70} ry={18} fill={WHITE} />
        </g>
        <path d={body} fill="none" stroke={NAVY_LINE} strokeWidth={3.5} />
        {/* scarf streams back */}
        <path
          transform={`rotate(${-(14 + 10 * Math.sin(f * 0.7)) * wind} 30 -60)`}
          d="M 30 -64 C 6 -82 -22 -84 -44 -78 L -40 -68 C -20 -72 4 -70 24 -56 Z"
          fill={scarf}
          stroke={scarfLine}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <path
          d="M 26 -76 Q 38 -42 28 -8 L 40 -10 Q 50 -42 38 -76 Z"
          fill={scarf}
          stroke={scarfLine}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {/* face, looking ahead */}
        <g transform="translate(54 -42) scale(1.3) translate(-54 42)">
          <path
            d="M 46 -24 C 38 -24 32 -32 33 -44 C 34 -58 46 -62 52 -54 C 60 -64 76 -58 76 -44 C 76 -32 68 -24 58 -26 C 54 -24 50 -24 46 -24 Z"
            fill={WHITE}
            stroke="#c9ccd4"
            strokeWidth={1.5}
          />
          <Eyes cx={54} cy={-45} gap={18} r={6} mood={mood} g={g} b={b} />
          <ellipse
            cx={40}
            cy={-33}
            rx={4.5}
            ry={2.8}
            fill={CHEEK}
            opacity={0.6}
          />
          <Beak
            hx={64}
            hy={-36}
            open={Math.max(talk, mood === "squint" ? 0.35 : 0)}
            len={22}
          />
        </g>
      </g>
      <Flipper x={24} y={-30} a={84 + paddle} fill={NAVY} />
    </g>
  );
};
