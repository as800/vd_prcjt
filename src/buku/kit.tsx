import React, { useId } from "react";
import { loop01, noise, pop, rand } from "./anim";
import { CameraG } from "./camera";
import type { SceneProps } from "./types";

/*
 * Drawing kit shared by the picture books: the spread size, the SVG frame with the camera,
 * skies, speech bubbles, sparkles, ripples, and a few pieces of nature (clouds, sun, flowers...).
 */

/** Unique, CSS-safe id prefix: each spread is drawn several times at once. */
export const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, "");

export type Mood = "happy" | "sad" | "surprised" | "squint" | "sleepy";
export type Gaze = { readonly x: number; readonly y: number };

/** An open, talking mouth: `open` 0..1 from the narrator's voice. */
export const TalkMouth: React.FC<{
  readonly cx: number;
  readonly cy: number;
  readonly open: number;
  readonly w?: number;
}> = ({ cx, cy, open, w = 7 }) => (
  <g>
    <ellipse cx={cx} cy={cy} rx={w + 2 * open} ry={1.5 + 7.5 * open} fill="#7a3434" stroke="#5a2a2a" strokeWidth={1.5} />
    {open > 0.35 ? <ellipse cx={cx} cy={cy + 4 * open} rx={w * 0.6} ry={2.5 * open} fill="#e88a8a" /> : null}
  </g>
);

export const SPREAD_W = 1600;
export const SPREAD_H = 620;

/** Mouth opening while the narrator reads words [from, to) as this character's line. */
export const talking = (p: SceneProps, from: number, to: number) =>
  p.f >= p.cue(from) && p.f < p.cue(to) ? p.voice(p.f) : 0;

/** A quick jump: 0 → up → 0 over `len` frames from `start`, with squash before and after. */
export const jump = (f: number, start: number, height: number, len = 16) => {
  const k = (f - start) / len;
  if (k < -0.3 || k > 1.3) return { lift: 0, squash: 1 };
  if (k < 0) return { lift: 0, squash: 1 - 0.12 * Math.sin((Math.PI * (k + 0.3)) / 0.3) };
  if (k > 1) return { lift: 0, squash: 1 - 0.14 * Math.sin((Math.PI * (k - 1)) / 0.3) };
  return { lift: height * 4 * k * (1 - k), squash: 1 + 0.1 * Math.abs(1 - 2 * k) };
};

export const Svg: React.FC<{ readonly children: React.ReactNode; readonly w?: number }> = ({
  children,
  w = SPREAD_W,
}) => (
  <svg
    viewBox={`0 0 ${w} ${SPREAD_H}`}
    width="100%"
    height="100%"
    preserveAspectRatio="xMidYMid slice"
    style={{ position: "absolute", inset: 0, display: "block" }}
  >
    <CameraG>{children}</CameraG>
  </svg>
);

export const Sky: React.FC<{ readonly stops: readonly string[]; readonly w?: number }> = ({
  stops,
  w = SPREAD_W,
}) => {
  const id = useUid();
  return (
    <>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        {stops.map((c, i) => (
          <stop key={c + i} offset={i / (stops.length - 1)} stopColor={c} />
        ))}
      </linearGradient>
      <rect x={-100} y={-100} width={w + 200} height={SPREAD_H + 200} fill={`url(#${id}-sky)`} />
    </>
  );
};

/** Ripples that grow and fade on the water. */
export const Ripples: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly offset?: number;
  readonly color?: string;
}> = ({ x, y, f, offset = 0, color = "rgba(255,255,255,0.7)" }) => (
  <g>
    {[0, 0.5].map((o) => {
      const p = loop01(f, 110, offset + o * 110);
      const e = 1 - (1 - p) ** 2;
      return (
        <ellipse key={o} cx={x} cy={y} rx={10 + e * 70} ry={3 + e * 14} fill="none" stroke={color} strokeWidth={2.5 * (1 - p) + 0.5} opacity={(1 - p) * 0.9} />
      );
    })}
  </g>
);

export const Twinkles: React.FC<{
  readonly f: number;
  readonly n: number;
  readonly area: readonly [number, number, number, number];
  readonly seed?: number;
  readonly color?: string;
  readonly size?: number;
}> = ({ f, n, area, seed = 0, color = "#fff7cf", size = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = area[0] + rand(seed + i * 3.1) * (area[2] - area[0]);
      const y = area[1] + rand(seed + i * 7.7) * (area[3] - area[1]);
      const r = (1.5 + rand(seed + i * 1.3) * 2.5) * size;
      const tw = 0.5 + 0.5 * Math.sin(f / (9 + (i % 5) * 3) + i * 2.1);
      const o = 0.35 + 0.65 * tw ** 2;
      return (
        <g key={i} transform={`translate(${x} ${y}) scale(${0.7 + 0.5 * tw}) rotate(${f * 0.6 + i * 20})`} opacity={o}>
          <circle r={r} fill={color} />
          {r > 3 ? (
            <path d={`M 0 ${-r * 3} L ${r * 0.5} 0 L 0 ${r * 3} L ${-r * 0.5} 0 Z M ${-r * 3} 0 L 0 ${r * 0.5} L ${r * 3} 0 L 0 ${-r * 0.5} Z`} fill={color} />
          ) : null}
        </g>
      );
    })}
  </g>
);

/** Wind streaks blowing left to right, curling at the end. */
export const WindLines: React.FC<{ readonly f: number; readonly strength: number }> = ({ f, strength }) => (
  <g opacity={strength} fill="none" stroke="rgba(255,255,255,0.85)" strokeLinecap="round">
    {Array.from({ length: 9 }, (_, i) => {
      const y = 70 + i * 52 + 20 * Math.sin(i * 2.3) + 10 * Math.sin(f / 12 + i);
      const x = driftX(i * 230, f, 26 + (i % 3) * 8, 2000) - 200;
      const curl = 18 + 8 * Math.sin(f / 6 + i);
      return (
        <path key={i} d={`M ${x} ${y} q 60 -18 120 0 t 120 0 q 30 -4 34 ${-curl} q 0 -18 -18 -14`} strokeWidth={4 - (i % 3)} />
      );
    })}
  </g>
);

/** Speech bubble that pops in with a springy overshoot. */
export const Bubble: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly show: number;
  readonly hide: number;
  readonly text: string;
  readonly color: string;
  readonly w?: number;
  /** Which way the tail points (towards the speaker below). */
  readonly tail?: "right" | "left";
}> = ({ x, y, f, show, hide, text, color, w = 156, tail = "right" }) => {
  const inP = pop(f, show, 180, 10);
  const out = 1 - Math.max(0, Math.min(1, (f - hide) / 8));
  const s = inP * out;
  if (s <= 0.001) return null;
  const hw = w / 2;
  return (
    <g transform={`translate(${x} ${y + 3 * Math.sin(f / 9)}) scale(${s}) rotate(${2 * Math.sin(f / 7)})`} opacity={Math.min(1, s * 1.5)}>
      <path
        transform={tail === "left" ? "scale(-1 1)" : undefined}
        d={`M ${-hw} -40 Q ${-hw} -64 ${-hw + 24} -64 L ${hw - 24} -64 Q ${hw} -64 ${hw} -40 L ${hw} -8 Q ${hw} 16 ${hw - 24} 16 L 30 16 L 52 44 L 8 16 L ${-hw + 24} 16 Q ${-hw} 16 ${-hw} -8 Z`}
        fill="#fffdf5"
        stroke="#5a4a3a"
        strokeWidth={3}
      />
      <text x={0} y={-15} textAnchor="middle" fontFamily="Fredoka" fontWeight={700} fontSize={30} fill={color}>
        {text}
      </text>
    </g>
  );
};

// ---------------------------------------------------------------- nature

export const Cloud: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color?: string;
  readonly shade?: string;
  readonly opacity?: number;
}> = ({ x, y, s = 1, color = "#ffffff", shade = "#e3eef2", opacity = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
    <ellipse cx={0} cy={14} rx={92} ry={22} fill={shade} />
    <circle cx={-48} cy={2} r={30} fill={color} />
    <circle cx={-8} cy={-16} r={42} fill={color} />
    <circle cx={38} cy={-2} r={32} fill={color} />
    <ellipse cx={0} cy={10} rx={88} ry={20} fill={color} />
  </g>
);

/** Clouds drifting to the right, wrapping around a strip of the given width. */
export const driftX = (base: number, f: number, speed: number, width = 1900) =>
  ((((base + f * speed + 150) % width) + width) % width) - 150;

/** Breeze that travels across the picture from left to right, in gusts. */
export const breeze = (f: number, x: number, seed: number) =>
  Math.sin(f / 16 - x / 130 + seed * 0.4) * (0.65 + 0.35 * noise(f - x / 6, 2));

export const Tuft: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
  readonly wind?: number;
  readonly seed?: number;
}> = ({ x, y, f, s = 1, color = "#5f9e4b", wind = 0, seed = 0 }) => {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-12, -4, 4, 12].map((bx, i) => {
        const h = 26 + ((i * 7 + seed * 3) % 12);
        const sway = 6 * breeze(f - i * 1.5, x + bx, seed) + wind * (16 + 7 * Math.sin(f / 3 + seed + i));
        const tip = bx * 0.6 + sway * (0.8 + i * 0.1);
        return (
          <path
            key={bx}
            d={`M ${bx - 4} 0 Q ${bx + tip * 0.3} ${-h * 0.6} ${bx + tip} ${-h} Q ${bx + tip * 0.3 + 2} ${-h * 0.55} ${bx + 4} 0 Z`}
            fill={color}
          />
        );
      })}
    </g>
  );
};

export const Flower: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
  readonly seed?: number;
  readonly wind?: number;
}> = ({ x, y, f, s = 1, color = "#f5a3b5", seed = 0, wind = 0 }) => {
  const a = 7 * breeze(f, x, seed) + wind * (18 + 7 * Math.sin(f / 4 + seed));
  const nod = 6 * breeze(f - 4, x, seed);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${a})`}>
      <path d="M 0 0 Q -3 -20 0 -40" stroke="#5c9a45" strokeWidth={3.5} fill="none" />
      <ellipse cx={-8} cy={-18} rx={8} ry={4} fill="#6aa84f" transform="rotate(-30 -8 -18)" />
      <g transform={`rotate(${nod} 0 -40)`}>
        {[0, 72, 144, 216, 288].map((d) => (
          <ellipse key={d} cx={0} cy={-49} rx={6} ry={9} fill={color} transform={`rotate(${d} 0 -40)`} />
        ))}
        <circle cx={0} cy={-40} r={5.5} fill="#ffd166" />
      </g>
    </g>
  );
};

export const Butterfly: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
}> = ({ x, y, f, s = 1, color = "#ffb84d" }) => {
  const beat = Math.sin(f * 0.55);
  const k = 0.2 + 0.8 * Math.abs(beat);
  return (
    <g transform={`translate(${x} ${y - 3 * beat}) scale(${s}) rotate(${10 * noise(f * 3, 1)})`}>
      <g transform={`scale(${k} 1)`}>
        <ellipse cx={-10} cy={-6} rx={11} ry={9} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
        <ellipse cx={10} cy={-6} rx={11} ry={9} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
        <ellipse cx={-7} cy={7} rx={7} ry={6} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
        <ellipse cx={7} cy={7} rx={7} ry={6} fill={color} stroke="#7a4a1a" strokeWidth={1.5} />
      </g>
      <path d="M 0 -10 L 0 12" stroke="#4a3018" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
};

/** A butterfly's wandering flight around a point. */
export const flutter = (f: number, seed: number, rx = 60, ry = 30) => ({
  x: rx * noise(f * 2.2, seed) + 0.3 * rx * Math.sin(f * 0.09 + seed),
  y: ry * noise(f * 2.6, seed + 4) + 6 * Math.sin(f * 0.5 + seed),
});

export const Sun: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly r?: number;
  readonly color?: string;
  readonly glow?: string;
}> = ({ x, y, f, r = 50, color = "#ffe08a", glow = "rgba(255,226,140,0.45)" }) => {
  const id = useUid();
  const pulse = 1 + 0.04 * Math.sin(f / 22);
  return (
    <g transform={`translate(${x} ${y})`}>
      <radialGradient id={`${id}-g`}>
        <stop offset="0.3" stopColor={glow} />
        <stop offset="1" stopColor="rgba(255,240,200,0)" />
      </radialGradient>
      <circle r={r * 3.2 * pulse} fill={`url(#${id}-g)`} />
      <g transform={`rotate(${f * 0.25})`} opacity={0.5}>
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M ${-6} ${-r - 14} L 0 ${-r - 40 - (i % 2) * 14 - 6 * Math.sin(f / 10 + i)} L 6 ${-r - 14} Z`} fill={color} transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <circle r={r} fill={color} />
      <circle r={r * 0.78} fill="rgba(255,255,255,0.25)" />
    </g>
  );
};

/** A small bird silhouette flapping (distant flock). */
export const FarBird: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly color?: string;
}> = ({ x, y, f, s = 1, color = "#4a4a5a" }) => {
  const w = 8 * Math.sin(f * 0.5 + 0.5 * Math.sin(f * 0.5));
  return (
    <path
      transform={`translate(${x} ${y + 2 * Math.cos(f * 0.5)}) scale(${s})`}
      d={`M -14 ${-w} Q -7 ${-4 - w * 0.4} 0 2 Q 7 ${-4 - w * 0.4} 14 ${-w}`}
      stroke={color}
      strokeWidth={3}
      fill="none"
      strokeLinecap="round"
    />
  );
};
