import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { EARTH, Glow, OLYMPUS, Paper, ellipse, rand } from "./paper";

/* All pieces are drawn with the origin at their base; place them with <g transform>. */

const flamePath = (w: number, h: number, sway: number) => {
  const tx = sway * w * 0.35;
  return [
    `M 0 0`,
    `C ${-w * 0.62} 0 ${-w * 0.62} ${-h * 0.36} ${-w * 0.32} ${-h * 0.6}`,
    `C ${-w * 0.14} ${-h * 0.76} ${tx - w * 0.14} ${-h * 0.86} ${tx} ${-h}`,
    `C ${tx + w * 0.1} ${-h * 0.82} ${w * 0.36} ${-h * 0.72} ${w * 0.38} ${-h * 0.5}`,
    `C ${w * 0.58} ${-h * 0.3} ${w * 0.62} 0 0 0 Z`,
  ].join(" ");
};

const PALETTES = {
  warm: [EARTH.ember, EARTH.flame, EARTH.flameCore],
  gold: ["#e58f2c", OLYMPUS.goldLight, "#fff4cf"],
} as const;

/**
 * Layered paper flame. It flickers in stop-motion: a new cut every 3 frames.
 * `size` is the outer flame height in px; `intensity` 0..1 grows it from nothing.
 */
export const Flame: React.FC<{
  readonly size?: number;
  readonly seed?: number;
  readonly intensity?: number;
  readonly palette?: "warm" | "gold";
  readonly glow?: number;
}> = ({ size = 120, seed = 1, intensity = 1, palette = "warm", glow = 1 }) => {
  const frame = useCurrentFrame();
  if (intensity <= 0.01) return null;
  const k = Math.floor(frame / 3);
  const r = (n: number) => rand(seed * 17.3 + k * 3.1 + n);
  const h = size * intensity * (0.92 + 0.16 * r(1));
  const w = h * 0.62;
  const [outer, mid, core] = PALETTES[palette];
  return (
    <g>
      {glow > 0 ? (
        <Glow
          x={0}
          y={-h * 0.45}
          r={h * 1.9}
          color={palette === "gold" ? "gold" : "warm"}
          opacity={glow * (0.75 + 0.25 * r(9))}
        />
      ) : null}
      {/* side tongues */}
      <g transform={`translate(${-w * 0.28} 0) rotate(${-14 - 8 * r(2)})`}>
        <Paper
          d={flamePath(w * 0.5, h * (0.55 + 0.15 * r(3)), r(4) - 0.5)}
          fill={outer}
          jitter={0}
          seed={seed}
        />
      </g>
      <g transform={`translate(${w * 0.26} 0) rotate(${12 + 8 * r(5)})`}>
        <Paper
          d={flamePath(w * 0.45, h * (0.5 + 0.15 * r(6)), r(7) - 0.5)}
          fill={outer}
          jitter={0}
          seed={seed + 1}
        />
      </g>
      <Paper
        d={flamePath(w, h, (r(8) - 0.5) * 1.6)}
        fill={outer}
        jitter={0}
        seed={seed + 2}
      />
      <Paper
        d={flamePath(w * 0.68, h * (0.7 + 0.08 * r(10)), (r(11) - 0.5) * 1.4)}
        fill={mid}
        jitter={0}
        seed={seed + 3}
      />
      <Paper
        d={flamePath(w * 0.38, h * (0.4 + 0.08 * r(12)), (r(13) - 0.5) * 1.2)}
        fill={core}
        kind="flat"
        jitter={0}
        seed={seed + 4}
      />
    </g>
  );
};

/**
 * Small paper embers. Rising by default; with `fall` they drift down instead.
 * `speed` scales the motion, so 0.25 gives slow motion.
 */
export const Embers: React.FC<{
  readonly count?: number;
  readonly spread?: number;
  readonly height?: number;
  readonly seed?: number;
  readonly speed?: number;
  readonly fall?: boolean;
  readonly size?: number;
  readonly palette?: "warm" | "gold" | "snow";
}> = ({
  count = 14,
  spread = 80,
  height = 320,
  seed = 1,
  speed = 1,
  fall = false,
  size = 7,
  palette = "warm",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const colors =
    palette === "gold"
      ? [OLYMPUS.goldLight, "#fff4cf", "#e58f2c"]
      : palette === "snow"
        ? ["#eef2f7", "#d3dbe6", "#ffffff"]
        : [EARTH.flameCore, EARTH.flame, EARTH.ember];
  return (
    <g>
      {new Array(count).fill(0).map((_, i) => {
        const life = (1.4 + rand(seed + i * 3.3) * 1.4) * fps;
        const offset = rand(seed + i * 7.7) * life;
        const t = ((frame * speed + offset) % life) / life;
        const x =
          (rand(seed + i * 1.9) - 0.5) * spread +
          Math.sin(t * 6 + i) * 18 * (0.5 + rand(seed + i)) * (fall ? 2 : 1);
        const y = (fall ? 1 : -1) * t * height;
        const s = size * (0.6 + rand(seed + i * 2.2) * 0.8) * (1 - t * 0.6);
        return (
          <path
            key={i}
            d={`M ${x} ${y - s} L ${x + s * 0.7} ${y} L ${x} ${y + s} L ${x - s * 0.7} ${y} Z`}
            fill={colors[i % 3]}
            opacity={Math.min(1, (1 - t) * 1.6) * (t < 0.08 ? t / 0.08 : 1)}
          />
        );
      })}
    </g>
  );
};

/** Golden brazier of the eternal fire on Olympus. Origin at its feet. */
export const Brazier: React.FC<{
  readonly flame?: number;
  readonly seed?: number;
}> = ({ flame = 1, seed = 40 }) => (
  <g>
    <Paper
      d="M -70 0 L -20 -150 L -6 -150 L -46 0 Z"
      fill={OLYMPUS.goldDark}
      seed={seed}
    />
    <Paper
      d="M 70 0 L 20 -150 L 6 -150 L 46 0 Z"
      fill={OLYMPUS.goldDark}
      seed={seed + 1}
    />
    <Paper
      d="M -10 0 L -8 -150 L 8 -150 L 10 0 Z"
      fill={OLYMPUS.gold}
      seed={seed + 2}
    />
    <Paper
      d="M -120 -190 Q -110 -120 0 -118 Q 110 -120 120 -190 Z"
      fill={OLYMPUS.gold}
      seed={seed + 3}
    />
    <Paper
      d="M -128 -200 L 128 -200 L 122 -184 L -122 -184 Z"
      fill={OLYMPUS.goldLight}
      seed={seed + 4}
    />
    <Paper
      d={ellipse(0, -150, 22, 10)}
      fill={OLYMPUS.goldLight}
      seed={seed + 5}
    />
    <g transform="translate(0 -196)">
      <Flame size={210} seed={seed} palette="gold" intensity={flame} />
      <Embers
        count={10}
        spread={120}
        height={260}
        seed={seed}
        palette="gold"
      />
    </g>
  </g>
);

/**
 * A rod held at the origin (the hand), pointing `angle` degrees from straight up.
 * The flame at its tip always burns upward.
 */
const Rod: React.FC<{
  readonly length: number;
  readonly angle: number;
  readonly lit: number;
  readonly seed: number;
  readonly color: string;
  readonly node: string;
  readonly flame: number;
  readonly food?: boolean;
}> = ({ length, angle, lit, seed, color, node, flame, food }) => {
  const a = (angle * Math.PI) / 180;
  const tip = [Math.sin(a) * length, -Math.cos(a) * length];
  return (
    <g>
      <g transform={`rotate(${angle})`}>
        <Paper
          d={`M -6 30 L 6 30 L 5 ${-length} L -5 ${-length} Z`}
          fill={color}
          seed={seed}
          jitter={0}
        />
        {[0.3, 0.6, 0.85].map((f, i) => (
          <Paper
            key={i}
            d={`M -8 ${-length * f} L 8 ${-length * f} L 8 ${-length * f + 7} L -8 ${-length * f + 7} Z`}
            fill={node}
            seed={seed + i + 1}
            jitter={0}
          />
        ))}
        {food ? (
          <Paper
            d={ellipse(0, -length * 0.88, 22, 30)}
            fill="#8e3b22"
            seed={seed + 5}
          />
        ) : null}
      </g>
      <g transform={`translate(${tip[0]} ${tip[1]})`}>
        <Flame size={flame} seed={seed} intensity={lit} />
      </g>
    </g>
  );
};

/** A fennel reed (the "buluh") that Prometheus lights at the eternal fire. */
export const Reed: React.FC<{
  readonly length?: number;
  readonly angle?: number;
  readonly lit?: number;
  readonly seed?: number;
}> = ({ length = 300, angle = 0, lit = 0, seed = 60 }) => (
  <Rod
    length={length}
    angle={angle}
    lit={lit}
    seed={seed}
    color="#7d8a3a"
    node="#5d6a28"
    flame={74}
  />
);

/** A wooden stick for the humans: carries the first flame, later roasts food. */
export const Stick: React.FC<{
  readonly length?: number;
  readonly angle?: number;
  readonly lit?: number;
  readonly food?: boolean;
  readonly seed?: number;
}> = ({ length = 170, angle = 0, lit = 0, food = false, seed = 66 }) => (
  <Rod
    length={length}
    angle={angle}
    lit={lit}
    seed={seed}
    color="#6b4026"
    node="#4e2c18"
    flame={56}
    food={food}
  />
);

/** Campfire: stones, crossed logs and a flame that grows with `intensity`. */
export const Campfire: React.FC<{
  readonly intensity?: number;
  readonly size?: number;
  readonly seed?: number;
  readonly embers?: boolean;
}> = ({ intensity = 1, size = 200, seed = 80, embers = true }) => (
  <g>
    <g transform={`translate(0 -18)`}>
      <Flame size={size} seed={seed} intensity={intensity} />
      {embers && intensity > 0.5 ? (
        <Embers
          count={12}
          spread={size * 0.6}
          height={size * 1.8}
          seed={seed}
        />
      ) : null}
    </g>
    <Paper
      d="M -95 -10 L 80 -52 L 88 -32 L -88 12 Z"
      fill="#5a3520"
      seed={seed + 1}
    />
    <Paper
      d="M 95 -10 L -80 -52 L -88 -32 L 88 12 Z"
      fill="#6b4026"
      seed={seed + 2}
    />
    {[-100, -62, -22, 22, 62, 100].map((x, i) => (
      <Paper
        key={i}
        d={ellipse(x, 6 - Math.abs(x) * 0.05, 26, 17)}
        fill={i % 2 ? "#5b4a42" : "#6e5a50"}
        seed={seed + 3 + i}
      />
    ))}
  </g>
);
