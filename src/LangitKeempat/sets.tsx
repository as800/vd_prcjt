import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import {
  blob,
  clamp,
  Layer,
  Lift,
  mix,
  Paper,
  ridge,
  rng,
  smooth,
  type Pt,
} from "../DuaHakim/paper";
import { Sun } from "../DuaHakim/scenery";

/* ================================================================ light and stars */

/** Gradients and blurs this film adds to the shared paper look. */
export const LightDefs: React.FC = () => (
  <defs>
    <radialGradient id="lampGlow">
      <stop offset="0" stopColor="#ffe2a0" stopOpacity="0.85" />
      <stop offset="0.35" stopColor="#ffb85c" stopOpacity="0.35" />
      <stop offset="1" stopColor="#ff9d3c" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="holy">
      <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
      <stop offset="0.18" stopColor="#fff6d6" stopOpacity="0.9" />
      <stop offset="0.5" stopColor="#ffe29a" stopOpacity="0.35" />
      <stop offset="1" stopColor="#ffd77a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="dark" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="#0c0816" stopOpacity="0" />
      <stop offset="0.45" stopColor="#0c0816" stopOpacity="0.15" />
      <stop offset="1" stopColor="#0c0816" stopOpacity="0.82" />
    </radialGradient>
    <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff8dd" stopOpacity="0.9" />
      <stop offset="0.7" stopColor="#ffe6a0" stopOpacity="0.4" />
      <stop offset="1" stopColor="#ffe6a0" stopOpacity="0" />
    </linearGradient>
    <linearGradient id="trail" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff6d6" stopOpacity="0.75" />
      <stop offset="1" stopColor="#ffe29a" stopOpacity="0" />
    </linearGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="10" />
    </filter>
    <filter id="softer" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="28" />
    </filter>
  </defs>
);

/** A four-pointed paper star. */
export const starPath = (x: number, y: number, r: number) => {
  const k = r * 0.24;
  return `M ${x} ${y - r} Q ${x + k} ${y - k} ${x + r} ${y} Q ${x + k} ${y + k} ${x} ${y + r} Q ${x - k} ${y + k} ${x - r} ${y} Q ${x - k} ${y - k} ${x} ${y - r} Z`;
};

/** Stars scattered over a box of the stage, twinkling. */
export const Stars: React.FC<{
  readonly x0?: number;
  readonly x1?: number;
  readonly y0?: number;
  readonly y1?: number;
  readonly n?: number;
  readonly seed?: number;
  readonly opacity?: number;
}> = ({
  x0 = -500,
  x1 = 2420,
  y0 = -500,
  y1 = 620,
  n = 90,
  seed = 5,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const r = rng(seed);
  const stars = Array.from({ length: n }, () => ({
    x: mix(x0, x1, r()),
    y: mix(y0, y1, r()),
    s: r(),
    ph: r() * 6.28,
  }));
  return (
    <g opacity={opacity}>
      {stars.map((st, i) => {
        const tw = 0.55 + 0.45 * Math.sin(frame / 14 + st.ph);
        return st.s > 0.82 ? (
          <g key={i} opacity={0.7 + 0.3 * tw}>
            <circle cx={st.x} cy={st.y} r={16} fill="#fff4cc" opacity={0.12} />
            <path d={starPath(st.x, st.y, 7 + st.s * 9)} fill="#fff4cc" />
          </g>
        ) : (
          <circle
            key={i}
            cx={st.x}
            cy={st.y}
            r={1.5 + st.s * 2.6}
            fill="#fff6dc"
            opacity={0.35 + 0.65 * tw}
          />
        );
      })}
    </g>
  );
};

/** A crescent moon cut from paper. */
export const Moon: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly r?: number;
}> = ({ x, y, r = 56 }) => (
  <g>
    <circle cx={x} cy={y} r={r * 2.4} fill="#fff6d8" opacity={0.08} />
    <Sun x={x} y={y} r={r} color="#f6efd2" moon />
  </g>
);

export const NightSky: React.FC<{
  readonly top?: string;
  readonly bottom?: string;
  readonly y0?: number;
  readonly y1?: number;
  readonly id?: string;
}> = ({
  top = "#0f1433",
  bottom = "#38396c",
  y0 = -800,
  y1 = 1500,
  id = "nightSky",
}) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect x={-1200} y={y0} width={4320} height={y1 - y0} fill={`url(#${id})`} />
  </>
);

/**
 * A light with no figure in it: how Nabi Muhammad ﷺ appears in this film,
 * as a radiant presence that is never given a body or a face.
 */
export const Presence: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly trail?: number;
  readonly intensity?: number;
}> = ({ x, y, s = 1, trail = 0, intensity = 1 }) => {
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame / 11) * 0.04;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={intensity}>
      {trail > 0 ? (
        <path
          d={`M -46 0 L 46 0 L 16 ${trail} L -16 ${trail} Z`}
          fill="url(#trail)"
          filter="url(#soft)"
        />
      ) : null}
      <circle r={330 * pulse} fill="url(#holy)" opacity={0.55} />
      <g transform={`rotate(${frame * 0.35})`} opacity={0.45}>
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={`M -7 0 L 0 ${-(i % 2 ? 190 : 260)} L 7 0 Z`}
            fill="#fff3c8"
            transform={`rotate(${i * 30})`}
          />
        ))}
      </g>
      <circle r={120 * pulse} fill="url(#holy)" />
      <circle r={44} fill="#fffdf4" filter="url(#soft)" />
    </g>
  );
};

/** Small lights drifting up (or down). */
export const Motes: React.FC<{
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly n?: number;
  readonly seed?: number;
  readonly speed?: number;
  readonly color?: string;
  readonly opacity?: number;
}> = ({
  x0,
  x1,
  y0,
  y1,
  n = 30,
  seed = 3,
  speed = -1.2,
  color = "#fff1c4",
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const r = rng(seed);
  const h = y1 - y0;
  return (
    <g opacity={opacity}>
      {Array.from({ length: n }, (_, i) => {
        const bx = mix(x0, x1, r());
        const by = r() * h;
        const sz = 2 + r() * 6;
        const ph = r() * 6.28;
        const y = y0 + ((((by + frame * speed * (0.6 + sz / 8)) % h) + h) % h);
        const x = bx + Math.sin(frame / 40 + ph) * 14;
        return sz > 6.2 ? (
          <path key={i} d={starPath(x, y, sz * 1.6)} fill={color} />
        ) : (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={sz}
            fill={color}
            opacity={0.5 + 0.5 * Math.sin(frame / 9 + ph)}
          />
        );
      })}
    </g>
  );
};

/* ================================================================ the city at night */

type Win = readonly [number, number];

/** A flat-roofed house of mud brick; its windows go dark one by one. */
const NightHouse: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly color: string;
  readonly dome?: boolean;
  readonly wins: readonly Win[];
  /** Frame each window goes dark (1e7: stays lit). */
  readonly off: (i: number) => number;
  readonly winSize?: number;
}> = ({ x, y, w, h, color, dome, wins, off, winSize = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      <Lift level={1}>
        <rect x={x - w / 2} y={y - h} width={w} height={h} fill={color} />
        <rect
          x={x - w / 2 - 6}
          y={y - h - 8}
          width={w + 12}
          height={10}
          fill={color}
        />
        {dome ? (
          <path
            d={`M ${x - w * 0.3} ${y - h - 6} C ${x - w * 0.3} ${y - h - w * 0.55} ${x + w * 0.3} ${y - h - w * 0.55} ${x + w * 0.3} ${y - h - 6} Z`}
            fill={color}
          />
        ) : null}
      </Lift>
      {wins.map(([wx, wy], i) => {
        const o = off(i);
        const lit = interpolate(frame, [o, o + 8], [1, 0], clamp);
        const ww = 16 * winSize;
        const wh = 22 * winSize;
        return (
          <g key={i}>
            <circle
              cx={x + wx}
              cy={y - h + wy}
              r={34 * winSize}
              fill="#ffc86a"
              opacity={0.22 * lit}
            />
            <path
              d={`M ${x + wx - ww / 2} ${y - h + wy + wh / 2} L ${x + wx - ww / 2} ${y - h + wy - wh / 4} Q ${x + wx} ${y - h + wy - wh * 0.75} ${x + wx + ww / 2} ${y - h + wy - wh / 4} L ${x + wx + ww / 2} ${y - h + wy + wh / 2} Z`}
              fill={lit > 0.02 ? "#ffd27a" : "#1b1a35"}
              opacity={lit > 0.02 ? 0.35 + 0.65 * lit : 1}
            />
          </g>
        );
      })}
    </g>
  );
};

const NightPalm: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color: string;
  readonly seed?: number;
}> = ({ x, y, s = 1, color, seed = 1 }) => {
  const frame = useCurrentFrame();
  const w = Math.sin(frame / 50 + seed) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Lift level={1}>
        <path
          d="M -8 0 C -4 -80 4 -160 14 -230 L 24 -228 C 14 -160 8 -80 8 0 Z"
          fill={color}
        />
        <g transform={`translate(19 -232) rotate(${w})`}>
          {[-150, -115, -80, -45, -10, 25].map((a, i) => (
            <path
              key={i}
              d="M 0 0 C 40 -18 80 -10 110 18 C 80 2 40 0 0 6 Z"
              fill={color}
              transform={`rotate(${a})`}
            />
          ))}
        </g>
      </Lift>
    </g>
  );
};

/** Where Idris's lit window is on the near layer (stage units). */
export const IDRIS_WINDOW: Pt = [1236, 598];

/**
 * The ancient city asleep under the stars. Windows go dark between `dimFrom`
 * and `dimTo`; Idris's window stays lit.
 */
export const City: React.FC<{
  readonly dimFrom?: number;
  readonly dimTo?: number;
  readonly moon?: boolean;
  readonly glowHouse?: number;
}> = ({ dimFrom = 0, dimTo = 0, moon = true, glowHouse = 1 }) => {
  const frame = useCurrentFrame();
  const r = rng(12);
  const offAt = () => (dimTo > dimFrom ? mix(dimFrom, dimTo, r()) : 1e7);
  const midHouses = Array.from({ length: 16 }, (_, i) => ({
    x: -260 + i * 165 + r() * 40,
    w: 90 + r() * 70,
    h: 70 + r() * 70,
    dome: r() > 0.75,
  }));
  const nearHouses = [
    { x: 120, w: 230, h: 200, dome: false },
    { x: 400, w: 190, h: 150, dome: true },
    { x: 650, w: 240, h: 230, dome: false },
    { x: 930, w: 200, h: 170, dome: false },
    { x: 1560, w: 210, h: 190, dome: true },
    { x: 1820, w: 240, h: 230, dome: false },
    { x: 2080, w: 200, h: 160, dome: false },
  ];
  const flick =
    0.94 + Math.sin(frame / 3.1) * 0.03 + Math.sin(frame / 1.7) * 0.03;
  return (
    <>
      <Layer depth={0}>
        <NightSky />
        <Stars />
        {moon ? <Moon x={420} y={210} /> : null}
      </Layer>
      <Layer depth={0.25}>
        <Paper
          d={ridge(
            -400,
            2320,
            620,
            21,
            [
              [40, 900],
              [18, 300],
            ],
            1300,
          )}
          fill="#272b57"
          lift={1}
        />
      </Layer>
      <Layer depth={0.5}>
        {midHouses.map((h, i) => (
          <NightHouse
            key={i}
            x={h.x}
            y={760}
            w={h.w}
            h={h.h}
            dome={h.dome}
            color="#33325f"
            wins={[
              [-h.w * 0.22, 34],
              [h.w * 0.22, 34],
            ]}
            off={offAt}
            winSize={0.8}
          />
        ))}
        <Paper
          d="M -500 750 L 2420 750 L 2420 1400 L -500 1400 Z"
          fill="#2d2b55"
          lift={1}
        />
        <NightPalm x={260} y={760} s={0.8} color="#2a2950" seed={2} />
        <NightPalm x={1700} y={760} s={0.95} color="#2a2950" seed={4} />
      </Layer>
      <Layer depth={1}>
        {nearHouses.map((h, i) => (
          <NightHouse
            key={i}
            x={h.x}
            y={880}
            w={h.w}
            h={h.h}
            dome={h.dome}
            color="#433e70"
            wins={[
              [-h.w * 0.25, 60],
              [h.w * 0.25, 60],
            ]}
            off={offAt}
            winSize={1.3}
          />
        ))}
        {/* Idris's house: one small window, still lit */}
        <g>
          <circle
            cx={IDRIS_WINDOW[0]}
            cy={IDRIS_WINDOW[1]}
            r={160}
            fill="url(#lampGlow)"
            opacity={0.8 * glowHouse * flick}
          />
          <Lift level={2}>
            <rect x={1110} y={560} width={250} height={320} fill="#4b4478" />
            <rect x={1098} y={548} width={274} height={16} fill="#4b4478" />
            <path
              d="M 1150 880 L 1150 790 Q 1180 755 1210 790 L 1210 880 Z"
              fill="#2a2546"
            />
          </Lift>
          <path
            d={`M ${IDRIS_WINDOW[0] - 30} ${IDRIS_WINDOW[1] + 40} L ${IDRIS_WINDOW[0] - 30} ${IDRIS_WINDOW[1] - 6} Q ${IDRIS_WINDOW[0]} ${IDRIS_WINDOW[1] - 46} ${IDRIS_WINDOW[0] + 30} ${IDRIS_WINDOW[1] - 6} L ${IDRIS_WINDOW[0] + 30} ${IDRIS_WINDOW[1] + 40} Z`}
            fill="#ffd27a"
            opacity={flick}
          />
        </g>
        <Paper
          d="M -500 870 C 300 860 700 900 1100 880 C 1500 860 1900 890 2420 870 L 2420 1500 L -500 1500 Z"
          fill="#25223f"
          lift={2}
        />
        <NightPalm x={980} y={890} s={1.1} color="#1e1c38" seed={6} />
      </Layer>
    </>
  );
};

/* ================================================================ Idris's room */

/** A stack of rolled scrolls on a shelf. */
const Scrolls: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly rows: number;
  readonly s?: number;
  readonly seed?: number;
}> = ({ x, y, rows, s = 1, seed = 1 }) => {
  const r = rng(seed);
  const out: React.ReactNode[] = [];
  for (let row = 0; row < rows; row++) {
    const count = rows - row + 1;
    for (let k = 0; k < count; k++) {
      const cx = x + (k - (count - 1) / 2) * 34 * s;
      const cy = y - row * 30 * s - 15 * s;
      const len = (110 + r() * 30) * s;
      const tone = ["#eadcb6", "#e3d0a3", "#f0e4c4"][Math.floor(r() * 3)];
      out.push(
        <g key={`${row}-${k}`}>
          <rect
            x={cx - len / 2}
            y={cy - 15 * s}
            width={len}
            height={30 * s}
            rx={4}
            fill={tone}
          />
          <ellipse
            cx={cx + len / 2}
            cy={cy}
            rx={7 * s}
            ry={15 * s}
            fill="#c9b080"
          />
          <rect
            x={cx - 4 * s}
            y={cy - 15 * s}
            width={8 * s}
            height={30 * s}
            fill={r() > 0.5 ? "#a0522d" : "#4f6b5a"}
          />
        </g>,
      );
    }
  }
  return <Lift level={1}>{out}</Lift>;
};

/** A small clay oil lamp with a living flame. */
export const OilLamp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly glow?: number;
}> = ({ x, y, s = 1, glow = 1 }) => {
  const frame = useCurrentFrame();
  const f = 1 + Math.sin(frame / 2.3) * 0.08 + Math.sin(frame / 5.7 + 1) * 0.06;
  const lean = Math.sin(frame / 7) * 5;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle
        cx={20}
        cy={-58}
        r={360 * f}
        fill="url(#lampGlow)"
        opacity={0.9 * glow}
      />
      <Lift level={1}>
        <path
          d="M -46 -6 C -50 -34 20 -44 50 -30 L 78 -40 C 80 -30 66 -14 40 -6 Z"
          fill="#b0743d"
        />
        <ellipse cx={0} cy={-30} rx={22} ry={6} fill="#7a4d26" />
        <rect x={-30} y={-8} width={60} height={8} rx={4} fill="#8a5a2e" />
      </Lift>
      <g transform={`translate(70 -40) rotate(${lean}) scale(${f})`}>
        <path
          d="M 0 0 C -14 -16 -6 -38 0 -54 C 6 -38 14 -16 0 0 Z"
          fill="#ffb347"
        />
        <path
          d="M 0 -2 C -7 -12 -3 -26 0 -34 C 3 -26 7 -12 0 -2 Z"
          fill="#fff2c2"
        />
      </g>
    </g>
  );
};

/** The flame's position for a lamp drawn at (x, y) with scale s. */
export const flameAt = (x: number, y: number, s = 1): Pt => [
  x + 70 * s,
  y - 62 * s,
];

/**
 * A small room of mud brick by lamplight: shelves of scrolls, an arched
 * window on the night, a low desk. Draws the room; people go in `children`,
 * which sit between the room and the desk.
 */
export const Room: React.FC<{
  readonly children?: React.ReactNode;
  readonly desk?: React.ReactNode;
  readonly lampX?: number;
  readonly lampY?: number;
  readonly lamp?: number;
  /** 0..1: how dark the corners are (lamplight only). */
  readonly dark?: number;
  readonly child?: boolean;
}> = ({
  children,
  desk,
  lampX = 1260,
  lampY = 806,
  lamp = 1,
  dark = 1,
  child = false,
}) => {
  const frame = useCurrentFrame();
  const r = rng(child ? 8 : 4);
  const bricks: React.ReactNode[] = [];
  for (let row = 0; row < 11; row++) {
    for (let k = -2; k < 16; k++) {
      const bx = k * 150 + (row % 2) * 75 + (r() - 0.5) * 20;
      bricks.push(
        <rect
          key={`${row}-${k}`}
          x={bx}
          y={-120 + row * 88}
          width={136 + r() * 10}
          height={76}
          rx={10}
          fill={r() > 0.5 ? "#664532" : "#5f402f"}
        />,
      );
    }
  }
  const [fx, fy] = flameAt(lampX, lampY, 1);
  const flick = 0.96 + Math.sin(frame / 2.6) * 0.04;
  return (
    <>
      <Layer depth={0.85}>
        <rect x={-600} y={-500} width={3120} height={1500} fill="#57392a" />
        {bricks}
        {/* Arched window onto the night */}
        <g>
          <defs>
            <clipPath id="winClip">
              <path d="M 1360 590 L 1360 330 Q 1480 190 1600 330 L 1600 590 Z" />
            </clipPath>
          </defs>
          <g clipPath="url(#winClip)">
            <NightSky y0={180} y1={600} id="winSky" bottom="#2c2d5c" />
            <Stars x0={1360} x1={1600} y0={200} y1={560} n={22} seed={9} />
            <Moon x={1530} y={300} r={30} />
            <path
              d={ridge(1340, 1620, 540, 31, [[10, 120]], 600, 20)}
              fill="#26244a"
            />
          </g>
          <Lift level={2}>
            <path
              d="M 1336 610 L 1336 326 Q 1480 160 1624 326 L 1624 610 L 1600 610 L 1600 330 Q 1480 190 1360 330 L 1360 610 Z"
              fill="#3e2a1d"
            />
            <rect
              x={1320}
              y={596}
              width={320}
              height={26}
              rx={6}
              fill="#4a3222"
            />
          </Lift>
        </g>
        {/* Shelves of scrolls */}
        <g>
          <Lift level={2}>
            <rect
              x={150}
              y={420}
              width={520}
              height={20}
              rx={4}
              fill="#4a3222"
            />
            <rect
              x={150}
              y={640}
              width={520}
              height={20}
              rx={4}
              fill="#4a3222"
            />
            <rect x={160} y={300} width={16} height={560} fill="#3e2a1d" />
            <rect x={644} y={300} width={16} height={560} fill="#3e2a1d" />
          </Lift>
          <Scrolls x={300} y={420} rows={3} seed={2} />
          <Scrolls x={540} y={420} rows={2} seed={3} />
          <Scrolls x={330} y={640} rows={2} seed={4} />
          <Scrolls x={560} y={640} rows={3} seed={5} s={0.9} />
        </g>
        {child ? (
          <g>
            {/* a little board with letters hangs on the wall */}
            <Lift level={2}>
              <rect
                x={820}
                y={300}
                width={260}
                height={170}
                rx={10}
                fill="#c9a26a"
              />
              <rect
                x={838}
                y={318}
                width={224}
                height={134}
                rx={6}
                fill="#efe0bd"
              />
            </Lift>
            <text
              x={950}
              y={410}
              textAnchor="middle"
              fontFamily="Amiri"
              fontSize={70}
              fill="#5a3a22"
            >
              ا ب ت
            </text>
          </g>
        ) : null}
      </Layer>
      <Layer depth={1}>
        {/* Floor and rug */}
        <Paper
          d="M -600 880 L 2520 880 L 2520 1500 L -600 1500 Z"
          fill="#3b281d"
          lift={1}
        />
        <Lift level={1}>
          <path
            d="M 520 920 L 1500 920 L 1560 1040 L 460 1040 Z"
            fill="#7a2f2f"
          />
          <path
            d="M 556 936 L 1470 936 L 1516 1024 L 504 1024 Z"
            fill="none"
            stroke="#c08a3e"
            strokeWidth={6}
            strokeDasharray="18 10"
          />
        </Lift>
        {/* A clay jar */}
        <Paper
          d={blob(250, 900, 70, 90, 3, 0.05, 10)}
          fill="#9a5e34"
          lift={2}
        />
        <rect x={222} y={796} width={56} height={22} rx={6} fill="#7d4a28" />
        {children}
        {desk ?? (
          <Lift level={2}>
            <rect
              x={900}
              y={800}
              width={480}
              height={26}
              rx={5}
              fill="#6b4a2e"
            />
            <rect x={920} y={822} width={22} height={80} fill="#4d3420" />
            <rect x={1338} y={822} width={22} height={80} fill="#4d3420" />
          </Lift>
        )}
        <OilLamp x={lampX} y={lampY} glow={lamp} />
      </Layer>
      {/* Lamplight: everything away from the flame sinks into the dark */}
      <Layer depth={1}>
        <ellipse
          cx={fx}
          cy={fy}
          rx={1500}
          ry={1100}
          fill="url(#dark)"
          opacity={dark * flick}
        />
      </Layer>
    </>
  );
};

/** One paper sheet on the desk, with lines of writing revealed as `p` goes 0..1. */
export const Sheet: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly p: number;
  readonly lines?: number;
}> = ({ x, y, p, lines = 3 }) => (
  <g>
    <path
      d={`M ${x} ${y} L ${x + 190} ${y} L ${x + 200} ${y + 10} L ${x - 14} ${y + 10} Z`}
      fill="#f3e9cf"
    />
    {Array.from({ length: lines }, (_, i) => {
      const q = Math.max(0, Math.min(1, p * lines - i));
      return q > 0 ? (
        <path
          key={i}
          d={`M ${x + 176 - i * 4} ${y + 3 + i * 2.4} l ${-150 * q} 0`}
          stroke="#3a2616"
          strokeWidth={1.6}
          strokeDasharray="7 3"
        />
      ) : null;
    })}
  </g>
);

/* ================================================================ writing, close up */

type Word = { readonly pts: Pt[]; readonly dots: Pt[] };

/**
 * Arabic-like calligraphy (shapes only, not real words), written right to
 * left: a baseline with tall strokes, bowls below the line, teeth, loops and
 * dots, broken into words where the pen lifts.
 */
const scriptLine = (
  seed: number,
  x0: number,
  x1: number,
  y: number,
): Word[] => {
  const r = rng(seed);
  const words: Word[] = [];
  let x = x0;
  while (x > x1 + 120) {
    const pts: Pt[] = [[x, y]];
    const dots: Pt[] = [];
    const glyphs = 2 + Math.floor(r() * 4);
    for (let g = 0; g < glyphs; g++) {
      const kind = r();
      const step = (dx: number, dy = 0) => {
        x -= dx;
        pts.push([x, y + dy]);
      };
      if (kind < 0.28) {
        // tall stroke (alif, lam)
        const h = 70 + r() * 45;
        step(6, -h * 0.5);
        step(4, -h);
        step(-2, -h * 0.45);
        step(6, 0);
      } else if (kind < 0.5) {
        // bowl below the line (nun, ya)
        const w = 46 + r() * 26;
        const d = 24 + r() * 16;
        for (let k = 1; k <= 8; k++) {
          const t = k / 8;
          pts.push([x - w * t, y + Math.sin(Math.PI * t) * d]);
        }
        x -= w;
        if (r() > 0.4) {
          dots.push([x + w / 2, y - 26]);
        }
      } else if (kind < 0.7) {
        // teeth (sin, shin)
        for (let k = 0; k < 3; k++) {
          step(7, -15);
          step(7, 0);
        }
        if (r() > 0.6) {
          dots.push([x + 20, y - 34], [x + 8, y - 34]);
        }
      } else if (kind < 0.85) {
        // small loop (waw, mim)
        const cx = x - 14;
        for (let k = 0; k <= 10; k++) {
          const a = (k / 10) * Math.PI * 2;
          pts.push([cx + Math.cos(a) * 12, y - 12 - Math.sin(a) * 12]);
        }
        x -= 28;
        pts.push([x, y]);
      } else {
        step(22, -4);
        step(14, 2);
        dots.push([x + 16, y + 24]);
      }
      step(10 + r() * 14, Math.sin(g) * 2);
    }
    words.push({ pts, dots });
    x -= 34 + r() * 30;
  }
  return words;
};

const polyLen = (pts: readonly Pt[]) => {
  let l = 0;
  for (let i = 1; i < pts.length; i++) {
    l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return l;
};

const pointAt = (pts: readonly Pt[], q: number): Pt => {
  const total = polyLen(pts) * q;
  let l = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (l + d >= total) {
      const t = (total - l) / Math.max(d, 1e-6);
      return [
        mix(pts[i - 1][0], pts[i][0], t),
        mix(pts[i - 1][1], pts[i][1], t),
      ];
    }
    l += d;
  }
  return pts[pts.length - 1];
};

const WORDS: readonly Word[] = [0, 1, 2, 3].flatMap((i) =>
  scriptLine(40 + i, 1450 - (i % 2) * 40, 520 + i * 18, 400 + i * 160),
);
const WORD_LENS = WORDS.map((w) => polyLen(w.pts));
const TOTAL_LEN = WORD_LENS.reduce((a, b) => a + b, 0);

/** A hand holding a reed pen, nib at (0, 0); a silhouette unless coloured. */
const PenHand: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly skin?: string;
  readonly sleeve?: string;
}> = ({ x, y, s = 1, skin, sleeve }) => {
  const dark = "#2b2442";
  const k = skin ?? dark;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      filter={skin ? "url(#lift2)" : "url(#rim)"}
    >
      <path
        d={`M 120 -92 L 680 30 L 680 340 L 110 -2 Z`}
        fill={sleeve ?? dark}
      />
      <ellipse
        cx={108}
        cy={-52}
        rx={56}
        ry={46}
        fill={k}
        transform="rotate(-20 108 -52)"
      />
      <path
        d="M 0 0 L 128 -222"
        stroke="#c69a5c"
        strokeWidth={8}
        strokeLinecap="round"
      />
      <path d="M -2 4 L 6 -12 L 12 -8 Z" fill="#2a1d14" />
      <line
        x1={70}
        y1={-12}
        x2={28}
        y2={-14}
        stroke={k}
        strokeWidth={20}
        strokeLinecap="round"
      />
      <line
        x1={78}
        y1={-34}
        x2={22}
        y2={-24}
        stroke={k}
        strokeWidth={22}
        strokeLinecap="round"
      />
      <line
        x1={74}
        y1={-78}
        x2={22}
        y2={-36}
        stroke={k}
        strokeWidth={22}
        strokeLinecap="round"
      />
    </g>
  );
};

/** Ink appearing line by line under the pen, right to left; `p` 0..1. */
/** The word being written when `p` of the writing is done, and the pen. */
const writingAt = (p: number) => {
  let left = p * TOTAL_LEN;
  let cur = WORDS.length - 1;
  for (let i = 0; i < WORDS.length; i++) {
    if (left <= WORD_LENS[i]) {
      cur = i;
      break;
    }
    left -= WORD_LENS[i];
  }
  const q = Math.min(1, left / WORD_LENS[cur]);
  return { cur, q, tip: pointAt(WORDS[cur].pts, q) };
};

/** Where the pen tip is when `p` of the writing is done. */
export const penTip = (p: number): Pt => writingAt(p).tip;

export const WritingCloseup: React.FC<{ readonly p: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { cur, q, tip } = writingAt(p);
  const bob = Math.sin(frame / 3) * 2;
  return (
    <>
      <Layer depth={0.9}>
        <rect x={-600} y={-500} width={3120} height={2100} fill="#5a3b26" />
        {Array.from({ length: 14 }, (_, i) => (
          <path
            key={i}
            d={`M -600 ${-100 + i * 90} C 300 ${-80 + i * 90} 1200 ${-120 + i * 90} 2520 ${-90 + i * 90}`}
            stroke="#4d3220"
            strokeWidth={5}
            fill="none"
          />
        ))}
      </Layer>
      <Layer depth={1}>
        <Paper
          d="M 380 240 L 1580 200 L 1620 1000 L 340 1040 Z"
          fill="#f2e6c8"
          lift={2}
        />
        <path
          d="M 380 240 L 1580 200 L 1620 1000 L 340 1040 Z"
          fill="url(#shadeV)"
        />
        <circle
          cx={1500}
          cy={260}
          r={600}
          fill="url(#lampGlow)"
          opacity={0.45}
        />
        {WORDS.map((w, i) => {
          const shown = i < cur ? 1 : i === cur ? q : 0;
          if (shown <= 0) {
            return null;
          }
          const len = WORD_LENS[i];
          return (
            <g key={i}>
              <path
                d={smooth(w.pts)}
                stroke="#2e1e12"
                strokeWidth={8}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${len * shown} ${len * 2}`}
              />
              {shown >= 1
                ? w.dots.map(([dx, dy], k) => (
                    <path
                      key={k}
                      d={`M ${dx} ${dy - 7} L ${dx + 7} ${dy} L ${dx} ${dy + 7} L ${dx - 7} ${dy} Z`}
                      fill="#2e1e12"
                    />
                  ))
                : null}
            </g>
          );
        })}
        <PenHand x={tip[0]} y={tip[1] + bob} />
      </Layer>
    </>
  );
};

/** One letter (alif) written by a small hand, with lamplight on the page. */
export const AlifCloseup: React.FC<{ readonly p: number }> = ({ p }) => {
  const frame = useCurrentFrame();
  const top: Pt = [985, 300];
  const bottom: Pt = [955, 760];
  const tip: Pt = [mix(top[0], bottom[0], p), mix(top[1], bottom[1], p)];
  const flick = 0.92 + Math.sin(frame / 2.4) * 0.05;
  return (
    <>
      <Layer depth={0.9}>
        <rect x={-600} y={-500} width={3120} height={2100} fill="#5a3b26" />
      </Layer>
      <Layer depth={1}>
        <Paper
          d="M 460 180 L 1460 160 L 1500 960 L 420 990 Z"
          fill="#f2e6c8"
          lift={2}
        />
        <circle
          cx={1300}
          cy={330}
          r={520}
          fill="url(#lampGlow)"
          opacity={0.55 * flick}
        />
        <path
          d={`M ${top[0]} ${top[1]} L ${tip[0]} ${tip[1]}`}
          stroke="#2e1e12"
          strokeWidth={26}
          strokeLinecap="round"
        />
        <PenHand
          x={tip[0]}
          y={tip[1]}
          s={0.8}
          skin="#c89068"
          sleeve="#6f8fb4"
        />
      </Layer>
    </>
  );
};

/* ================================================================ the heavens */

/** Night clouds stacked up a tall sky, for the ascent. */
export const CloudBank: React.FC<{
  readonly y0: number;
  readonly y1: number;
  readonly n?: number;
  readonly seed?: number;
  readonly color: string;
  readonly s?: number;
}> = ({ y0, y1, n = 10, seed = 1, color, s = 1 }) => {
  const r = rng(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const cx = -300 + r() * 2500;
        const cy = mix(y0, y1, (i + r() * 0.8) / n);
        const w = (260 + r() * 260) * s;
        const puffs = Array.from({ length: 6 }, (_k, k) => [
          cx + (k - 2.5) * w * 0.18,
          cy - Math.sin(((k + 0.5) / 6) * Math.PI) * w * 0.14,
          w * (0.12 + r() * 0.07),
        ]);
        return (
          <Lift key={i} level={2}>
            {puffs.map(([px, py, pr], k) => (
              <circle key={k} cx={px} cy={py} r={pr} fill={color} />
            ))}
            <rect
              x={cx - w * 0.55}
              y={cy - w * 0.04}
              width={w * 1.1}
              height={w * 0.1}
              rx={w * 0.05}
              fill={color}
            />
          </Lift>
        );
      })}
    </>
  );
};

/**
 * A gate of the heaven: a pointed arch of gold paper whose two doors swing
 * open (`open` 0..1) on light. Centred on (0, 0), about 900 px tall at s = 1.
 */
export const Gate: React.FC<{
  readonly open: number;
  readonly label: string;
  readonly seed?: number;
}> = ({ open, label, seed = 1 }) => {
  const r = rng(seed);
  const tones = ["#e2b354", "#d9a441", "#e8c06a"];
  const frame = tones[Math.floor(r() * 3)];
  const arch =
    "M -300 420 L -300 -160 C -300 -330 -120 -420 0 -470 C 120 -420 300 -330 300 -160 L 300 420 Z";
  const leaf = (side: -1 | 1) => {
    const sx = 1 - open * 0.92;
    return (
      <g transform={`translate(${side * 300} 0) scale(${sx} 1)`}>
        <path
          d={
            side < 0
              ? "M 0 420 L 0 -160 C 0 -330 180 -420 300 -470 L 300 420 Z"
              : "M 0 420 L 0 -160 C 0 -330 -180 -420 -300 -470 L -300 420 Z"
          }
          fill={open > 0.5 ? "#d7a74c" : "#f0cf86"}
          stroke="#b98a35"
          strokeWidth={6}
        />
        {[-260, -60, 140, 330].map((yy, i) => (
          <path
            key={i}
            d={starPath(side * -150, yy, 46)}
            fill="#c48f3a"
            opacity={0.8}
          />
        ))}
      </g>
    );
  };
  return (
    <g>
      {/* light behind the doors */}
      <path
        d={arch}
        fill="#fff6dc"
        opacity={Math.min(1, open * 4) * (1 - open) * 1.2}
      />
      <circle cx={0} cy={0} r={340} fill="url(#holy)" opacity={open * 0.6} />
      <g filter="url(#lift2)">
        {leaf(-1)}
        {leaf(1)}
      </g>
      {/* frame */}
      <g filter="url(#lift3)">
        <path
          d="M -400 480 L -400 -170 C -400 -400 -150 -520 0 -580 C 150 -520 400 -400 400 -170 L 400 480 L 300 480 L 300 -160 C 300 -330 120 -420 0 -470 C -120 -420 -300 -330 -300 -160 L -300 480 Z"
          fill={frame}
        />
        <path d="M -440 480 L 440 480 L 440 540 L -440 540 Z" fill="#b98a35" />
        <path d={starPath(0, -520, 34)} fill="#fff3c8" />
      </g>
      <g transform="translate(0 590)">
        <rect x={-190} y={-34} width={380} height={64} rx={10} fill="#f6e8c6" />
        <text
          x={0}
          y={12}
          textAnchor="middle"
          fontFamily="Fredoka"
          fontWeight={600}
          fontSize={38}
          fill="#5b3a7a"
        >
          {label}
        </text>
      </g>
    </g>
  );
};

/* ================================================================ the fourth heaven */

const LightTree: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly seed?: number;
}> = ({ x, y, s = 1, seed = 1 }) => {
  const frame = useCurrentFrame();
  const r = rng(seed);
  const blobs = Array.from({ length: 7 }, () => [
    (r() - 0.5) * 220,
    -260 - r() * 190,
    60 + r() * 50,
    r() * 6,
  ]);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-330} r={300} fill="url(#holy)" opacity={0.35} />
      <Lift level={2}>
        <path
          d="M -14 0 C -10 -90 -30 -180 -60 -260 L -44 -266 C -16 -200 -2 -150 4 -120 C 14 -170 40 -220 70 -250 L 82 -240 C 50 -200 22 -120 16 0 Z"
          fill="#f1dfb0"
        />
        {blobs.map(([bx, by, br, ph], i) => (
          <circle
            key={i}
            cx={bx}
            cy={by + Math.sin(frame / 30 + ph) * 4}
            r={br}
            fill={i % 2 ? "#fff3cf" : "#ffe6a6"}
          />
        ))}
      </Lift>
    </g>
  );
};

const LightFlower: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color: string;
  readonly seed?: number;
}> = ({ x, y, s = 1, color, seed = 0 }) => {
  const frame = useCurrentFrame();
  const sw = Math.sin(frame / 25 + seed) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${sw})`}>
      <path
        d="M -2 0 C -4 -20 2 -40 0 -60 L 4 -60 C 6 -40 2 -20 3 0 Z"
        fill="#cfe3b0"
      />
      <g transform="translate(1 -64)">
        <circle r={30} fill={color} opacity={0.25} />
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse
            key={a}
            cx={0}
            cy={-13}
            rx={9}
            ry={14}
            fill={color}
            transform={`rotate(${a})`}
          />
        ))}
        <circle r={7} fill="#fff8e0" />
      </g>
    </g>
  );
};

/** The garden of light in the fourth heaven. The open gate is at (960, 600). */
export const HeavenGarden: React.FC<{
  readonly children?: React.ReactNode;
  readonly gateLight?: number;
}> = ({ children, gateLight = 0 }) => {
  const frame = useCurrentFrame();
  const r = rng(31);
  const flowers = Array.from({ length: 26 }, () => ({
    x: -200 + r() * 2320,
    y: 900 + r() * 120,
    s: 0.7 + r() * 0.7,
    c: ["#ffe9a8", "#f7d0ff", "#d6e9ff", "#fff3d6"][Math.floor(r() * 4)],
  }));
  return (
    <>
      <Layer depth={0}>
        <defs>
          <linearGradient id="heavenSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#40397e" />
            <stop offset="0.5" stopColor="#a58fd0" />
            <stop offset="1" stopColor="#f8dea4" />
          </linearGradient>
        </defs>
        <rect
          x={-800}
          y={-600}
          width={3520}
          height={2200}
          fill="url(#heavenSky)"
        />
        <Stars y0={-500} y1={300} n={50} seed={17} opacity={0.7} />
        {/* Soft rays from above */}
        <g
          opacity={0.35}
          transform={`rotate(${Math.sin(frame / 90) * 3} 960 -200)`}
        >
          {[-50, -28, -8, 12, 34, 54].map((a, i) => (
            <path
              key={i}
              d="M 940 -200 L 980 -200 L 1080 1300 L 840 1300 Z"
              fill="url(#shaft)"
              transform={`rotate(${a} 960 -200)`}
            />
          ))}
        </g>
      </Layer>
      <Layer depth={0.3}>
        <CloudBank y0={520} y1={760} n={7} seed={5} color="#f2e4ff" s={1.4} />
      </Layer>
      <Layer depth={0.5}>
        {/* the open gate, where the angel's light is */}
        <g transform="translate(960 610) scale(0.42)">
          <Gate open={1} label="Langit keempat" seed={4} />
        </g>
        <circle
          cx={960}
          cy={560}
          r={200}
          fill="url(#holy)"
          opacity={0.35 + gateLight * 0.6}
        />
        <LightTree x={300} y={820} s={0.8} seed={2} />
        <LightTree x={1650} y={820} s={0.9} seed={3} />
      </Layer>
      <Layer depth={0.75}>
        <Paper
          d={ridge(
            -500,
            2420,
            830,
            41,
            [
              [18, 700],
              [8, 240],
            ],
            1400,
          )}
          fill="#efe1ff"
          lift={2}
        />
        <LightTree x={40} y={880} s={1.1} seed={6} />
        <LightTree x={1900} y={890} s={1.15} seed={7} />
      </Layer>
      <Layer depth={1}>
        <Paper
          d={ridge(
            -500,
            2420,
            900,
            43,
            [
              [14, 600],
              [6, 200],
            ],
            1500,
          )}
          fill="#fbf1ff"
          lift={2}
        />
        {flowers.map((f, i) => (
          <LightFlower key={i} x={f.x} y={f.y} s={f.s} color={f.c} seed={i} />
        ))}
        {children}
        <Motes x0={-200} x1={2120} y0={-100} y1={1100} n={46} seed={8} />
      </Layer>
    </>
  );
};
