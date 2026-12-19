import React from "react";
import { noise, pop, rand } from "../buku/anim";
import { breeze, useUid } from "../buku/kit";
import { type Pt, particles, sampleQuad, tapered } from "./geom";

// ---------------------------------------------------------------- palm

/** A date palm swaying in the breeze. Origin at the foot of the trunk. */
export const Palm: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  /** Trunk lean, px at the top (+ = right). */
  readonly lean?: number;
  readonly h?: number;
  readonly dates?: boolean;
  readonly seed?: number;
  readonly dark?: boolean;
}> = ({ x, y, f, s = 1, lean = 30, h = 260, dates = true, seed = 0, dark = false }) => {
  const sway = 3 * breeze(f, x, seed);
  const top: Pt = { x: lean + sway, y: -h };
  const trunk = sampleQuad({ x: 0, y: 0 }, { x: lean * 0.1, y: -h * 0.55 }, top, 10);
  const trunkC = dark ? "#5c4a3a" : "#a07a52";
  const lineC = dark ? "#3a2e24" : "#6b4c2e";
  const leafC = dark ? "#2f5d4a" : "#4f9a54";
  const leafD = dark ? "#244a3a" : "#3d7d43";
  const angles = [-172, -146, -120, -96, -70, -44, -16, 8];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={tapered(trunk, (t) => 26 - 12 * t)} fill={trunkC} stroke={lineC} strokeWidth={3} />
      {trunk.slice(1, -1).map((p, i) => (
        <path key={i} d={`M ${p.x - 11 + i * 0.6} ${p.y} q ${11 - i * 0.6} 6 ${22 - i * 1.2} 0`} stroke={lineC} strokeWidth={2} fill="none" opacity={0.6} />
      ))}
      <g transform={`translate(${top.x} ${top.y})`}>
        {dates ? (
          <g transform={`rotate(${sway * 2})`}>
            {[
              [-12, 14],
              [-4, 20],
              [4, 16],
              [12, 22],
              [-8, 26],
              [6, 28],
              [18, 14],
            ].map(([dx, dy], i) => (
              <circle key={i} cx={dx} cy={dy} r={6} fill={i % 2 ? "#d9822b" : "#c0672a"} stroke="#7a3f18" strokeWidth={1.5} />
            ))}
          </g>
        ) : null}
        {angles.map((a, i) => {
          const wob = a + 5 * breeze(f - i * 2.5, x + i * 20, seed + i) + 2 * noise(f * 1.3, seed + i);
          const r = (wob * Math.PI) / 180;
          const L = 120 - Math.abs(Math.abs(a + 90) - 60) * 0.2;
          const droop = 34 + 0.25 * Math.abs(a + 90);
          const pts = sampleQuad(
            { x: 0, y: 0 },
            { x: Math.cos(r) * L * 0.55, y: Math.sin(r) * L * 0.55 - 18 },
            { x: Math.cos(r) * L, y: Math.sin(r) * L + droop },
            14,
          );
          return (
            <g key={a}>
              <path d={tapered(pts, (t) => (8 + 22 * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.8) * (0.8 + 0.2 * Math.cos(t * 60)))} fill={i % 2 ? leafC : leafD} stroke={lineC} strokeWidth={2} strokeLinejoin="round" />
              <path d={`M 0 0 ${pts.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")}`} stroke="rgba(255,255,255,0.3)" strokeWidth={2} fill="none" />
            </g>
          );
        })}
        <circle r={12} fill={leafD} stroke={lineC} strokeWidth={2} />
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- ice

/** An iceberg or ice block: a faceted white shape with blue shadows. Origin at the water line. */
export const Iceberg: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly f?: number;
  readonly bob?: boolean;
  readonly flip?: boolean;
}> = ({ x, y, s = 1, f = 0, bob = true, flip = false }) => (
  <g transform={`translate(${x} ${y + (bob ? 3 * Math.sin(f / 25 + x) : 0)}) scale(${flip ? -s : s} ${s})`}>
    <path d="M -120 0 L -96 -70 L -50 -96 L -20 -150 L 30 -120 L 70 -126 L 104 -60 L 124 0 Z" fill="#f4fbff" stroke="#8fb8d8" strokeWidth={3} strokeLinejoin="round" />
    <path d="M -20 -150 L 0 -80 L 30 -120 Z M 70 -126 L 60 -50 L 104 -60 Z" fill="#cfe5f5" />
    <path d="M -96 -70 L -60 -30 L -50 -96 Z M 0 -80 L 60 -50 L 30 0 L -60 -30 Z" fill="#e2f0fa" />
    <path d="M 60 -50 L 124 0 L 30 0 Z" fill="#b9d8ef" />
    <path d="M -110 0 L 110 0" stroke="#8fb8d8" strokeWidth={3} />
  </g>
);

/** Snowflakes drifting down in the given area. */
export const Snowfall: React.FC<{
  readonly f: number;
  readonly n: number;
  readonly area: readonly [number, number, number, number];
  readonly seed?: number;
  readonly opacity?: number;
}> = ({ f, n, area, seed = 0, opacity = 0.9 }) => {
  const [x0, y0, x1, y1] = area;
  const h = y1 - y0;
  return (
    <g fill="#fff" opacity={opacity}>
      {Array.from({ length: n }, (_, i) => {
        const sp = 0.6 + rand(seed + i * 1.7) * 0.9;
        const yy = y0 + ((rand(seed + i * 3.3) * h + f * sp) % h);
        const xx = x0 + rand(seed + i * 5.1) * (x1 - x0) + 18 * Math.sin(f / 30 + i) + f * 0.15;
        const r = 2 + rand(seed + i * 2.2) * 3.5;
        return <circle key={i} cx={x0 + ((((xx - x0) % (x1 - x0)) + (x1 - x0)) % (x1 - x0))} cy={yy} r={r} opacity={0.6 + 0.4 * rand(i)} />;
      })}
    </g>
  );
};

// ---------------------------------------------------------------- sky things

export const Moon: React.FC<{ readonly x: number; readonly y: number; readonly f: number; readonly r?: number; readonly glow?: number }> = ({
  x,
  y,
  f,
  r = 52,
  glow = 1,
}) => {
  const id = useUid();
  return (
    <g transform={`translate(${x} ${y})`}>
      <radialGradient id={`${id}-m`}>
        <stop offset="0.35" stopColor="rgba(255,248,210,0.55)" />
        <stop offset="1" stopColor="rgba(255,248,210,0)" />
      </radialGradient>
      <circle r={r * (3 + 0.12 * Math.sin(f / 20))} fill={`url(#${id}-m)`} opacity={glow} />
      <circle r={r} fill="#fdf3c4" />
      <circle cx={-r * 0.3} cy={-r * 0.2} r={r * 0.18} fill="#f1e2a6" />
      <circle cx={r * 0.25} cy={r * 0.3} r={r * 0.12} fill="#f1e2a6" />
      <circle cx={r * 0.35} cy={-r * 0.35} r={r * 0.08} fill="#f1e2a6" />
    </g>
  );
};

/** Wavy lines of hot air rising over the sand. */
export const HeatShimmer: React.FC<{ readonly f: number; readonly area: readonly [number, number, number, number]; readonly n?: number }> = ({
  f,
  area,
  n = 7,
}) => {
  const [x0, y0, x1, y1] = area;
  return (
    <g fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={3} strokeLinecap="round">
      {Array.from({ length: n }, (_, i) => {
        const life = 90;
        const u = ((f + i * (life / n) * 1.7) % life) / life;
        const x = x0 + rand(i * 3.7 + Math.floor((f + i * 23) / life)) * (x1 - x0);
        const y = y1 - u * (y1 - y0);
        const w = 50 + 20 * rand(i);
        let d = `M ${x} ${y}`;
        for (let k = 1; k <= 6; k++) d += ` L ${x + (w * k) / 6} ${y + 5 * Math.sin(k * 1.4 + f / 6 + i)}`;
        return <path key={i} d={d} opacity={Math.sin(Math.PI * u)} />;
      })}
    </g>
  );
};

/** Small puffs that rise and fade: steam from hot sand, or breath on a cold night. */
export const Puffs: React.FC<{
  readonly f: number;
  readonly at: Pt;
  readonly from: number;
  readonly to: number;
  readonly every?: number;
  readonly dx?: number;
  readonly color?: string;
  readonly size?: number;
}> = ({ f, at, from, to, every = 9, dx = 0.4, color = "#ffffff", size = 1 }) => {
  const out: React.ReactNode[] = [];
  for (let te = from; te <= Math.min(to, f); te += every) {
    const age = (f - te) / 36;
    if (age < 0 || age > 1) continue;
    const r = (6 + 14 * age) * size;
    out.push(
      <circle key={te} cx={at.x + dx * 36 * age + 4 * Math.sin(te)} cy={at.y - 40 * age * size} r={r} fill={color} opacity={0.75 * (1 - age)} />,
    );
  }
  return <g>{out}</g>;
};

/** Little letters z floating up from a sleeper. */
export const Zzz: React.FC<{ readonly f: number; readonly x: number; readonly y: number; readonly until: number }> = ({ f, x, y, until }) => (
  <g fontFamily="Fredoka" fontWeight={700} fill="#ffffff" stroke="#5a7fae" strokeWidth={1.5}>
    {[0, 1, 2].map((k) => {
      const u = ((f + k * 22) % 66) / 66;
      const start = f - u * 66;
      if (start > until) return null;
      return (
        <text key={k} x={x + 30 * u + 6 * Math.sin(u * 6)} y={y - 70 * u} fontSize={18 + 16 * u} opacity={Math.sin(Math.PI * u)}>
          z
        </text>
      );
    })}
  </g>
);

/** A thought bubble with a small drawing inside, popping in. */
export const ThoughtBubble: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly show: number;
  readonly hide: number;
  /** Where the little circles point to (the thinker's head). */
  readonly to: Pt;
  readonly children: React.ReactNode;
}> = ({ x, y, f, show, hide, to, children }) => {
  const k = pop(f, show, 170, 11) * (1 - Math.max(0, Math.min(1, (f - hide) / 8)));
  if (k <= 0.001) return null;
  return (
    <g opacity={Math.min(1, k * 1.5)}>
      {[0.25, 0.55].map((t, i) => (
        <circle key={t} cx={to.x + (x - to.x) * t} cy={to.y + (y + 40 - to.y) * t} r={(5 + i * 4) * k} fill="#fffdf5" stroke="#5a4a3a" strokeWidth={2.5} />
      ))}
      <g transform={`translate(${x} ${y + 3 * Math.sin(f / 10)}) scale(${k})`}>
        <path
          d="M -58 10 C -78 10 -80 -20 -60 -24 C -62 -48 -30 -56 -16 -42 C -8 -62 26 -62 32 -42 C 52 -52 74 -34 62 -16 C 80 -8 72 22 50 18 C 42 34 14 34 6 22 C -6 34 -36 32 -40 18 C -48 22 -58 18 -58 10 Z"
          fill="#fffdf5"
          stroke="#5a4a3a"
          strokeWidth={3}
        />
        {children}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- sand and water

/** Sand thrown up behind something sliding (follows its path). */
export const SandSpray: React.FC<{
  readonly f: number;
  readonly at: (frame: number) => Pt;
  readonly from: number;
  readonly to: number;
  readonly color?: string;
  readonly seed?: number;
}> = ({ f, at, from, to, color = "#e8c48a", seed = 0 }) => (
  <g>
    {particles({ f, at, from, to, perFrame: 2, life: 18, vx: -1.6, vy: -3.2, spread: 1.6, gravity: 0.32, seed }).map((p) => (
      <circle key={p.i} cx={p.x} cy={p.y} r={2 + 2.5 * rand(p.i + seed)} fill={color} opacity={0.9 * (1 - p.age)} />
    ))}
  </g>
);

/** A splash where something drops into water: a crown of drops and spreading rings. */
export const Splash: React.FC<{ readonly f: number; readonly x: number; readonly y: number; readonly at: number; readonly s?: number }> = ({
  f,
  x,
  y,
  at,
  s = 1,
}) => {
  const u = f - at;
  if (u < 0 || u > 60) return null;
  const drops = particles({ f, at: () => ({ x, y }), from: at, to: at + 4, perFrame: 6, life: 34, vx: 0, vy: -6 * s, spread: 3.2 * s, gravity: 0.4, seed: 5 });
  return (
    <g>
      {[0, 10, 22].map((d) => {
        const k = (u - d) / 40;
        if (k < 0 || k > 1) return null;
        return <ellipse key={d} cx={x} cy={y} rx={(14 + 90 * k) * s} ry={(4 + 18 * k) * s} fill="none" stroke="#ffffff" strokeWidth={4 * (1 - k)} opacity={0.9 * (1 - k)} />;
      })}
      {u < 14 ? (
        <path
          d={`M ${x - 30 * s} ${y} C ${x - 26 * s} ${y - 40 * s * Math.sin((Math.PI * u) / 14)} ${x - 8 * s} ${y - 60 * s * Math.sin((Math.PI * u) / 14)} ${x} ${y - 30 * s} C ${x + 8 * s} ${y - 60 * s * Math.sin((Math.PI * u) / 14)} ${x + 26 * s} ${y - 40 * s * Math.sin((Math.PI * u) / 14)} ${x + 30 * s} ${y} Z`}
          fill="rgba(235,248,255,0.9)"
        />
      ) : null}
      {drops.map((d) => (
        <circle key={d.i} cx={d.x} cy={d.y} r={(3 + 3 * rand(d.i)) * s} fill="#eaf7ff" stroke="#9fd0f2" strokeWidth={1} opacity={d.y > y + 4 ? 0 : 1 - d.age} />
      ))}
    </g>
  );
};

/** A row of footprints in the sand. */
export const Footprints: React.FC<{
  readonly pts: readonly Pt[];
  readonly color?: string;
  readonly r?: number;
}> = ({ pts, color = "rgba(160,110,60,0.35)", r = 9 }) => (
  <g fill={color}>
    {pts.map((p, i) => (
      <ellipse key={i} cx={p.x} cy={p.y} rx={r} ry={r * 0.45} />
    ))}
  </g>
);

export const Rock: React.FC<{ readonly x: number; readonly y: number; readonly s?: number; readonly color?: string }> = ({
  x,
  y,
  s = 1,
  color = "#b89a7a",
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -50 0 C -54 -24 -34 -44 -6 -44 C 24 -46 50 -26 52 0 Z" fill={color} stroke="#7d6248" strokeWidth={3} />
    <path d="M -30 -30 C -20 -38 -4 -40 8 -38" stroke="rgba(255,255,255,0.35)" strokeWidth={4} fill="none" strokeLinecap="round" />
  </g>
);

/** A dry desert shrub. */
export const Shrub: React.FC<{ readonly x: number; readonly y: number; readonly f: number; readonly s?: number }> = ({ x, y, f, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#8a7a4a" strokeWidth={3} strokeLinecap="round" fill="none">
    {[-40, -20, 0, 20, 40].map((a, i) => {
      const r = ((a - 90 + 4 * breeze(f, x + i * 10, i)) * Math.PI) / 180;
      return <path key={a} d={`M 0 0 Q ${Math.cos(r) * 14} ${Math.sin(r) * 18} ${Math.cos(r) * 30} ${Math.sin(r) * 34}`} />;
    })}
    <circle cx={-10} cy={-26} r={4} fill="#b7c46a" stroke="none" />
    <circle cx={12} cy={-30} r={4} fill="#b7c46a" stroke="none" />
  </g>
);
