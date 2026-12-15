import React from "react";
import { interpolateColors, useCurrentFrame } from "remotion";
import { limb, rrect } from "../Prometheus/characters";
import { Glow, Paper, blob, ellipse, rand, star } from "../Prometheus/paper";
import { POMEGRANATE, SPRING, UNDER, WITHER } from "./look";
import { petalsPath } from "./people";

/* Scenery of "Persephone dan Musim". Large sets (wheat, grass, flowers) are drawn as a few
   combined paths under one paper filter, which keeps them quick to render. */

type P = [number, number];
const f1 = (n: number) => n.toFixed(1);
const rot = (x: number, y: number, a: number): P => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/** Mix a spring colour towards its withered one, then (optionally) towards snow. */
export const season = (green: string, dead: string, wither: number) =>
  interpolateColors(wither, [0, 1], [green, dead]);

/* ------------------------------------------------------------------ wheat */

/** A row of wheat swaying in the wind. `wither` browns and bends it. */
export const WheatRow: React.FC<{
  readonly y: number;
  readonly x0?: number;
  readonly x1?: number;
  readonly gap?: number;
  readonly h?: number;
  readonly t: number;
  readonly wind?: number;
  readonly wither?: number;
  readonly seed?: number;
  readonly scale?: number;
}> = ({ y, x0 = -300, x1 = 1380, gap = 26, h = 190, t, wind = 1, wither = 0, seed = 1, scale = 1 }) => {
  let stalks = "";
  let ears = "";
  let earsDark = "";
  let i = 0;
  for (let x = x0; x <= x1; x += gap, i++) {
    const bx = x + (rand(seed + i) - 0.5) * gap * 0.8;
    const by = y + (rand(seed + i * 3) - 0.5) * 14 * scale;
    const hh = h * scale * (0.8 + rand(seed + i * 5) * 0.35);
    const sway = (Math.sin(t * 1.7 - bx * 0.006) * 0.12 + Math.sin(t * 3.1 + i) * 0.03) * wind;
    const a = sway + wither * (0.5 + rand(seed + i * 7) * 0.5) * (rand(seed + i * 9) > 0.5 ? 1 : -1);
    const tip: P = [bx + Math.sin(a) * hh, by - Math.cos(a) * hh];
    stalks += limb([bx, by], tip, 4.5 * scale) + " ";
    const e = (px: number, py: number): string => {
      const [rx, ry] = rot(px * scale, py * scale, a);
      return `${f1(tip[0] + rx)} ${f1(tip[1] + ry)}`;
    };
    const ear = `M ${e(0, 6)} Q ${e(13, -14)} ${e(0, -50)} Q ${e(-13, -14)} ${e(0, 6)} Z `;
    if (i % 3 === 0) earsDark += ear;
    else ears += ear;
  }
  const stalk = season(SPRING.wheatDark, WITHER.dead, wither);
  return (
    <g filter="url(#cut)">
      <path d={stalks} fill={stalk} />
      <path d={ears} fill={season(SPRING.wheat, WITHER.wheat, wither)} />
      <path d={earsDark} fill={season(SPRING.wheatDark, WITHER.dead, wither)} />
    </g>
  );
};

/* ------------------------------------------------------------------ grass */

/** Grass blades along a line, waving a little. */
export const GrassTufts: React.FC<{
  readonly y: number;
  readonly x0?: number;
  readonly x1?: number;
  readonly gap?: number;
  readonly h?: number;
  readonly t: number;
  readonly color: string;
  readonly seed?: number;
}> = ({ y, x0 = -300, x1 = 1380, gap = 18, h = 46, t, color, seed = 1 }) => {
  let d = "";
  let i = 0;
  for (let x = x0; x <= x1; x += gap, i++) {
    const bx = x + (rand(seed + i) - 0.5) * gap;
    const hh = h * (0.6 + rand(seed + i * 3) * 0.7);
    const lean = Math.sin(t * 2 + bx * 0.01) * 6 + (rand(seed + i * 5) - 0.5) * 14;
    d += `M ${f1(bx - 6)} ${y} Q ${f1(bx + lean * 0.3)} ${f1(y - hh * 0.5)} ${f1(bx + lean)} ${f1(y - hh)} Q ${f1(bx + 2)} ${f1(y - hh * 0.4)} ${f1(bx + 6)} ${y} Z `;
  }
  return <path d={d} fill={color} filter="url(#cut)" />;
};

/* ---------------------------------------------------------------- flowers */

const FLOWER_COLORS = [SPRING.pink, SPRING.white, SPRING.yellow, SPRING.purple, SPRING.red];

/**
 * A field of small flowers between y0 and y1, smaller further back. `bloom(x, y)` (0..1)
 * opens each one; `wither` droops and browns them.
 */
export const FlowerField: React.FC<{
  readonly x0?: number;
  readonly x1?: number;
  readonly y0: number;
  readonly y1: number;
  readonly count?: number;
  readonly size?: number;
  readonly t: number;
  readonly wither?: number;
  readonly bloom?: (x: number, y: number) => number;
  readonly seed?: number;
}> = ({ x0 = -200, x1 = 1280, y0, y1, count = 60, size = 1, t, wither = 0, bloom, seed = 1 }) => {
  const petals: string[] = FLOWER_COLORS.map(() => "");
  let stems = "";
  let centers = "";
  const items = Array.from({ length: count }, (_, i) => {
    const y = y0 + rand(seed + i * 3) * (y1 - y0);
    return { i, x: x0 + rand(seed + i) * (x1 - x0), y };
  }).sort((a, b) => a.y - b.y);
  for (const { i, x, y } of items) {
    const depth = 0.45 + ((y - y0) / Math.max(1, y1 - y0)) * 0.75;
    const s = size * depth;
    const open = bloom ? Math.max(0, Math.min(1, bloom(x, y))) : 1;
    if (open <= 0.02) continue;
    const hh = 46 * s * (0.7 + rand(seed + i * 5) * 0.6) * (0.4 + 0.6 * open);
    const sway = Math.sin(t * 2.2 + x * 0.02) * 5 * s;
    const droop = wither * 0.9;
    const tip: P = [x + sway + Math.sin(droop) * hh * 0.6, y - Math.cos(droop) * hh];
    stems += limb([x, y], tip, 4 * s) + " ";
    const r = 13 * s * open * (1 - wither * 0.35);
    petals[i % FLOWER_COLORS.length] += petalsPath(tip[0], tip[1], r, rand(seed + i) * 3) + " ";
    centers += ellipse(tip[0], tip[1], r * 0.3, r * 0.3) + " ";
  }
  return (
    <g filter="url(#cut)">
      <path d={stems} fill={season(SPRING.leaf, WITHER.dead, wither)} />
      {petals.map((d, k) =>
        d ? <path key={k} d={d} fill={season(FLOWER_COLORS[k], "#a88a64", wither)} /> : null,
      )}
      <path d={centers} fill={season(SPRING.center, "#7d5a36", wither)} />
    </g>
  );
};

/** One larger flower on a stem with leaves; `open` (0..1) blooms it. Origin at the root. */
export const Flower: React.FC<{
  readonly h?: number;
  readonly r?: number;
  readonly open?: number;
  readonly color?: string;
  readonly sway?: number;
  readonly seed?: number;
}> = ({ h = 120, r = 30, open = 1, color = SPRING.pink, sway = 0, seed = 1 }) => {
  const g = Math.min(1, open * 1.6);
  const tip: P = [sway, -h * (0.3 + 0.7 * g)];
  const b = Math.max(0, (open - 0.35) / 0.65);
  return (
    <g>
      <Paper d={limb([0, 0], tip, 7)} fill={SPRING.leaf} seed={seed} jitter={0.3} />
      <Paper
        d={`M 0 ${-h * 0.25 * g} Q ${26 * g} ${-h * 0.45 * g} ${40 * g} ${-h * 0.32 * g} Q ${20 * g} ${-h * 0.22 * g} 0 ${-h * 0.25 * g} Z`}
        fill={SPRING.grassDark}
        seed={seed + 1}
        jitter={0.3}
      />
      {b > 0 ? (
        <>
          <Paper d={petalsPath(tip[0], tip[1], r * b, seed)} fill={color} seed={seed + 2} jitter={0.4} />
          <circle cx={tip[0]} cy={tip[1]} r={r * 0.3 * b} fill={SPRING.center} />
        </>
      ) : (
        <Paper d={ellipse(tip[0], tip[1] - 6, 7, 12)} fill={SPRING.grassDark} seed={seed + 3} jitter={0.3} />
      )}
    </g>
  );
};

/** A sprout pushing out of the soil where Demeter steps. Origin at the root. */
export const Sprout: React.FC<{ readonly grow: number; readonly seed?: number }> = ({ grow, seed = 1 }) => {
  if (grow <= 0.01) return null;
  const g = Math.min(1, grow);
  const h = 44 * g;
  const flower = Math.min(1, Math.max(0, (grow - 0.6) / 0.4));
  return (
    <g>
      <Paper d={ellipse(0, 2, 22 * Math.min(1, g * 2), 6)} fill={SPRING.soil} seed={seed} jitter={0} />
      <Paper d={limb([0, 0], [0, -h], 5)} fill={SPRING.leaf} seed={seed + 1} jitter={0.3} />
      <Paper d={`M 0 ${-h * 0.55} Q ${-22 * g} ${-h * 0.95} ${-30 * g} ${-h * 0.6} Q ${-14 * g} ${-h * 0.45} 0 ${-h * 0.55} Z`} fill={SPRING.leaf} seed={seed + 2} jitter={0.3} />
      <Paper d={`M 0 ${-h * 0.7} Q ${22 * g} ${-h * 1.1} ${30 * g} ${-h * 0.75} Q ${14 * g} ${-h * 0.6} 0 ${-h * 0.7} Z`} fill={SPRING.grass} seed={seed + 3} jitter={0.3} />
      {flower > 0 ? (
        <>
          <Paper d={petalsPath(0, -h, 13 * flower, seed)} fill={FLOWER_COLORS[seed % 5]} seed={seed + 4} jitter={0.3} />
          <circle cx={0} cy={-h} r={4 * flower} fill={SPRING.center} />
        </>
      ) : null}
    </g>
  );
};

/* ------------------------------------------------------------------ petals */

/** Petals drifting on the wind through a box (they wrap around). */
export const Petals: React.FC<{
  readonly t: number;
  readonly count?: number;
  readonly x0?: number;
  readonly x1?: number;
  readonly y0?: number;
  readonly y1?: number;
  readonly speed?: number;
  readonly size?: number;
  readonly opacity?: number;
  readonly seed?: number;
}> = ({ t, count = 14, x0 = -100, x1 = 1180, y0 = 200, y1 = 1300, speed = 90, size = 1, opacity = 1, seed = 1 }) => {
  const w = x1 - x0;
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const s = 0.6 + rand(seed + i) * 0.8;
        const x = x0 + ((((rand(seed + i * 3) * w + t * speed * s) % w) + w) % w);
        const y = y0 + rand(seed + i * 7) * (y1 - y0) + Math.sin(t * 1.4 + i) * 40 + t * 18 * s;
        const r = (9 + rand(seed + i * 11) * 7) * size;
        return (
          <ellipse
            key={i}
            cx={x}
            cy={y0 + ((((y - y0) % (y1 - y0)) + (y1 - y0)) % (y1 - y0))}
            rx={r}
            ry={r * 0.55}
            fill={i % 3 === 0 ? SPRING.white : i % 3 === 1 ? SPRING.pink : SPRING.pinkDark}
            transform={`rotate(${t * 90 * (rand(seed + i * 13) - 0.5) * 2 + i * 40} ${x} ${y})`}
          />
        );
      })}
    </g>
  );
};

/** A burst of petals from a point at time `at`, flying out and drifting down. */
export const PetalBurst: React.FC<{
  readonly t: number;
  readonly at: number;
  readonly x: number;
  readonly y: number;
  readonly count?: number;
  readonly power?: number;
  readonly size?: number;
  readonly seed?: number;
}> = ({ t, at, x, y, count = 18, power = 1, size = 1, seed = 1 }) => {
  const k = t - at;
  if (k < 0 || k > 4) return null;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const a = -Math.PI * (0.1 + rand(seed + i) * 0.8);
        const v = (260 + rand(seed + i * 3) * 380) * power;
        const drag = 1 - Math.exp(-k * 2.2);
        const px = x + Math.cos(a) * v * drag / 2.2 + Math.sin(k * 3 + i) * 16;
        const py = y + Math.sin(a) * v * drag / 2.2 + k * k * 30 + k * 40;
        const r = (8 + rand(seed + i * 5) * 7) * size;
        return (
          <ellipse
            key={i}
            cx={px}
            cy={py}
            rx={r}
            ry={r * 0.55}
            fill={i % 3 === 0 ? SPRING.white : i % 3 === 1 ? SPRING.pink : SPRING.yellow}
            opacity={Math.min(1, (4 - k) / 1.2)}
            transform={`rotate(${k * 200 * (rand(seed + i * 7) - 0.5) + i * 30} ${px} ${py})`}
          />
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------- crack */

/**
 * A crack in the ground, seen from the side: `open` (0..1) widens it from a hairline to a
 * gaping hole lit violet from below. `part="front"` draws only the near lip and the ground
 * in front of it (so something can rise out of the hole between the two parts).
 */
export const Crack: React.FC<{
  readonly w?: number;
  readonly open: number;
  readonly glow?: number;
  readonly ground?: string;
  readonly lip?: string;
  readonly part?: "back" | "front" | "all";
  readonly seed?: number;
}> = ({ w = 600, open, glow = 1, ground = SPRING.grass, lip = SPRING.soil, part = "all", seed = 1 }) => {
  if (open <= 0.004) return null;
  const n = 16;
  const hh = 8 + open * w * 0.2;
  const top: P[] = [];
  const bottom: P[] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    const x = (f - 0.5) * w * (0.4 + 0.6 * Math.min(1, open * 3 + 0.2));
    const prof = Math.pow(Math.sin(Math.PI * f), 0.7);
    top.push([x, -hh * prof * (0.55 + rand(seed + i) * 0.45)]);
    bottom.push([x, hh * prof * (0.25 + rand(seed + i * 3) * 0.25)]);
  }
  const hole = `M ${top.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(" L ")} L ${bottom
    .slice()
    .reverse()
    .map(([x, y]) => `${f1(x)} ${f1(y)}`)
    .join(" L ")} Z`;
  const front = `M ${-w} ${f1(bottom[0][1])} L ${bottom.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(" L ")} L ${w} ${f1(bottom[n][1])} L ${w} 2400 L ${-w} 2400 Z`;
  const lipD = `M ${bottom.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(" L ")} L ${bottom
    .slice()
    .reverse()
    .map(([x, y]) => `${f1(x)} ${f1(y + 10 + open * 26)}`)
    .join(" L ")} Z`;
  return (
    <g>
      {part !== "front" ? (
        <>
          <Paper d={hole} fill="#120d24" seed={seed} jitter={0} />
          <ellipse cx={0} cy={hh * 0.1} rx={w * 0.32 * open + 6} ry={hh * 0.5} fill={UNDER.violet} opacity={0.55 * glow * Math.min(1, open * 2)} />
          <Glow x={0} y={-hh * 0.2} r={w * 0.55 * (0.3 + open)} color="cold" opacity={glow * Math.min(1, open * 1.5 + 0.2)} />
        </>
      ) : null}
      {part !== "back" ? (
        <>
          {part === "front" ? <Paper d={front} fill={ground} kind="flat" seed={seed + 1} jitter={0} /> : null}
          {open > 0.05 ? <Paper d={lipD} fill={lip} seed={seed + 2} jitter={0} /> : null}
        </>
      ) : null}
    </g>
  );
};

/* -------------------------------------------------------------------- tree */

/** A round meadow tree. `wither` yellows the leaves and `bare` (0..1) strips them. */
export const Tree: React.FC<{
  readonly wither?: number;
  readonly bare?: number;
  readonly snow?: number;
  readonly t: number;
  readonly scale?: number;
  readonly seed?: number;
}> = ({ wither = 0, bare = 0, snow = 0, t, scale = 1, seed = 1 }) => {
  const leaf = interpolateColors(wither, [0, 0.5, 1], [SPRING.leaf, "#d2a63a", "#a0622c"]);
  const leafLight = interpolateColors(wither, [0, 0.5, 1], [SPRING.grass, "#e7c25a", "#c27d38"]);
  const crown: [number, number, number][] = [
    [-90, -330, 110],
    [80, -340, 105],
    [0, -420, 125],
    [-20, -300, 100],
  ];
  const k = 1 - bare;
  return (
    <g transform={`scale(${scale})`}>
      <Paper d="M -26 0 L -16 -300 L 16 -300 L 28 0 Z" fill="#6b4a30" seed={seed} jitter={0} />
      <Paper d={limb([-6, -220], [-100, -320], 18)} fill="#6b4a30" seed={seed + 1} jitter={0} />
      <Paper d={limb([6, -250], [96, -350], 16)} fill="#6b4a30" seed={seed + 2} jitter={0} />
      <Paper d={limb([0, -290], [10, -440], 14)} fill="#6b4a30" seed={seed + 3} jitter={0} />
      {k > 0.02
        ? crown.map(([x, y, r], i) => (
            <Paper
              key={i}
              d={ellipse(x + Math.sin(t * 1.3 + i) * 3, y, r * (0.4 + 0.6 * k), r * 0.85 * (0.4 + 0.6 * k))}
              fill={i % 2 ? leafLight : leaf}
              seed={seed + 10 + i}
              jitter={0}
              opacity={Math.min(1, k * 1.5)}
            />
          ))
        : null}
      {snow > 0.02 ? (
        <g opacity={snow}>
          <Paper d={limb([-60, -296], [-110, -326], 10)} fill="#f4f7fb" seed={seed + 20} jitter={0} />
          <Paper d={limb([50, -326], [100, -356], 10)} fill="#f4f7fb" seed={seed + 21} jitter={0} />
          <Paper d={limb([-14, -296], [14, -296], 12)} fill="#f4f7fb" seed={seed + 22} jitter={0} />
        </g>
      ) : null}
    </g>
  );
};

/** Leaves falling from a tree crown, at a rate set by `amount`. */
export const FallingLeaves: React.FC<{
  readonly t: number;
  readonly amount: number;
  readonly x: number;
  readonly y: number;
  readonly spread?: number;
  readonly fall?: number;
  readonly seed?: number;
}> = ({ t, amount, x, y, spread = 260, fall = 520, seed = 1 }) => {
  if (amount <= 0.02) return null;
  const n = Math.round(14 * amount);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const period = 2.6 + rand(seed + i) * 1.6;
        const k = ((t + rand(seed + i * 3) * period) % period) / period;
        const px = x + (rand(seed + i * 5) - 0.5) * spread + Math.sin(k * 8 + i) * 30 - k * 60;
        const py = y + k * fall;
        return (
          <g key={i} transform={`translate(${f1(px)} ${f1(py)}) rotate(${k * 600 + i * 50})`} opacity={Math.min(1, (1 - k) * 4)}>
            <path d="M 0 -12 Q 9 0 0 12 Q -9 0 0 -12 Z" fill={i % 2 ? "#d9a63a" : "#b8702e"} />
          </g>
        );
      })}
    </g>
  );
};

/** Cracks spreading over dry ground, drawn up to `amount` (0..1). Origin at the centre. */
export const DryCracks: React.FC<{ readonly amount: number; readonly w?: number; readonly seed?: number; readonly color?: string }> = ({
  amount,
  w = 900,
  seed = 1,
  color = WITHER.crack,
}) => {
  if (amount <= 0.01) return null;
  let d = "";
  for (let c = 0; c < 9; c++) {
    let x = (rand(seed + c) - 0.5) * w;
    let y = (rand(seed + c * 3) - 0.5) * 120;
    const len = Math.round(6 * amount);
    for (let k = 0; k < len; k++) {
      const nx = x + (rand(seed + c * 13 + k) - 0.5) * 120;
      const ny = y + (rand(seed + c * 17 + k) - 0.5) * 36;
      d += limb([x, y], [nx, ny], 5 - k * 0.5) + " ";
      x = nx;
      y = ny;
    }
  }
  return <path d={d} fill={color} opacity={Math.min(1, amount * 2)} />;
};

/* -------------------------------------------------------------------- snow */

/** Snow falling through a box. */
export const Snowfall: React.FC<{
  readonly t: number;
  readonly count?: number;
  readonly x0?: number;
  readonly x1?: number;
  readonly y0?: number;
  readonly y1?: number;
  readonly speed?: number;
  readonly opacity?: number;
  readonly size?: number;
  readonly seed?: number;
}> = ({ t, count = 50, x0 = -100, x1 = 1180, y0 = -100, y1 = 1950, speed = 110, opacity = 1, size = 1, seed = 1 }) => {
  if (opacity <= 0.01) return null;
  const h = y1 - y0;
  return (
    <g opacity={opacity}>
      {Array.from({ length: count }, (_, i) => {
        const s = 0.5 + rand(seed + i) * 0.9;
        const y = y0 + ((((rand(seed + i * 3) * h + t * speed * s) % h) + h) % h);
        const x = x0 + rand(seed + i * 7) * (x1 - x0) + Math.sin(t * 1.1 + i) * 24;
        const r = (4 + rand(seed + i * 11) * 6) * size * s;
        return <circle key={i} cx={x} cy={y} r={r} fill="#f7fafd" opacity={0.6 + 0.4 * rand(seed + i * 13)} />;
      })}
    </g>
  );
};

/* --------------------------------------------------------------- underworld */

/** A cold violet flame; origin at its base. */
export const GhostFlame: React.FC<{ readonly size?: number; readonly seed?: number }> = ({ size = 70, seed = 1 }) => {
  const frame = useCurrentFrame();
  const k = Math.floor(frame / 3);
  const r = (n: number) => rand(seed * 13.1 + k * 2.3 + n);
  const tongue = (w: number, h: number, sway: number) =>
    `M 0 0 C ${-w * 0.6} 0 ${-w * 0.55} ${-h * 0.4} ${-w * 0.25} ${-h * 0.65} C ${-w * 0.1} ${-h * 0.8} ${sway} ${-h * 0.9} ${sway} ${-h} C ${sway + w * 0.15} ${-h * 0.8} ${w * 0.4} ${-h * 0.65} ${w * 0.45} ${-h * 0.4} C ${w * 0.55} ${-h * 0.15} ${w * 0.5} 0 0 0 Z`;
  const h = size * (0.9 + 0.2 * r(1));
  return (
    <g>
      <Glow x={0} y={-h * 0.4} r={h * 2.2} color="cold" opacity={0.9} />
      <path d={tongue(h * 0.66, h, (r(2) - 0.5) * h * 0.3)} fill={UNDER.violet} filter="url(#cut)" />
      <path d={tongue(h * 0.44, h * 0.72, (r(3) - 0.5) * h * 0.25)} fill={UNDER.glow} />
      <path d={tongue(h * 0.22, h * 0.4, (r(4) - 0.5) * h * 0.15)} fill="#e7defd" />
    </g>
  );
};

/** A dark stone bowl on a stand holding a violet flame. Origin at its foot. */
export const GhostBrazier: React.FC<{ readonly seed?: number; readonly size?: number }> = ({ seed = 1, size = 70 }) => (
  <g>
    <Paper d="M -16 0 L -10 -120 L 10 -120 L 16 0 Z" fill={UNDER.stoneDark} seed={seed} jitter={0} />
    <Paper d={rrect(-40, -8, 80, 12, 4)} fill={UNDER.stone} seed={seed + 1} jitter={0} />
    <Paper d="M -60 -150 Q 0 -100 60 -150 Q 54 -118 0 -112 Q -54 -118 -60 -150 Z" fill={UNDER.stoneLight} seed={seed + 2} jitter={0} />
    <g transform="translate(0 -144)">
      <GhostFlame size={size} seed={seed} />
    </g>
  </g>
);

/**
 * The hall of the underworld: dark arches and columns, a tiled floor, violet fires and drifting
 * mist. Floor line at y = floor. `light` brings down a shaft of golden daylight at lightX.
 */
export const UnderHall: React.FC<{
  readonly t: number;
  readonly floor?: number;
  readonly light?: number;
  readonly lightX?: number;
  readonly throne?: boolean;
  readonly seed?: number;
}> = ({ t, floor = 1180, light = 0, lightX = 700, throne = true, seed = 1 }) => {
  const s = seed;
  const arches = [-300, 140, 580, 1020, 1460];
  return (
    <g>
      <rect x={-800} y={-800} width={2800} height={floor + 900} fill={UNDER.sky} />
      {/* far arches */}
      {arches.map((x, i) => (
        <Paper
          key={i}
          d={`M ${x - 170} ${floor} L ${x - 170} ${floor - 560} Q ${x} ${floor - 820} ${x + 170} ${floor - 560} L ${x + 170} ${floor} Z`}
          fill={UNDER.deep}
          seed={s + i}
          jitter={0}
        />
      ))}
      <Paper d={`M -800 -800 L 2000 -800 L 2000 ${floor - 860} Q 1700 ${floor - 760} 1200 ${floor - 830} Q 540 ${floor - 900} -200 ${floor - 820} Q -500 ${floor - 780} -800 ${floor - 840} Z`} fill={UNDER.stoneDark} kind="torn" seed={s + 9} jitter={0} />
      {/* columns */}
      {[-80, 360, 800, 1240].map((x, i) => (
        <g key={i}>
          <Paper d={rrect(x - 52, floor - 760, 104, 760, 6)} fill={UNDER.stone} seed={s + 10 + i} jitter={0} />
          <Paper d={rrect(x - 52, floor - 760, 30, 760, 6)} fill={UNDER.stoneLight} seed={s + 20 + i} jitter={0} opacity={0.7} />
          <Paper d={rrect(x - 74, floor - 790, 148, 40, 8)} fill={UNDER.stoneLight} seed={s + 30 + i} jitter={0} />
          <Paper d={rrect(x - 70, floor - 26, 140, 26, 6)} fill={UNDER.stoneLight} seed={s + 40 + i} jitter={0} />
        </g>
      ))}
      {/* throne of Hades */}
      {throne ? (
        <g transform={`translate(200 ${floor})`}>
          <Paper d="M -120 -520 L 0 -600 L 120 -520 L 120 -140 L -120 -140 Z" fill="#14111f" seed={s + 50} jitter={0} />
          <Paper d="M -90 -500 L 0 -560 L 90 -500 L 90 -170 L -90 -170 Z" fill={UNDER.purple} seed={s + 51} jitter={0} />
          <Paper d={star(0, -520, 18, 4)} fill={UNDER.glow} seed={s + 52} jitter={0} />
          <Paper d="M -150 -170 L 150 -170 L 140 0 L -140 0 Z" fill="#1d1930" seed={s + 53} jitter={0} />
        </g>
      ) : null}
      {/* floor */}
      <Paper d={`M -800 ${floor} L 2000 ${floor} L 2000 ${floor + 1400} L -800 ${floor + 1400} Z`} fill={UNDER.stone} kind="flat" seed={s + 60} jitter={0} />
      <g stroke={UNDER.purple} strokeWidth={3} opacity={0.7}>
        {[30, 90, 180, 320, 520].map((r, i) => (
          <line key={i} x1={-800} x2={2000} y1={floor + r} y2={floor + r} />
        ))}
        {Array.from({ length: 16 }, (_, i) => -800 + i * 180).map((x, i) => (
          <line key={`c${i}`} x1={540 + (x - 540) * 0.4} y1={floor} x2={540 + (x - 540) * 3} y2={floor + 1400} />
        ))}
      </g>
      {/* violet fires */}
      {[[-80, 0.8], [1240, 0.8]].map(([x, sc], i) => (
        <g key={i} transform={`translate(${x + 120} ${floor + 30}) scale(${sc})`}>
          <GhostBrazier seed={s + 70 + i * 3} />
        </g>
      ))}
      {/* the shaft of daylight from above */}
      {light > 0.01 ? (
        <g opacity={light}>
          <path
            d={`M ${lightX - 70} -800 L ${lightX + 70} -800 L ${lightX + 230} ${floor + 60} L ${lightX - 230} ${floor + 60} Z`}
            fill="url(#shaft)"
            style={{ mixBlendMode: "screen" }}
          />
          <ellipse cx={lightX} cy={floor + 60} rx={240} ry={44} fill="#ffe7a6" opacity={0.35} style={{ mixBlendMode: "screen" }} />
          <defs>
            <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff1c4" stopOpacity={0.85} />
              <stop offset="1" stopColor="#f3c565" stopOpacity={0.3} />
            </linearGradient>
          </defs>
        </g>
      ) : null}
      {/* mist */}
      {[0, 1, 2, 3].map((i) => {
        const x = ((((t * 30 + i * 420) % 1800) + 1800) % 1800) - 400;
        return <ellipse key={i} cx={x} cy={floor - 40 + i * 30} rx={340} ry={46} fill={UNDER.mist} opacity={0.14} />;
      })}
    </g>
  );
};

/* -------------------------------------------------------------- pomegranate */

/** Seeds of a cut pomegranate, inside radius r, in five chambers. */
const SEEDS: P[] = (() => {
  const out: P[] = [];
  for (let ring = 0; ring < 5; ring++) {
    const rr = 0.16 + ring * 0.155;
    const n = 6 + ring * 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.4;
      // leave the pith membranes clear
      const m = ((a / (Math.PI * 2)) * 5) % 1;
      if (m < 0.1 || m > 0.92) continue;
      out.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
  }
  return out;
})();

/**
 * A pomegranate. `open` (0..1) turns the whole fruit into one cut half full of red seeds;
 * `taken` (0..1) removes a handful of seeds on the right. Origin at the centre.
 */
export const Pomegranate: React.FC<{
  readonly r?: number;
  readonly open?: number;
  readonly taken?: number;
  readonly shine?: number;
  readonly seed?: number;
}> = ({ r = 120, open = 0, taken = 0, shine = 0, seed = 950 }) => {
  const frame = useCurrentFrame();
  const s = seed;
  const crown = `M ${-r * 0.2} ${-r * 0.86} L ${-r * 0.26} ${-r * 1.14} L ${-r * 0.12} ${-r * 1.02} L 0 ${-r * 1.2} L ${r * 0.12} ${-r * 1.02} L ${r * 0.26} ${-r * 1.14} L ${r * 0.2} ${-r * 0.86} Z`;
  const fruit = `M 0 ${-r * 0.92} C ${r * 0.62} ${-r * 0.98} ${r * 1.04} ${-r * 0.52} ${r} ${r * 0.04} C ${r * 0.96} ${r * 0.62} ${r * 0.5} ${r} 0 ${r} C ${-r * 0.5} ${r} ${-r * 0.96} ${r * 0.62} ${-r} ${r * 0.04} C ${-r * 1.04} ${-r * 0.52} ${-r * 0.62} ${-r * 0.98} 0 ${-r * 0.92} Z`;
  let seeds = "";
  let seedLights = "";
  SEEDS.forEach(([x, y], i) => {
    // the seeds she takes: a cluster on the right
    const gone = taken > 0 && x > 0.3 && y > -0.35 && y < 0.25 && rand(i) < taken * 1.2;
    if (gone) return;
    const cx = x * r * 0.86;
    const cy = y * r * 0.86 + r * 0.04;
    const a = Math.atan2(y, x);
    const sr = r * 0.072;
    const [ax, ay] = rot(sr * 1.2, 0, a);
    const [bx, by] = rot(0, sr, a);
    seeds += `M ${f1(cx + ax)} ${f1(cy + ay)} Q ${f1(cx + ax + bx)} ${f1(cy + ay + by)} ${f1(cx + bx - ax * 0.4)} ${f1(cy + by - ay * 0.4)} Q ${f1(cx - ax)} ${f1(cy - ay)} ${f1(cx - bx - ax * 0.4)} ${f1(cy - by - ay * 0.4)} Q ${f1(cx + ax - bx)} ${f1(cy + ay - by)} ${f1(cx + ax)} ${f1(cy + ay)} Z `;
    seedLights += ellipse(cx - sr * 0.25, cy - sr * 0.3, sr * 0.28, sr * 0.2) + " ";
  });
  const sparkle = 0.5 + 0.5 * Math.sin(frame * 0.35);
  return (
    <g>
      {shine > 0 ? <circle r={r * 2.2} fill="url(#glowWarm)" opacity={0.5 * shine} style={{ mixBlendMode: "screen" }} /> : null}
      {open < 1 ? (
        <g opacity={1 - open}>
          <Paper d={crown} fill={POMEGRANATE.skinDark} seed={s} />
          <Paper d={fruit} fill={POMEGRANATE.skin} seed={s + 1} />
          <Paper
            d={`M ${r * 0.15} ${-r * 0.88} C ${r * 1.12} ${-r * 0.62} ${r * 1.08} ${r * 0.8} 0 ${r * 0.98} C ${r * 0.72} ${r * 0.62} ${r * 0.8} ${-r * 0.36} ${r * 0.15} ${-r * 0.88} Z`}
            fill={POMEGRANATE.skinDark}
            seed={s + 2}
            kind="flat"
            jitter={0}
            opacity={0.55}
          />
          <Paper d={ellipse(-r * 0.4, -r * 0.4, r * 0.22, r * 0.16)} fill={POMEGRANATE.skinLight} seed={s + 3} jitter={0} />
        </g>
      ) : null}
      {open > 0 ? (
        <g opacity={Math.min(1, open * 1.4)}>
          <Paper d={crown} fill={POMEGRANATE.skinDark} seed={s + 4} />
          <Paper d={fruit} fill={POMEGRANATE.skin} seed={s + 5} />
          <Paper d={ellipse(0, r * 0.04, r * 0.88, r * 0.86)} fill={POMEGRANATE.pith} seed={s + 6} jitter={0} />
          <g filter="url(#cut)">
            <path d={seeds} fill={POMEGRANATE.seed} />
          </g>
          <path d={seedLights} fill={POMEGRANATE.seedLight} opacity={0.6 + 0.4 * sparkle} />
        </g>
      ) : null}
    </g>
  );
};

/** A few loose seeds, for a palm. */
export const LooseSeeds: React.FC<{ readonly n?: number; readonly size?: number; readonly seed?: number }> = ({ n = 3, size = 10, seed = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = (i - (n - 1) / 2) * size * 1.6 + (rand(seed + i) - 0.5) * size * 0.4;
      const y = (rand(seed + i * 3) - 0.5) * size;
      return (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={size * 0.8} ry={size} fill={POMEGRANATE.seed} />
          <ellipse cx={x - size * 0.2} cy={y - size * 0.3} rx={size * 0.25} ry={size * 0.2} fill={POMEGRANATE.seedLight} />
        </g>
      );
    })}
  </g>
);

/* ------------------------------------------------------------------- misc */

/** A soft round cloud of paper. */
export const Puff: React.FC<{ readonly w?: number; readonly color?: string; readonly seed?: number }> = ({ w = 300, color = "#ffffff", seed = 1 }) => (
  <Paper
    d={blob([
      [-w / 2, 0],
      [-w * 0.35, -w * 0.18],
      [-w * 0.1, -w * 0.3],
      [w * 0.15, -w * 0.26],
      [w * 0.38, -w * 0.15],
      [w / 2, 0],
    ])}
    fill={color}
    seed={seed}
    jitter={0.3}
  />
);
