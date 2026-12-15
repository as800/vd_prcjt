import React from "react";
import { Paper, Tint, rand, useTint } from "../Prometheus/paper";

/* Palettes: dry stone and earth for the pass, Spartan red and bronze, Persian indigo and
   saffron, gold for Leonidas's last moments, and cold night. */
export const DRY = {
  skyHigh: "#e6c68a",
  skyLow: "#f2ddb0",
  haze: "#ead1a0",
  sand: "#d7b57d",
  sandDark: "#b8915a",
  stone: "#a98b66",
  stoneLight: "#c9ab84",
  stoneDark: "#7b634a",
  rock: "#5f4c3a",
  umber: "#3e3024",
  silhouette: "#1d140d",
  sea: "#3f6f7d",
  seaLight: "#6c9a9c",
  seaDark: "#2b4d5a",
  foam: "#ece4cf",
};

export const SPARTA = {
  red: "#a8301e",
  redDark: "#76200f",
  bronze: "#c18b3b",
  bronzeLight: "#e2b45c",
  bronzeDark: "#87571f",
  skin: "#c27a4b",
  skinShade: "#9d5c36",
  hair: "#2b1a10",
  wood: "#6e4a2c",
  leather: "#94653a",
  crest: "#b3261c",
  crestDark: "#5c150d",
  linen: "#d9c9a3",
};

export const PERSIA = {
  indigo: "#3b3f6e",
  indigoDark: "#262850",
  saffron: "#c98a2b",
  crimson: "#8e2a3a",
  cream: "#e8d9b0",
  wicker: "#a88a52",
  gold: "#d9a843",
};

export const NIGHT = {
  sky: "#141a2c",
  skyHigh: "#1f2844",
  hill: "#262a3a",
  hillDark: "#191c28",
  moon: "#efe6c8",
};

/** One piece of paper. Inside a silhouette it is a flat shape, so the silhouette group can
 *  carry a single paper filter (cleaner edges and much faster to render). */
export const Piece: React.FC<{
  readonly d: string;
  readonly fill: string;
  readonly kind?: "cut" | "torn" | "flat" | "none";
  readonly seed?: number;
  readonly jitter?: number;
  readonly opacity?: number;
}> = (props) => {
  const tint = useTint();
  if (tint) return <path d={props.d} fill={tint} opacity={props.opacity} />;
  return <Paper {...props} />;
};

/** Shadow play: everything inside becomes one dark paper silhouette. */
export const Silhouette: React.FC<{
  readonly color?: string;
  readonly kind?: "cut" | "none";
  readonly opacity?: number;
  readonly children: React.ReactNode;
}> = ({ color = DRY.silhouette, kind = "cut", opacity = 1, children }) => (
  <Tint color={color}>
    <g filter={kind === "cut" ? "url(#cut)" : undefined} opacity={opacity}>
      {children}
    </g>
  </Tint>
);

/** A mountain ridge with jagged peaks from `left` to `right`, filled down to `bottom`. */
export const ridge = (
  y: number,
  height: number,
  peaks: number,
  seed: number,
  bottom = 2600,
  left = -400,
  right = 1480,
) => {
  const pts: string[] = [];
  const n = peaks * 2;
  for (let i = 0; i <= n; i++) {
    const x = left + ((right - left) * i) / n + (rand(seed + i * 3) - 0.5) * ((right - left) / n) * 0.6;
    const isPeak = i % 2 === 1;
    const h = isPeak ? height * (0.55 + rand(seed + i) * 0.45) : height * (0.05 + rand(seed + i * 7) * 0.2);
    pts.push(`${x.toFixed(1)} ${(y - h).toFixed(1)}`);
    if (isPeak) {
      // a small shoulder on the way down
      const sx = x + ((right - left) / n) * 0.35;
      pts.push(`${sx.toFixed(1)} ${(y - h * (0.65 + rand(seed + i * 5) * 0.15)).toFixed(1)}`);
    }
  }
  return `M ${left} ${bottom} L ${left} ${y} L ${pts.join(" L ")} L ${right} ${y} L ${right} ${bottom} Z`;
};

/** Specks of dust drifting with the wind, in a box. */
export const Dust: React.FC<{
  readonly t: number;
  readonly count?: number;
  readonly x0?: number;
  readonly x1?: number;
  readonly y0?: number;
  readonly y1?: number;
  readonly speed?: number;
  readonly color?: string;
  readonly opacity?: number;
  readonly seed?: number;
}> = ({ t, count = 40, x0 = -100, x1 = 1180, y0 = 0, y1 = 1920, speed = 120, color = "#e9d4a8", opacity = 0.7, seed = 1 }) => {
  const w = x1 - x0;
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const s = 0.6 + rand(seed + i) * 0.8;
        const x = x0 + ((((rand(seed + i * 3) * w + t * speed * s) % w) + w) % w);
        const y = y0 + rand(seed + i * 7) * (y1 - y0) + Math.sin(t * 1.3 + i) * 14;
        const r = 2 + rand(seed + i * 11) * 4;
        return <ellipse key={i} cx={x} cy={y} rx={r * 1.8} ry={r} fill={color} opacity={0.4 + rand(seed + i * 13) * 0.6} />;
      })}
    </g>
  );
};
