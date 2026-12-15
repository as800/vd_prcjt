import React from "react";
import { interpolateColors, useCurrentFrame } from "remotion";
import { Goat, GOAT_COLORS, Grapes } from "./characters";
import {
  Layer,
  Lift,
  Paper,
  blob,
  clamp,
  grapeLeafPath,
  leafPath,
  mix,
  ridge,
  rng,
  smooth,
  type Pt,
  type Rise,
} from "./paper";

/* ================================================================ sky & light */

export type Sky = {
  readonly top: string;
  readonly bottom: string;
  readonly sun: string;
  /** Colour laid over the land (multiply), and how strongly. */
  readonly tint: string;
  readonly tintAmount: number;
  readonly stars: number;
};

export const DAWN: Sky = {
  top: "#9fc3d9",
  bottom: "#f6d7a9",
  sun: "#ffd677",
  tint: "#ffd9b0",
  tintAmount: 0.25,
  stars: 0,
};
export const DAY: Sky = {
  top: "#8ec5e0",
  bottom: "#e9f0d9",
  sun: "#ffe08a",
  tint: "#ffffff",
  tintAmount: 0,
  stars: 0,
};
export const NIGHT: Sky = {
  top: "#141a3a",
  bottom: "#3b3f6b",
  sun: "#f3edd2",
  tint: "#33407a",
  tintAmount: 0.62,
  stars: 1,
};
export const SUNSET: Sky = {
  top: "#4d3f78",
  bottom: "#f59a5b",
  sun: "#ffb257",
  tint: "#ff9b5e",
  tintAmount: 0.38,
  stars: 0.25,
};
export const GREY: Sky = {
  top: "#a9b8c2",
  bottom: "#e3dccb",
  sun: "#f6e2a8",
  tint: "#9aa3b5",
  tintAmount: 0.2,
  stars: 0,
};

export const mixSky = (a: Sky, b: Sky, t: number): Sky => {
  const c = (x: string, y: string) => interpolateColors(t, [0, 1], [x, y]);
  return {
    top: c(a.top, b.top),
    bottom: c(a.bottom, b.bottom),
    sun: c(a.sun, b.sun),
    tint: c(a.tint, b.tint),
    tintAmount: mix(a.tintAmount, b.tintAmount, t),
    stars: mix(a.stars, b.stars, t),
  };
};

const STAR_PTS: Pt[] = (() => {
  const r = rng(77);
  return Array.from(
    { length: 40 },
    () => [r() * 2600 - 340, r() * 520 - 80] as Pt,
  );
})();

export const SkyBackdrop: React.FC<{
  readonly sky: Sky;
  readonly sunX?: number;
  readonly sunY?: number;
  readonly moon?: number;
}> = ({ sky, sunX = 1450, sunY = 260, moon = 0 }) => {
  const frame = useCurrentFrame();
  const id = `sky-${sky.top.replace(/[^a-z0-9]/gi, "")}-${sky.bottom.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <Layer depth={0}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.top} />
          <stop offset="1" stopColor={sky.bottom} />
        </linearGradient>
      </defs>
      <rect x={-600} y={-400} width={3200} height={1700} fill={`url(#${id})`} />
      {sky.stars > 0.02
        ? STAR_PTS.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={2 + (i % 3)}
              fill="#fff6d8"
              opacity={sky.stars * (0.55 + 0.45 * Math.sin(frame / 9 + i))}
            />
          ))
        : null}
      {moon > 0.01 ? (
        <g opacity={moon}>
          <Sun x={480} y={200} color="#f6efd6" moon r={52} />
        </g>
      ) : null}
      <Sun x={sunX} y={sunY} color={sky.sun} />
    </Layer>
  );
};

export const Sun: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly color: string;
  readonly moon?: boolean;
  readonly r?: number;
}> = ({ x, y, color, moon = false, r = 70 }) => {
  const frame = useCurrentFrame();
  if (moon) {
    return (
      <g>
        <circle cx={x} cy={y} r={r * 1.8} fill="#fff6d8" opacity={0.12} />
        <Paper
          d={`M ${x} ${y - r} A ${r} ${r} 0 1 0 ${x + r * 0.6} ${y + r * 0.8} A ${r * 0.85} ${r * 0.85} 0 1 1 ${x} ${y - r} Z`}
          fill={color}
          lift={1}
        />
      </g>
    );
  }
  const rays = Array.from({ length: 14 }, (_, i) => i);
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2.6} fill={color} opacity={0.18} />
      <circle cx={x} cy={y} r={r * 1.8} fill={color} opacity={0.22} />
      <g transform={`rotate(${frame * 0.15} ${x} ${y})`}>
        <Lift level={1}>
          {rays.map((i) => {
            const a = (i / rays.length) * Math.PI * 2;
            const a1 = a - 0.09;
            const a2 = a + 0.09;
            const r1 = r * 1.15;
            const r2 = r * (i % 2 ? 1.55 : 1.75);
            return (
              <path
                key={i}
                d={`M ${x + Math.cos(a1) * r1} ${y + Math.sin(a1) * r1} L ${x + Math.cos(a) * r2} ${y + Math.sin(a) * r2} L ${x + Math.cos(a2) * r1} ${y + Math.sin(a2) * r1} Z`}
                fill={color}
              />
            );
          })}
        </Lift>
      </g>
      <Paper
        d={`M ${x} ${y - r} a ${r} ${r} 0 1 0 0.1 0 Z`}
        fill={color}
        lift={2}
      />
      <circle cx={x} cy={y} r={r * 0.72} fill="#ffffff" opacity={0.18} />
    </g>
  );
};

export const Cloud: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color?: string;
  readonly seed?: number;
}> = ({ x, y, s = 1, color = "#fbf3e2", seed = 1 }) => {
  const r = rng(seed);
  const puffs = Array.from({ length: 5 }, (_, i) => [
    (i - 2) * 46 + (r() - 0.5) * 20,
    -Math.sin(((i + 0.5) / 5) * Math.PI) * 34 + (r() - 0.5) * 10,
    34 + r() * 22,
  ]);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Lift level={2}>
        {puffs.map(([px, py, pr], i) => (
          <circle key={i} cx={px} cy={py} r={pr} fill={color} />
        ))}
        <rect x={-120} y={-10} width={240} height={32} rx={16} fill={color} />
      </Lift>
    </g>
  );
};

/** A full-frame colour wash over the land, for dawn, night and sunset light. */
export const Tint: React.FC<{ readonly sky: Sky }> = ({ sky }) =>
  sky.tintAmount > 0.01 ? (
    <rect
      x={-200}
      y={-200}
      width={2320}
      height={1480}
      fill={sky.tint}
      opacity={sky.tintAmount}
      style={{ mixBlendMode: "multiply" }}
    />
  ) : null;

/* ================================================================ land */

export const House: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly dome?: boolean;
  readonly color?: string;
}> = ({ x, y, s = 1, dome = false, color = "#f2e6cf" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Lift level={1}>
      <rect x={-34} y={-56} width={68} height={56} fill={color} />
      {dome ? (
        <path d="M -26 -56 C -26 -96 26 -96 26 -56 Z" fill="#e8d3aa" />
      ) : (
        <rect x={-38} y={-62} width={76} height={8} fill="#e5d6b8" />
      )}
      <path d="M -8 0 L -8 -24 Q 0 -34 8 -24 L 8 0 Z" fill="#8a6a4a" />
      <rect x={-26} y={-44} width={10} height={12} rx={5} fill="#8a6a4a" />
      <rect x={16} y={-44} width={10} height={12} rx={5} fill="#8a6a4a" />
    </Lift>
  </g>
);

export const LollipopTree: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color?: string;
  readonly seed?: number;
}> = ({ x, y, s = 1, color = "#6f8a45", seed = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Lift level={1}>
      <path d="M -3 0 L -4 -40 L 4 -40 L 3 0 Z" fill="#6b5137" />
      <path d={blob(0, -58, 26, 22, seed, 0.15, 8)} fill={color} />
    </Lift>
  </g>
);

export const Cypress: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
}> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Paper
      d="M 0 -170 C 26 -120 30 -40 6 0 L -6 0 C -30 -40 -26 -120 0 -170 Z"
      fill="#4f6b3a"
      lift={1}
    />
  </g>
);

export const Palm: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly seed?: number;
}> = ({ x, y, s = 1, seed = 1 }) => {
  const frame = useCurrentFrame();
  const w = Math.sin(frame / 50 + seed) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Lift level={1}>
        <path
          d="M -8 0 C -4 -80 4 -160 14 -230 L 24 -228 C 14 -160 8 -80 8 0 Z"
          fill="#8a6a48"
        />
        <g transform={`translate(19 -232) rotate(${w})`}>
          {[-150, -115, -80, -45, -10, 25].map((a, i) => (
            <g key={i} transform={`rotate(${a})`}>
              <path
                d="M 0 0 C 40 -18 80 -10 110 18 C 80 2 40 0 0 6 Z"
                fill={i % 2 ? "#5e8a3c" : "#6f9a48"}
              />
            </g>
          ))}
        </g>
      </Lift>
    </g>
  );
};

/** Distant mountains, village and hills behind the garden. */
export const Distance: React.FC<{
  readonly rise?: (i: number) => Rise | undefined;
  readonly herd?: number;
}> = ({ rise, herd = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <Layer depth={0.12} rise={rise?.(0)}>
        <Paper
          d={ridge(-500, 2500, 560, 3, [
            [50, 900],
            [22, 340],
          ])}
          fill="#a7a9c9"
          lift={2}
          shade
        />
      </Layer>
      <Layer depth={0.22} rise={rise?.(1)}>
        <Paper
          d={ridge(-500, 2500, 620, 5, [
            [26, 700],
            [12, 260],
          ])}
          fill="#b9bf93"
          lift={2}
          shade
        />
        {[1180, 1250, 1320, 1400, 1460].map((x, i) => (
          <House
            key={x}
            x={x}
            y={610 - i * 3 + (i % 2) * 6}
            s={0.55}
            dome={i % 2 === 1}
          />
        ))}
        <Cypress x={1130} y={612} s={0.5} />
        <Cypress x={1520} y={606} s={0.45} />
      </Layer>
      <Layer depth={0.35} rise={rise?.(2)}>
        <Paper
          d={ridge(-500, 2600, 680, 9, [
            [30, 820],
            [10, 230],
          ])}
          fill="#a6b678"
          lift={2}
          shade
        />
        {[-200, 60, 260, 520, 760, 1700, 1900, 2150].map((x, i) => (
          <LollipopTree
            key={x}
            x={x}
            y={690 + (i % 3) * 8}
            s={0.75}
            seed={i + 30}
            color={i % 2 ? "#7d9550" : "#6a8442"}
          />
        ))}
      </Layer>
      <Layer depth={0.55} rise={rise?.(3)}>
        <Paper
          d={ridge(-600, 2700, 750, 13, [
            [22, 640],
            [9, 180],
          ])}
          fill="#93a862"
          lift={2}
          shade
        />
        {/* The flock, grazing far away on the hill */}
        {herd > 0
          ? [0, 1, 2, 3, 4, 5].map((i) => (
              <g key={i} opacity={herd}>
                <Goat
                  x={1700 + i * 52 + (i % 2) * 16}
                  y={752 - (i % 3) * 6}
                  s={0.3}
                  color={GOAT_COLORS[i][0]}
                  patch={GOAT_COLORS[i][1]}
                  graze={(Math.sin(frame / 25 + i * 2) + 1) / 2}
                  seed={i + 5}
                  flip={i % 2 === 0}
                />
              </g>
            ))
          : null}
      </Layer>
    </>
  );
};

/* ================================================================ garden plants */

export type GardenState = {
  /** Foliage, 0 bare .. 1 lush. */
  readonly leaf: number;
  /** Grapes and olives, 0..1. */
  readonly fruit: number;
  /** Damage: posts lean, beams sag, debris on the ground. */
  readonly broken: number;
  /** While > 0, foliage above `leaf` is shown falling (0..1 progress). */
  readonly fall?: number;
};

export const LUSH: GardenState = { leaf: 1, fruit: 1, broken: 0 };
export const RUINED: GardenState = { leaf: 0.28, fruit: 0, broken: 1 };

type VineLeaf = {
  x: number;
  dy: number;
  rank: number;
  rot: number;
  size: number;
  tone: number;
};

const vineLeaves = (x0: number, x1: number, seed: number): VineLeaf[] => {
  const r = rng(seed);
  const out: VineLeaf[] = [];
  for (let x = x0 + 10; x < x1; x += 19) {
    out.push({
      x: x + (r() - 0.5) * 16,
      dy: (r() - 0.3) * 56,
      rank: r(),
      rot: (r() - 0.5) * 70,
      size: 0.85 + r() * 0.55,
      tone: r(),
    });
  }
  return out;
};

const growth = (level: number, rank: number) =>
  Math.max(0, Math.min(1, (level - rank) * 5));

export const VineRow: React.FC<{
  readonly x0: number;
  readonly x1: number;
  readonly y: number;
  readonly s?: number;
  readonly st: GardenState;
  readonly seed?: number;
}> = ({ x0, x1, y, s = 1, st, seed = 1 }) => {
  const frame = useCurrentFrame();
  const h = 190;
  const posts: { x: number; tilt: number }[] = [];
  const r = rng(seed);
  for (let x = x0; x <= x1 + 1; x += 240) {
    const lean = (r() - 0.5) * 2;
    posts.push({ x, tilt: st.broken * lean * 14 });
  }
  const tops: Pt[] = posts.map((p) => {
    const a = (p.tilt * Math.PI) / 180;
    return [p.x + Math.sin(a) * h, -Math.cos(a) * h];
  });
  // Beam height at any x, with a sag where the row was trampled.
  const sagAt = (i: number) => (i % 2 === 1 ? 46 : 18) * st.broken;
  const beamY = (x: number) => {
    let i = 0;
    while (i < tops.length - 2 && x > tops[i + 1][0]) {
      i++;
    }
    const [ax, ay] = tops[i];
    const [bx, by] = tops[i + 1] ?? tops[i];
    const t = Math.max(0, Math.min(1, (x - ax) / Math.max(1, bx - ax)));
    return mix(ay, by, t) + Math.sin(t * Math.PI) * sagAt(i);
  };
  const beamPts: Pt[] = [];
  for (let x = tops[0][0]; x <= tops[tops.length - 1][0]; x += 30) {
    beamPts.push([x, beamY(x)]);
  }
  const leaves = vineLeaves(x0, x1, seed + 100);
  const clusters = leaves.filter((_, i) => i % 4 === 2);
  const fall = st.fall ?? 0;
  const ground = 0;
  const debris = rng(seed + 9);
  const wind = Math.sin(frame / 30 + seed) * 2;

  return (
    <g transform={`translate(0 ${y}) scale(${s}) translate(0 0)`}>
      {/* Debris on the ground */}
      {st.broken > 0.01 ? (
        <g opacity={st.broken}>
          {Array.from({ length: Math.round((x1 - x0) / 34) }, (_, i) => {
            const dx = x0 + debris() * (x1 - x0);
            const rot = debris() * 360;
            const tone = debris();
            return tone > 0.7 ? (
              <ellipse
                key={i}
                cx={dx}
                cy={ground - 4 + debris() * 14}
                rx={12}
                ry={4}
                fill="#5b2d5e"
                opacity={0.75}
              />
            ) : (
              <g
                key={i}
                transform={`translate(${dx} ${ground + debris() * 14}) rotate(${rot}) scale(${0.55 + debris() * 0.3})`}
              >
                <path
                  d={grapeLeafPath(20)}
                  fill={tone > 0.35 ? "#a08a43" : "#7c8a3c"}
                />
              </g>
            );
          })}
        </g>
      ) : null}
      {/* Posts and beam */}
      <Lift level={2}>
        {posts.map((p, i) => (
          <g key={i} transform={`translate(${p.x} 0) rotate(${p.tilt})`}>
            <path
              d={`M -7 4 L -6 ${-h - 6} L 6 ${-h - 6} L 7 4 Z`}
              fill="#7b5634"
            />
          </g>
        ))}
        <path
          d={smooth(beamPts)}
          stroke="#8a6340"
          strokeWidth={9}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={smooth(
            beamPts.map(
              ([bx, by], i) => [bx, by + Math.sin(i * 1.3) * 6 - 2] as Pt,
            ),
          )}
          stroke="#5f6e2e"
          strokeWidth={4}
          fill="none"
        />
      </Lift>
      {/* Leaves and grapes */}
      <Lift level={2}>
        {clusters.map((c, i) => {
          const present = growth(st.fruit, c.rank);
          const falling = fall > 0 && present === 0 && c.rank < 1;
          const p = falling
            ? Math.max(0, Math.min(1, (fall - c.rank * 0.4) / 0.45))
            : 0;
          if (!falling && present <= 0) {
            return null;
          }
          if (falling && p >= 1) {
            return null;
          }
          const by = beamY(c.x) + 26;
          const yy = falling ? mix(by, ground - 10, p * p) : by;
          return (
            <g key={`g${i}`} opacity={falling ? 1 - p * 0.3 : 1}>
              <Grapes x={c.x} y={yy} s={(falling ? 1 : present) * 1.1} />
            </g>
          );
        })}
        {leaves.map((l, i) => {
          const present = growth(st.leaf, l.rank);
          const falling = fall > 0 && present === 0;
          const p = falling
            ? Math.max(0, Math.min(1, (fall - l.rank * 0.45) / 0.45))
            : 0;
          if (!falling && present <= 0) {
            return null;
          }
          if (falling && p >= 1) {
            return null;
          }
          const by = beamY(l.x) + l.dy * 0.5;
          const yy = falling ? mix(by, ground - 6, p * p) : by;
          const xx = falling ? l.x + Math.sin(p * 9 + i) * 26 * p : l.x;
          const yellow = st.broken * (l.rank > 0.12 ? 0.7 : 0.2);
          const base = l.tone > 0.5 ? "#6e8f3a" : "#86a447";
          const col = interpolateColors(yellow, [0, 1], [base, "#b39b48"]);
          const sc =
            (falling ? 1 : Math.min(1, present)) *
            l.size *
            (1 - st.broken * 0.12);
          return (
            <g
              key={i}
              transform={`translate(${xx} ${yy}) rotate(${l.rot + wind + (falling ? p * 240 : 0)}) scale(${sc})`}
            >
              <path d={grapeLeafPath(19)} fill={col} />
              {st.broken > 0.3 && l.tone > 0.6 ? (
                <circle cx={4} cy={-3} r={4} fill="#3b2a1c" opacity={0.6} />
              ) : null}
            </g>
          );
        })}
      </Lift>
    </g>
  );
};

export const OliveTree: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly st: GardenState;
  readonly seed?: number;
}> = ({ x, y, s = 1, st, seed = 1 }) => {
  const frame = useCurrentFrame();
  const r = rng(seed);
  const crowns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      cx: Math.cos(a) * 95 + (r() - 0.5) * 30,
      cy: -290 + Math.sin(a) * 60 + (r() - 0.5) * 20,
      rx: 62 + r() * 26,
      ry: 44 + r() * 16,
      rank: r(),
      seed: seed * 10 + i,
    };
  });
  crowns.push({
    cx: 0,
    cy: -300,
    rx: 110,
    ry: 66,
    rank: 0,
    seed: seed * 10 + 9,
  });
  const fall = st.fall ?? 0;
  const snap = st.broken * 68;
  const wind = Math.sin(frame / 40 + seed) * 1.2;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Lift level={2}>
        <path
          d="M -30 0 C -18 -60 -34 -120 -14 -170 C -30 -200 -60 -220 -80 -250 L -70 -258 C -44 -230 -20 -214 -4 -196 C 6 -226 26 -250 54 -262 L 60 -252 C 34 -236 18 -206 16 -170 C 30 -120 22 -60 34 0 Z"
          fill="#7e6a55"
        />
        <path
          d="M -10 -120 C -2 -100 4 -80 0 -40"
          stroke="#5e4e3e"
          strokeWidth={4}
          fill="none"
        />
      </Lift>
      <g transform={`rotate(${wind} 0 -200)`}>
        <Lift level={2}>
          {crowns.map((c, i) => {
            const present = growth(st.leaf + 0.15, c.rank);
            const falling = fall > 0 && present === 0;
            const p = falling
              ? Math.max(0, Math.min(1, (fall - c.rank * 0.4) / 0.5))
              : 0;
            if (!falling && present <= 0) {
              return null;
            }
            const sc = falling ? 1 - p : present;
            return (
              <g
                key={i}
                transform={`translate(${c.cx} ${c.cy + p * 80}) scale(${Math.max(0.01, sc)})`}
                opacity={falling ? 1 - p : 1}
              >
                <path
                  d={blob(0, 0, c.rx, c.ry, c.seed, 0.16, 9)}
                  fill={i % 2 ? "#8c9c62" : "#7a8c55"}
                />
                <path
                  d={blob(
                    -c.rx * 0.2,
                    -c.ry * 0.25,
                    c.rx * 0.55,
                    c.ry * 0.45,
                    c.seed + 3,
                    0.2,
                    7,
                  )}
                  fill="#a6b47e"
                  opacity={0.7}
                />
                {st.fruit > c.rank
                  ? [0, 1, 2].map((k) => (
                      <ellipse
                        key={k}
                        cx={(k - 1) * c.rx * 0.45}
                        cy={c.ry * 0.35 - (k % 2) * 10}
                        rx={6}
                        ry={8}
                        fill="#3d3550"
                      />
                    ))
                  : null}
              </g>
            );
          })}
        </Lift>
        {/* A branch the goats broke: it hangs down when the garden is ruined */}
        <g transform={`translate(54 -258) rotate(${snap})`}>
          <Lift level={2}>
            <path d="M 0 -4 L 120 -40 L 122 -30 L 0 6 Z" fill="#7e6a55" />
            {st.leaf > 0.2 || st.broken < 0.5 ? (
              <path
                d={blob(118, -46, 52, 32, seed + 50, 0.18, 8)}
                fill={st.broken > 0.5 ? "#a39b5c" : "#8c9c62"}
              />
            ) : null}
          </Lift>
        </g>
      </g>
    </g>
  );
};

export const GrassTufts: React.FC<{
  readonly x0: number;
  readonly x1: number;
  readonly y: number;
  readonly seed?: number;
  readonly color?: string;
}> = ({ x0, x1, y, seed = 1, color = "#5f7f37" }) => {
  const frame = useCurrentFrame();
  const r = rng(seed);
  const tufts: { x: number; s: number; flower: number }[] = [];
  for (let x = x0; x < x1; x += 90 + r() * 80) {
    tufts.push({ x, s: 0.7 + r() * 0.6, flower: r() });
  }
  return (
    <Lift level={2}>
      {tufts.map((t, i) => (
        <g
          key={i}
          transform={`translate(${t.x} ${y + (i % 3) * 14}) scale(${t.s}) rotate(${Math.sin(frame / 25 + i) * 2})`}
        >
          {[-24, -10, 4, 18].map((a, k) => (
            <g key={k} transform={`rotate(${a})`}>
              <path
                d={leafPath(60 + k * 6, 7)}
                fill={k % 2 ? color : "#7b9a45"}
              />
            </g>
          ))}
          {t.flower > 0.6 ? (
            <g transform="translate(14 -58)">
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse
                  key={a}
                  cx={0}
                  cy={-7}
                  rx={4}
                  ry={7}
                  fill={t.flower > 0.8 ? "#e86a50" : "#f3c64b"}
                  transform={`rotate(${a})`}
                />
              ))}
              <circle r={4} fill="#fff1c8" />
            </g>
          ) : null}
        </g>
      ))}
    </Lift>
  );
};

/** Stones for the foreground. */
export const Stones: React.FC<{ readonly pts: readonly Pt[] }> = ({ pts }) => (
  <Lift level={2}>
    {pts.map(([x, y], i) => (
      <path
        key={i}
        d={blob(x, y, 30 + (i % 3) * 12, 18 + (i % 2) * 6, i + 40, 0.12, 7)}
        fill={i % 2 ? "#a49a8a" : "#b9ae9c"}
      />
    ))}
  </Lift>
);

/**
 * The garden of Pak Hamid, wide shot. `children` are drawn on the ground plane
 * (depth 1), in front of the vine rows and behind the foreground grass.
 */
export const Garden: React.FC<{
  readonly sky: Sky;
  readonly st: GardenState;
  readonly sunX?: number;
  readonly sunY?: number;
  readonly moon?: number;
  readonly herd?: number;
  readonly rise?: (i: number) => Rise | undefined;
  readonly children?: React.ReactNode;
  readonly front?: React.ReactNode;
}> = ({ sky, st, sunX, sunY, moon, herd, rise, children, front }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <SkyBackdrop sky={sky} sunX={sunX} sunY={sunY} moon={moon} />
      <Layer depth={0.06}>
        <Cloud
          x={300 + ((frame * 0.25) % 2600) - 300}
          y={170}
          s={1.1}
          seed={2}
        />
        <Cloud
          x={1100 + ((frame * 0.18) % 2600) - 1300}
          y={120}
          s={0.8}
          seed={4}
        />
        <Cloud
          x={1900 + ((frame * 0.21) % 2600) - 2200}
          y={230}
          s={0.95}
          seed={6}
        />
      </Layer>
      <Distance rise={rise} herd={herd} />
      <Layer depth={0.8} rise={rise?.(4)}>
        <Paper
          d={ridge(-700, 2700, 790, 17, [
            [14, 520],
            [6, 140],
          ])}
          fill="#b49563"
          lift={2}
          shade
        />
        <VineRow x0={-380} x1={1340} y={800} s={0.8} st={st} seed={3} />
        <OliveTree x={1640} y={805} s={0.78} st={st} seed={8} />
      </Layer>
      <Layer depth={1} rise={rise?.(5)}>
        <Paper
          d={ridge(-900, 2900, 860, 23, [
            [10, 600],
            [5, 150],
          ])}
          fill="#c4a46e"
          lift={3}
          shade
        />
        {[0, 1, 2, 3, 4].map((k) => (
          <path
            key={k}
            d={`M -900 ${904 + k * 40} C 0 ${896 + k * 46} 900 ${914 + k * 40} 2900 ${900 + k * 44}`}
            stroke="#a9895a"
            strokeWidth={3}
            fill="none"
            opacity={0.55}
            strokeDasharray={k % 2 ? "40 18" : "70 24"}
          />
        ))}
        <path
          d="M -900 1100 C 300 1000 700 900 1100 870 C 1400 850 1700 860 2900 870 L 2900 960 C 1700 950 1400 960 1100 980 C 700 1010 300 1080 -900 1200 Z"
          fill="#d9c08f"
          opacity={0.75}
        />
        <OliveTree x={240} y={880} s={1.0} st={st} seed={5} />
        <VineRow x0={560} x1={2200} y={880} s={1} st={st} seed={11} />
        {children}
      </Layer>
      <Layer depth={1.35} rise={rise?.(6)}>
        <GrassTufts x0={-500} x1={2600} y={1050} seed={4} />
        <Stones
          pts={[
            [120, 1068],
            [1720, 1060],
            [980, 1090],
          ]}
        />
        {front}
      </Layer>
      <Tint sky={sky} />
    </>
  );
};

/* ================================================================ palace */

const archPath = (
  cx: number,
  w: number,
  top: number,
  spring: number,
  bottom: number,
) => {
  const l = cx - w / 2;
  const r = cx + w / 2;
  return `M ${l} ${bottom} L ${l} ${spring} C ${l} ${spring - w * 0.55} ${cx - w * 0.12} ${top + 14} ${cx} ${top} C ${cx + w * 0.12} ${top + 14} ${r} ${spring - w * 0.55} ${r} ${spring} L ${r} ${bottom} Z`;
};

export const ARCHES = [380, 960, 1540];
const ARCH_W = 300;
const ARCH_TOP = 190;
const ARCH_SPRING = 400;
export const FLOOR_Y = 770;

/** What is seen through the arches: a sunny courtyard with palms and the flock. */
const Courtyard: React.FC<{ readonly goats: boolean }> = ({ goats }) => {
  const frame = useCurrentFrame();
  return (
    <Layer depth={0.35}>
      <defs>
        <linearGradient id="courtSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc6e2" />
          <stop offset="1" stopColor="#f3ead0" />
        </linearGradient>
      </defs>
      <rect
        x={-500}
        y={-200}
        width={2900}
        height={1200}
        fill="url(#courtSky)"
      />
      <Cloud x={500 + ((frame * 0.2) % 1800) - 400} y={220} s={0.7} seed={9} />
      <Cloud
        x={1500 + ((frame * 0.15) % 1800) - 900}
        y={170}
        s={0.6}
        seed={12}
      />
      <Paper
        d={ridge(-500, 2600, 600, 31, [[18, 600]])}
        fill="#e3c99a"
        lift={1}
      />
      <rect x={-500} y={560} width={2900} height={30} fill="#d9bb87" />
      <Palm x={250} y={700} s={1.1} seed={1} />
      <Palm x={1100} y={690} s={0.95} seed={2} />
      <Palm x={1880} y={700} s={1.15} seed={3} />
      <Paper
        d={ridge(-500, 2600, 690, 33, [[8, 300]])}
        fill="#9db36a"
        lift={2}
      />
      {goats
        ? [
            [1360, 742, 0],
            [1470, 752, 1],
            [1610, 744, 2],
            [1730, 756, 3],
            [440, 748, 4],
            [560, 752, 5],
          ].map(([gx, gy, i]) => (
            <Goat
              key={i}
              x={gx}
              y={gy}
              s={0.42}
              color={GOAT_COLORS[i][0]}
              patch={GOAT_COLORS[i][1]}
              graze={Math.max(0, Math.sin(frame / 30 + i * 1.7)) ** 0.5}
              flip={i % 2 === 1}
              seed={i + 20}
            />
          ))
        : null}
    </Layer>
  );
};

export const Lantern: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly seed?: number;
}> = ({ x, y, seed = 1 }) => {
  const frame = useCurrentFrame();
  const sw = Math.sin(frame / 45 + seed) * 2;
  return (
    <g transform={`rotate(${sw} ${x} -100)`}>
      <path
        d={`M ${x} -100 L ${x} ${y - 60}`}
        stroke="#5d4630"
        strokeWidth={3}
      />
      <circle
        cx={x}
        cy={y}
        r={80}
        fill="url(#glow)"
        opacity={0.35 + Math.sin(frame / 7 + seed) * 0.04}
      />
      <Lift level={2}>
        <path
          d={`M ${x - 10} ${y - 62} L ${x + 10} ${y - 62} L ${x + 26} ${y - 30} L ${x - 26} ${y - 30} Z`}
          fill="#b58a3c"
        />
        <path
          d={`M ${x - 26} ${y - 30} L ${x + 26} ${y - 30} L ${x + 22} ${y + 26} L ${x - 22} ${y + 26} Z`}
          fill="#f3c86a"
        />
        <path
          d={`M ${x - 12} ${y - 22} L ${x + 12} ${y - 22} L ${x + 10} ${y + 18} L ${x - 10} ${y + 18} Z`}
          fill="#fff0c2"
        />
        <path
          d={`M ${x - 22} ${y + 26} L ${x + 22} ${y + 26} L ${x} ${y + 50} Z`}
          fill="#b58a3c"
        />
      </Lift>
    </g>
  );
};

export const Throne: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly front?: boolean;
}> = ({ x, y, front = false }) =>
  front ? (
    <Lift level={2}>
      {/* Armrest in front of the seated king */}
      <path
        d={`M ${x - 104} ${y - 128} L ${x - 60} ${y - 128} L ${x - 60} ${y - 110} L ${x - 104} ${y - 110} Z`}
        fill="#d9a441"
      />
      <path
        d={`M ${x - 100} ${y - 112} L ${x - 92} ${y - 84} L ${x - 80} ${y - 84} L ${x - 76} ${y - 112} Z`}
        fill="#c08c34"
      />
      <circle cx={x - 104} cy={y - 119} r={12} fill="#e8bd5c" />
    </Lift>
  ) : (
    <Lift level={3}>
      <path
        d={`M ${x - 88} ${y} L ${x - 88} ${y - 250} C ${x - 88} ${y - 330} ${x - 20} ${y - 360} ${x} ${y - 390} C ${x + 20} ${y - 360} ${x + 88} ${y - 330} ${x + 88} ${y - 250} L ${x + 88} ${y} Z`}
        fill="#d9a441"
      />
      <path
        d={`M ${x - 64} ${y - 90} L ${x - 64} ${y - 240} C ${x - 64} ${y - 300} ${x - 16} ${y - 320} ${x} ${y - 346} C ${x + 16} ${y - 320} ${x + 64} ${y - 300} ${x + 64} ${y - 240} L ${x + 64} ${y - 90} Z`}
        fill="#8e2f3a"
      />
      <circle cx={x} cy={y - 280} r={16} fill="#e8bd5c" />
      <rect
        x={x - 110}
        y={y - 84}
        width={220}
        height={28}
        rx={8}
        fill="#b5302f"
      />
      <rect x={x - 100} y={y - 58} width={200} height={58} fill="#c08c34" />
      <path
        d={`M ${x - 80} ${y - 40} L ${x + 80} ${y - 40}`}
        stroke="#8e6a26"
        strokeWidth={4}
        strokeDasharray="12 10"
      />
    </Lift>
  );

/**
 * Nabi Dawud's audience hall. Layers from back to front; `stage` holds the
 * people on the floor (depth 1), `throneSeat` whoever sits on the throne.
 */
export const Hall: React.FC<{
  readonly goats?: boolean;
  readonly throneSeat?: React.ReactNode;
  readonly stage?: React.ReactNode;
  readonly front?: React.ReactNode;
  readonly beam?: number;
  /** Draw the armrest in front of whoever sits on the throne. */
  readonly armrest?: boolean;
}> = ({ goats = true, throneSeat, stage, front, beam = 1, armrest = true }) => {
  const frame = useCurrentFrame();
  const wall = `M -600 -300 L 2520 -300 L 2520 ${FLOOR_Y} L -600 ${FLOOR_Y} Z ${ARCHES.map(
    (a) => archPath(a, ARCH_W, ARCH_TOP, ARCH_SPRING, FLOOR_Y),
  ).join(" ")}`;
  const motes = rng(5);
  return (
    <>
      <Courtyard goats={goats} />
      <Layer depth={0.6}>
        <g filter="url(#lift3)">
          <path d={wall} fill="#d6b584" fillRule="evenodd" />
          <path d={wall} fill="url(#shadeV)" fillRule="evenodd" />
        </g>
        {ARCHES.map((a) => (
          <path
            key={a}
            d={archPath(a, ARCH_W + 26, ARCH_TOP - 16, ARCH_SPRING, FLOOR_Y)}
            fill="none"
            stroke="#ecd4a4"
            strokeWidth={16}
          />
        ))}
        {/* Frieze */}
        <Lift level={1}>
          <rect x={-600} y={96} width={3120} height={40} fill="#3f7f86" />
          {Array.from({ length: 70 }, (_, i) => (
            <path
              key={i}
              d={`M ${-600 + i * 46} 136 L ${-577 + i * 46} 104 L ${-554 + i * 46} 136 Z`}
              fill={i % 2 ? "#d9a441" : "#e9c98a"}
            />
          ))}
        </Lift>
        {/* Small star windows high in the wall */}
        {[670, 1250].map((wx) => (
          <path
            key={wx}
            d={`M ${wx} 20 L ${wx + 14} 44 L ${wx + 40} 46 L ${wx + 20} 64 L ${wx + 26} 90 L ${wx} 76 L ${wx - 26} 90 L ${wx - 20} 64 L ${wx - 40} 46 L ${wx - 14} 44 Z`}
            fill="#fff2c4"
          />
        ))}
      </Layer>
      {/* Light beams from the windows */}
      <Layer depth={0.7}>
        <g
          opacity={beam * (0.55 + Math.sin(frame / 50) * 0.05)}
          style={{ mixBlendMode: "screen" }}
        >
          <path
            d="M 1230 60 L 1290 60 L 1010 980 L 760 980 Z"
            fill="url(#beam)"
          />
          <path d="M 650 60 L 710 60 L 440 980 L 200 980 Z" fill="url(#beam)" />
        </g>
        {Array.from({ length: 26 }, (_, i) => {
          const bx = motes() * 400 + (i % 2 ? 820 : 260);
          const by =
            ((((motes() * 900 - frame * (0.4 + motes() * 0.5)) % 900) + 900) %
              900) +
            60;
          return (
            <circle
              key={i}
              cx={bx + Math.sin(frame / 30 + i) * 10}
              cy={by}
              r={2 + (i % 3)}
              fill="#fff4cf"
              opacity={0.5 * beam}
            />
          );
        })}
      </Layer>
      <Layer depth={0.75}>
        {[90, 670, 1250, 1830].map((cx) => (
          <Lift key={cx} level={3}>
            <rect
              x={cx - 34}
              y={150}
              width={68}
              height={FLOOR_Y - 150}
              fill="#e9d2a2"
            />
            <rect
              x={cx - 34}
              y={150}
              width={68}
              height={FLOOR_Y - 150}
              fill="url(#shadeV)"
            />
            <rect
              x={cx - 14}
              y={150}
              width={10}
              height={FLOOR_Y - 150}
              fill="#f6e6c2"
              opacity={0.6}
            />
            <path
              d={`M ${cx - 52} 150 L ${cx + 52} 150 L ${cx + 38} 180 L ${cx - 38} 180 Z`}
              fill="#c99d55"
            />
            <rect
              x={cx - 50}
              y={FLOOR_Y - 34}
              width={100}
              height={34}
              fill="#c99d55"
            />
          </Lift>
        ))}
      </Layer>
      <Layer depth={0.85}>
        <Lantern x={670} y={300} seed={1} />
        <Lantern x={1250} y={300} seed={2} />
      </Layer>
      <Layer depth={1}>
        {/* Floor, carpet, dais and throne */}
        <Paper
          d={`M -800 ${FLOOR_Y} L 2700 ${FLOOR_Y} L 2700 1500 L -800 1500 Z`}
          fill="#b98a58"
          lift={2}
          shade
        />
        {Array.from({ length: 26 }, (_, i) => (
          <path
            key={i}
            d={`M ${-800 + i * 140} ${FLOOR_Y} L ${-860 + i * 150} 1500`}
            stroke="#a77a4b"
            strokeWidth={3}
          />
        ))}
        <Lift level={1}>
          <rect x={-800} y={890} width={2150} height={86} fill="#9e2e2e" />
          <rect
            x={-800}
            y={898}
            width={2150}
            height={70}
            fill="none"
            stroke="#e0b356"
            strokeWidth={5}
            strokeDasharray="22 10"
          />
        </Lift>
        <Lift level={3}>
          <rect x={1340} y={846} width={900} height={40} fill="#c9a06a" />
          <rect x={1390} y={806} width={850} height={40} fill="#d7b07a" />
          <rect x={1440} y={770} width={800} height={36} fill="#e3c08c" />
        </Lift>
        <Throne x={1560} y={770} />
        {throneSeat}
        {armrest ? <Throne x={1560} y={770} front /> : null}
        {stage}
      </Layer>
      <Layer depth={1.3}>
        {/* Drapes framing the hall */}
        <Lift level={3}>
          <path
            d="M -300 -200 L 170 -200 C 120 0 60 180 -20 320 C -80 420 -160 470 -300 480 Z"
            fill="#8c2b35"
          />
          <path
            d="M -300 -200 L 90 -200 C 40 -20 -20 140 -100 260 L -300 300 Z"
            fill="#a8363f"
          />
          <path
            d="M 2220 -200 L 1750 -200 C 1800 0 1860 180 1940 320 C 2000 420 2080 470 2220 480 Z"
            fill="#8c2b35"
          />
          <path
            d="M 2220 -200 L 1830 -200 C 1880 -20 1940 140 2020 260 L 2220 300 Z"
            fill="#a8363f"
          />
          <path
            d="M -300 -120 Q 960 -10 2220 -120 L 2220 -200 L -300 -200 Z"
            fill="#7a2430"
          />
        </Lift>
        <path
          d="M -300 -120 Q 960 -10 2220 -120"
          stroke="#e0b356"
          strokeWidth={6}
          fill="none"
          strokeDasharray="4 14"
        />
        {front}
      </Layer>
    </>
  );
};

/* ================================================================ other props */

/** A hoof print: two halves of a split hoof pressed into the soil. */
export const Hoof: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  readonly s?: number;
  readonly o?: number;
}> = ({ x, y, rot, s = 1, o = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
    <path
      d="M -7 6 C -24 6 -25 -18 -9 -40 C -5 -24 -4 -8 -7 6 Z"
      fill="#d8bb8a"
      transform="scale(1.18)"
    />
    <path
      d="M 7 6 C 24 6 25 -18 9 -40 C 5 -24 4 -8 7 6 Z"
      fill="#d8bb8a"
      transform="scale(1.18)"
    />
    <path
      d="M -7 6 C -24 6 -25 -18 -9 -40 C -5 -24 -4 -8 -7 6 Z"
      fill="#5e4226"
    />
    <path d="M 7 6 C 24 6 25 -18 9 -40 C 5 -24 4 -8 7 6 Z" fill="#5e4226" />
  </g>
);

/** A measuring rope with knots between two hands. */
export const Rope: React.FC<{
  readonly a: Pt;
  readonly b: Pt;
  readonly slack?: number;
}> = ({ a, b, slack = 30 }) => {
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + slack];
  const d = `M ${a[0]} ${a[1]} Q ${mid[0]} ${mid[1] + slack} ${b[0]} ${b[1]}`;
  const knots = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 1) / 10;
    const x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * mid[0] + t * t * b[0];
    const y =
      (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * (mid[1] + slack) + t * t * b[1];
    return [x, y] as Pt;
  });
  return (
    <g>
      <path d={d} stroke="#c9a86a" strokeWidth={5} fill="none" />
      {knots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={5} fill="#8a6a3a" />
      ))}
    </g>
  );
};

export const Banner: React.FC<{
  readonly w: number;
  readonly h: number;
  readonly color?: string;
}> = ({ w, h, color = "#f4e6c4" }) => (
  <svg
    width={w + 160}
    height={h + 60}
    viewBox={`${-80} ${-20} ${w + 160} ${h + 60}`}
    style={{ position: "absolute", left: -80, top: -20, overflow: "visible" }}
  >
    <defs>
      <filter id="bannerShadow" x="-20%" y="-20%" width="140%" height="160%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="8" />
        <feOffset dx="6" dy="12" result="o" />
        <feColorMatrix
          in="o"
          type="matrix"
          values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.02  0 0 0 0.4 0"
          result="s"
        />
        <feMerge>
          <feMergeNode in="s" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <g filter="url(#bannerShadow)">
      <path
        d={`M -70 ${h * 0.25} L 10 ${h * 0.25} L 10 ${h + 20} L -70 ${h + 20} L -40 ${h * 0.62} Z`}
        fill="#c7954f"
      />
      <path
        d={`M ${w + 70} ${h * 0.25} L ${w - 10} ${h * 0.25} L ${w - 10} ${h + 20} L ${w + 70} ${h + 20} L ${w + 40} ${h * 0.62} Z`}
        fill="#c7954f"
      />
      <path d={`M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z`} fill={color} />
      <path
        d={`M 14 14 L ${w - 14} 14 L ${w - 14} ${h - 14} L 14 ${h - 14} Z`}
        fill="none"
        stroke="#c7954f"
        strokeWidth={3}
        strokeDasharray="14 8"
      />
    </g>
  </svg>
);

export { clamp };
