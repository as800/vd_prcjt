import React from "react";
import { loop01, noise, rand, wave } from "../buku/anim";
import { breeze, Butterfly, flutter, useUid } from "../buku/kit";
import { Card, FLOOR_H, FLOOR_W, Layer, useIsShadow } from "../buku/popup";
import { type Pt, sampleQuad, tapered, waterPath } from "../BukuPenguin/geom";
import type { Standing } from "./parts";

// ------------------------------------------------------------------ painted on the paper

/** The painted floor of a spread. */
export const FloorSvg: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => (
  <svg viewBox={`0 0 ${FLOOR_W} ${FLOOR_H}`} width={FLOOR_W} height={FLOOR_H} style={{ position: "absolute", inset: 0, display: "block" }}>
    {children}
  </svg>
);

/** A meadow: grass with mown-looking blobs, little strokes and scattered petals. */
export const Meadow: React.FC<{ readonly seed?: number; readonly night?: boolean }> = ({ seed = 0, night = false }) => {
  const id = useUid();
  const [c0, c1, blob, stroke] = night ? ["#4f8a78", "#5f9c7c", "#6aa886", "#3f7566"] : ["#8ccb6b", "#a9dc7c", "#bce68d", "#6fb255"];
  return (
    <g>
      <linearGradient id={`${id}-m`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={c0} />
        <stop offset="1" stopColor={c1} />
      </linearGradient>
      <rect width={FLOOR_W} height={FLOOR_H} fill={`url(#${id}-m)`} />
      {Array.from({ length: 15 }, (_, i) => (
        <ellipse
          key={i}
          cx={rand(seed + i * 2.3) * FLOOR_W}
          cy={rand(seed + i * 4.1) * FLOOR_H}
          rx={80 + rand(seed + i * 1.7) * 130}
          ry={34 + rand(seed + i * 3.7) * 50}
          fill={blob}
          opacity={0.42}
        />
      ))}
      {Array.from({ length: 90 }, (_, i) => {
        const x = rand(seed + i * 5.3 + 2) * FLOOR_W;
        const y = rand(seed + i * 7.9 + 1) * FLOOR_H;
        return <path key={i} d={`M ${x} ${y} q -3 -12 -8 -17 M ${x} ${y} q 1 -13 0 -20 M ${x} ${y} q 4 -11 9 -15`} stroke={stroke} strokeWidth={3} fill="none" strokeLinecap="round" />;
      })}
      {Array.from({ length: 26 }, (_, i) => (
        <circle key={i} cx={rand(seed + i * 3.9 + 7) * FLOOR_W} cy={rand(seed + i * 9.1 + 5) * FLOOR_H} r={5} fill={["#fff6d8", "#ffc7d3", "#ffe27a"][i % 3]} opacity={0.9} />
      ))}
    </g>
  );
};

/** Water with a sandy bank, soft depth, and bright ripple lines that drift with the current. */
export const Water: React.FC<{
  readonly d: string;
  readonly f: number;
  /** Extra waves, 0..1 (the river trembles). */
  readonly rough?: number;
  readonly night?: boolean;
  readonly seed?: number;
}> = ({ d, f, rough = 0, night = false, seed = 0 }) => {
  const id = useUid();
  const [shallow, deep, line, sand] = night ? ["#4b8fb0", "#2f6b97", "#bfe6f2", "#c9b98d"] : ["#7fd3e6", "#45afd6", "#e6fbff", "#f0dca6"];
  return (
    <g>
      <clipPath id={`${id}-w`}>
        <path d={d} />
      </clipPath>
      <path d={d} fill="none" stroke={sand} strokeWidth={44} strokeLinejoin="round" />
      <path d={d} fill="none" stroke="rgba(120,90,40,0.25)" strokeWidth={14} strokeLinejoin="round" />
      <path d={d} fill={shallow} />
      <g clipPath={`url(#${id}-w)`}>
        <path d={d} fill={deep} stroke={shallow} strokeWidth={76} strokeLinejoin="round" />
        {Array.from({ length: 46 }, (_, i) => {
          const y = 12 + rand(seed + i * 3.3) * (FLOOR_H - 20);
          const len = 40 + rand(seed + i * 1.9) * 90;
          const speed = 0.5 + rand(seed + i * 2.7) * 0.9;
          const x = ((rand(seed + i * 6.1) * 1900 + f * speed) % 1900) - 150;
          const amp = 5 + 14 * rough;
          const wob = wave(f, 40 - 24 * rough, i) * amp;
          const life = 0.45 + 0.55 * Math.abs(wave(f, 130, i * 2.1));
          return (
            <path
              key={i}
              d={`M ${x} ${y} q ${len * 0.25} ${-amp - wob * 0.4} ${len * 0.5} 0 t ${len * 0.5} 0`}
              stroke={line}
              strokeWidth={4.5}
              strokeLinecap="round"
              fill="none"
              opacity={0.75 * life}
            />
          );
        })}
        <path d={d} fill="none" stroke={line} strokeWidth={10 + 3 * wave(f, 80)} opacity={0.75} />
      </g>
    </g>
  );
};

/** Rings spreading on the water from a point (drawn on the paper). */
export const Rings: React.FC<{ readonly x: number; readonly y: number; readonly f: number; readonly size?: number; readonly strength?: number; readonly period?: number }> = ({
  x,
  y,
  f,
  size = 170,
  strength = 1,
  period = 84,
}) => (
  <g fill="none" stroke="#f2fdff">
    {[0, 1, 2].map((k) => {
      const u = loop01(f, period, (k * period) / 3);
      return <ellipse key={k} cx={x} cy={y} rx={size * (0.45 + 0.75 * u)} ry={size * (0.28 + 0.5 * u)} strokeWidth={8 * (1 - u) + 1} opacity={(1 - u) * strength} />;
    })}
  </g>
);

// ------------------------------------------------------------------ standing plants

const LEAF = ["#4f9f4c", "#6cba55", "#8fd06a"] as const;
const LEAF_NIGHT = ["#2f6d5c", "#3f8268", "#56997a"] as const;
const LEAF_LINE = "#2f6b38";

const blobPath = (r: number, n: number, seed: number, sx = 1, sy = 1) => {
  // a cloud-like outline of n bumps
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = r * (0.9 + 0.16 * rand(seed + (i % n) * 1.7));
    const x = Math.cos(a) * k * sx;
    const y = Math.sin(a) * k * sy;
    if (i === 0) d = `M ${x.toFixed(1)} ${y.toFixed(1)}`;
    else d += ` A ${(r * 0.36).toFixed(1)} ${(r * 0.36).toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} Z`;
};

/** Where the first branch of a tree is (to stand on), relative to its foot. */
export const treeBranch = (side: 1 | -1, s = 1): Pt => ({ x: side * 104 * s, y: 212 * s });

/** A big jungle tree with a branch, roots, a crown in three layers, and hanging vines. */
export const Tree: React.FC<
  Standing & {
    readonly f: number;
    readonly seed?: number;
    readonly night?: boolean;
    /** Side of the branch, and how far it bends down under a load, px. */
    readonly branch?: 1 | -1 | 0;
    readonly dip?: number;
    readonly fruit?: boolean;
  }
> = ({ f, seed = 0, night = false, branch = 0, dip = 0, fruit = false, ...card }) => {
  const c = night ? LEAF_NIGHT : LEAF;
  const line = night ? "#1f4a42" : LEAF_LINE;
  const bark = night ? "#5d4a45" : "#a4713f";
  const barkLine = night ? "#382a2a" : "#5f3c1f";
  const sway = 5 * breeze(f, card.x, seed);
  const bx = branch * 104;
  const by = -212 + dip;
  return (
    <Card w={420} h={520} foot={110} {...card}>
      <Layer>
        <path
          d={`M -62 0 Q -30 -12 -28 -90 Q -28 -220 -20 -320 L 22 -320 Q 26 -210 30 -90 Q 32 -12 66 0 Q 40 4 22 -8 Q 4 6 -16 -8 Q -34 4 -62 0 Z`}
          fill={bark}
          stroke={barkLine}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <path d="M -12 -40 Q -16 -110 -8 -170 M 12 -60 Q 8 -130 14 -200 M -2 -200 Q -4 -240 2 -280" stroke={barkLine} strokeWidth={3} fill="none" opacity={0.5} strokeLinecap="round" />
        {branch ? (
          <g>
            <path d={tapered(sampleQuad({ x: branch * 8, y: -168 }, { x: branch * 50, y: -204 }, { x: bx + branch * 34, y: by }, 8), (t) => 30 - 14 * t)} fill={bark} stroke={barkLine} strokeWidth={3.5} strokeLinejoin="round" />
            <g transform={`translate(${bx + branch * 40} ${by - 4}) rotate(${sway * 2})`}>
              {[-50, 10, 60].map((a) => (
                <path key={a} d="M 0 0 Q 16 -20 44 0 Q 16 16 0 0 Z" fill={c[1]} stroke={line} strokeWidth={2.5} transform={`rotate(${branch > 0 ? a : 180 - a})`} />
              ))}
            </g>
          </g>
        ) : null}
      </Layer>
      <Layer z={-10}>
        <g transform={`translate(${sway * 0.8} -372)`}>
          <path d={blobPath(150, 13, seed + 3, 1.18, 0.86)} fill={c[0]} stroke={line} strokeWidth={3.5} />
        </g>
      </Layer>
      <Layer z={16}>
        <g transform={`translate(${sway * 1.3 - 34} -388)`}>
          <path d={blobPath(104, 11, seed + 8, 1.14, 0.84)} fill={c[1]} stroke={line} strokeWidth={3} />
        </g>
        <g transform={`translate(${sway * 1.3 + 84} -340)`}>
          <path d={blobPath(74, 9, seed + 5, 1.12, 0.84)} fill={c[1]} stroke={line} strokeWidth={3} />
        </g>
        {[-96, 122].map((vx, i) => {
          const vs = 12 * breeze(f - 6, card.x + vx, seed + i);
          return (
            <g key={vx}>
              <path d={`M ${vx + sway} -318 Q ${vx + sway + vs * 0.4} -260 ${vx + vs} ${-206 + i * 26}`} stroke={line} strokeWidth={5} fill="none" strokeLinecap="round" />
              {[0.3, 0.6, 0.95].map((u, k) => (
                <ellipse key={u} cx={vx + sway * (1 - u) + vs * u * u + (k % 2 ? 9 : -9)} cy={-318 + (112 + i * -26) * u} rx={11} ry={6} fill={c[2]} stroke={line} strokeWidth={2} transform={`rotate(${k % 2 ? 24 : -24} ${vx} ${-318 + 112 * u})`} />
              ))}
            </g>
          );
        })}
      </Layer>
      <Layer z={34}>
        <g transform={`translate(${sway * 1.8 - 6} -420)`}>
          <path d={blobPath(66, 9, seed + 1, 1.2, 0.8)} fill={c[2]} stroke={line} strokeWidth={3} />
          <path d="M -34 -8 q 12 -14 26 -4 M 8 10 q 12 -14 26 -4 M -4 -30 q 10 -10 20 -2" stroke={c[1]} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
        {fruit
          ? [
              [-92, -356],
              [54, -330],
              [104, -372],
              [-30, -322],
            ].map(([x, y], i) => (
              <g key={x} transform={`translate(${x + sway * 1.5} ${y}) rotate(${6 * breeze(f - i * 4, x, seed)})`}>
                <circle cy={10} r={14} fill="#ff8b5c" stroke="#9c3f1f" strokeWidth={3} />
                <circle cx={-4} cy={5} r={4} fill="#ffc7a6" />
              </g>
            ))
          : null}
      </Layer>
    </Card>
  );
};

/** A banana plant: long paper leaves around a stem, and a bunch of bananas. */
export const Banana: React.FC<Standing & { readonly f: number; readonly seed?: number; readonly night?: boolean; readonly bunch?: boolean }> = ({
  f,
  seed = 0,
  night = false,
  bunch = true,
  ...card
}) => {
  const c = night ? LEAF_NIGHT : LEAF;
  const line = night ? "#1f4a42" : LEAF_LINE;
  const leaf = (a: number, L: number, i: number) => {
    const wob = a + 4 * breeze(f - i * 3, card.x + i * 20, seed + i);
    const r = (wob * Math.PI) / 180;
    const pts = sampleQuad(
      { x: 0, y: 0 },
      { x: Math.cos(r) * L * 0.6, y: Math.sin(r) * L * 0.6 - 30 },
      { x: Math.cos(r) * L, y: Math.sin(r) * L + 26 + Math.abs(Math.cos(r)) * 40 },
      14,
    );
    return (
      <g key={a}>
        <path d={tapered(pts, (t) => 10 + 46 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.95)) ** 0.8)} fill={c[i % 3]} stroke={line} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M 0 0 ${pts.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")}`} stroke="rgba(255,255,255,0.45)" strokeWidth={3.5} fill="none" />
      </g>
    );
  };
  return (
    <Card w={430} h={400} foot={70} {...card}>
      <Layer z={-8}>
        <g transform="translate(0 -196)">{[leaf(-150, 150, 0), leaf(-32, 156, 1), leaf(-92, 150, 2)]}</g>
      </Layer>
      <Layer>
        <path d="M -20 0 Q -12 -100 -12 -200 L 12 -200 Q 14 -100 22 0 Z" fill="#b8c96a" stroke={line} strokeWidth={3.5} />
        <path d="M -14 -50 Q 0 -40 16 -52 M -12 -104 Q 0 -94 14 -106 M -10 -150 Q 0 -142 12 -152" stroke={line} strokeWidth={3} fill="none" opacity={0.6} />
      </Layer>
      <Layer z={14}>
        <g transform="translate(0 -196)">{[leaf(-122, 140, 4), leaf(-60, 144, 3)]}</g>
        {bunch ? (
          <g transform={`translate(30 -168) rotate(${5 * breeze(f, card.x, seed)})`}>
            {[-16, 0, 16].map((x, i) => (
              <path key={x} d={`M ${x - 7} ${i === 1 ? 0 : 3} Q ${x - 16} 34 ${x + 3} 54 Q ${x + 12} 50 ${x + 8} 42 Q ${x + 2} 26 ${x + 8} 2 Z`} fill="#ffd84f" stroke="#a87a15" strokeWidth={3} strokeLinejoin="round" />
            ))}
            <path d="M -22 4 Q 0 -10 24 4" stroke="#7d6a24" strokeWidth={7} strokeLinecap="round" fill="none" />
          </g>
        ) : null}
      </Layer>
    </Card>
  );
};

/** A round bush in two layers, with a few flowers or berries. */
export const Bush: React.FC<Standing & { readonly f: number; readonly seed?: number; readonly night?: boolean; readonly blossom?: string }> = ({
  f,
  seed = 0,
  night = false,
  blossom,
  ...card
}) => {
  const c = night ? LEAF_NIGHT : LEAF;
  const line = night ? "#1f4a42" : LEAF_LINE;
  const sway = 3 * breeze(f, card.x, seed);
  return (
    <Card w={280} h={150} foot={190} {...card}>
      <Layer>
        <path
          d={`M -118 0 C -140 -44 -104 -78 ${-72 + sway} -70 C ${-60 + sway} -120 ${-6 + sway} -126 ${8 + sway} -96 C ${36 + sway} -124 ${92 + sway} -104 ${88 + sway} -66 C 126 -70 136 -26 116 0 Z`}
          fill={c[0]}
          stroke={line}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
      </Layer>
      <Layer z={20}>
        <path
          d={`M -90 0 C -104 -36 -70 -58 ${-46 + sway} -48 C ${-30 + sway} -80 ${22 + sway} -78 ${30 + sway} -50 C ${62 + sway} -66 98 -34 86 0 Z`}
          fill={c[1]}
          stroke={line}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {blossom
          ? [
              [-56, -26],
              [-14, -52],
              [36, -28],
              [66, -18],
            ].map(([x, y]) => (
              <g key={x} transform={`translate(${x + sway} ${y})`}>
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cy={-7} rx={5.5} ry={7.5} fill={blossom} transform={`rotate(${a})`} />
                ))}
                <circle r={4.5} fill="#ffe27a" />
              </g>
            ))
          : null}
      </Layer>
    </Card>
  );
};

/** Ferns or tall grass: pointed blades fanning out. */
export const Fern: React.FC<Standing & { readonly f: number; readonly seed?: number; readonly night?: boolean }> = ({ f, seed = 0, night = false, ...card }) => {
  const c = night ? LEAF_NIGHT : LEAF;
  const line = night ? "#1f4a42" : LEAF_LINE;
  return (
    <Card w={170} h={130} foot={70} {...card}>
      <Layer>
        {[-62, -36, -12, 14, 40, 66].map((a, i) => {
          const wob = a + 6 * breeze(f - i * 2, card.x, seed + i);
          const L = 100 - Math.abs(a) * 0.35 + 12 * rand(seed + i);
          return (
            <path key={a} transform={`rotate(${wob})`} d={`M -8 0 Q -13 ${-L * 0.55} 0 ${-L} Q 13 ${-L * 0.55} 8 0 Z`} fill={c[(i + 1) % 3]} stroke={line} strokeWidth={2.5} strokeLinejoin="round" />
          );
        })}
      </Layer>
    </Card>
  );
};

/** Reeds with brown cattails at the water's edge. */
export const Reeds: React.FC<Standing & { readonly f: number; readonly seed?: number; readonly night?: boolean }> = ({ f, seed = 0, night = false, ...card }) => {
  const c = night ? LEAF_NIGHT : LEAF;
  return (
    <Card w={150} h={200} foot={60} {...card}>
      <Layer>
        {[-30, -8, 14, 34].map((x, i) => {
          const h = 126 + 44 * rand(seed + i);
          const sway = 10 * breeze(f - i * 3, card.x + x, seed);
          return (
            <g key={x}>
              <path d={`M ${x} 0 Q ${x + sway * 0.3} ${-h * 0.5} ${x + sway} ${-h}`} stroke={c[0]} strokeWidth={6} fill="none" strokeLinecap="round" />
              {i % 2 ? (
                <rect x={x + sway - 8} y={-h - 10} width={16} height={42} rx={8} fill="#9a5f33" stroke="#5a351b" strokeWidth={2.5} transform={`rotate(${sway * 0.5} ${x + sway} ${-h})`} />
              ) : (
                <path d={`M ${x} 0 Q ${x - 22} ${-h * 0.5} ${x - 26 + sway} ${-h * 0.8} Q ${x - 4} ${-h * 0.4} ${x + 6} 0 Z`} fill={c[1]} stroke={LEAF_LINE} strokeWidth={2.5} />
              )}
            </g>
          );
        })}
      </Layer>
    </Card>
  );
};

export const Rock: React.FC<Standing & { readonly seed?: number }> = ({ seed = 0, ...card }) => (
  <Card w={170} h={100} foot={130} {...card}>
    <Layer>
      <path d={`M -72 0 Q -80 -40 -44 ${-58 - 10 * rand(seed)} Q -8 -82 30 -62 Q 74 -52 72 0 Z`} fill="#b7bcc4" stroke="#646c78" strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M -44 -44 Q -22 -62 4 -58" stroke="#e2e6ea" strokeWidth={8} strokeLinecap="round" fill="none" />
      <path d="M 24 -18 q 14 -8 28 -2 M -30 -14 q 10 -6 20 0" stroke="#8c949f" strokeWidth={4} strokeLinecap="round" fill="none" />
    </Layer>
  </Card>
);

export const Mushroom: React.FC<Standing & { readonly color?: string }> = ({ color = "#f0655a", ...card }) => (
  <Card w={90} h={90} foot={40} {...card}>
    <Layer>
      <path d="M -11 0 Q -8 -24 -10 -40 L 10 -40 Q 8 -24 12 0 Z" fill="#fff3dc" stroke="#8a6a4a" strokeWidth={3} />
      <path d="M -38 -36 C -36 -84 36 -84 38 -36 Q 0 -26 -38 -36 Z" fill={color} stroke="#8a2f2a" strokeWidth={3} />
      <circle cx={-16} cy={-54} r={6} fill="#fff" />
      <circle cx={8} cy={-62} r={7} fill="#fff" />
      <circle cx={22} cy={-46} r={5} fill="#fff" />
    </Layer>
  </Card>
);

export const Blossom: React.FC<Standing & { readonly f: number; readonly color?: string; readonly seed?: number }> = ({ f, color = "#ff9db4", seed = 0, ...card }) => {
  const a = 8 * breeze(f, card.x, seed);
  return (
    <Card w={70} h={100} foot={26} {...card}>
      <Layer>
        <g transform={`rotate(${a})`}>
          <path d="M 0 0 Q -4 -28 0 -56" stroke="#4d9345" strokeWidth={6} fill="none" strokeLinecap="round" />
          <ellipse cx={-12} cy={-22} rx={13} ry={6} fill="#6cba55" transform="rotate(-32 -12 -22)" />
          {[0, 72, 144, 216, 288].map((d) => (
            <ellipse key={d} cx={0} cy={-70} rx={9.5} ry={13} fill={color} stroke="rgba(120,40,60,0.55)" strokeWidth={2} transform={`rotate(${d} 0 -57)`} />
          ))}
          <circle cx={0} cy={-57} r={8.5} fill="#ffd45e" />
        </g>
      </Layer>
    </Card>
  );
};

/** A strip of paper waves that slides back and forth in the river, like in a toy theatre. */
export const WaveCard: React.FC<
  Standing & { readonly f: number; readonly len: number; readonly tall?: number; readonly rough?: number; readonly night?: boolean; readonly seed?: number }
> = ({ f, len, tall = 34, rough = 0, night = false, seed = 0, ...card }) => {
  const shadow = useIsShadow();
  if (shadow) return null;
  const sl = 12 * wave(f, 96, seed);
  const amp = 7 + 10 * rough;
  const d = waterPath(-len / 2, len / 2 - 16, -tall, amp, 92, f * (0.05 + 0.12 * rough) + seed, 0);
  return (
    <Card w={len} h={tall + 40} foot={0} {...card} x={card.x + sl}>
      <Layer>
        <path d={d} fill={night ? "#3d7fa6" : "#5fc0df"} />
        <path d={waterPath(-len / 2, len / 2 - 16, -tall * 0.45, amp * 0.8, 74, -f * 0.045 + seed * 2, 0)} fill={night ? "#56a0bf" : "#93dcee"} opacity={0.85} />
      </Layer>
    </Card>
  );
};

/** Drops and rings thrown up by something hitting the water. */
export const SplashCard: React.FC<Standing & { readonly f: number; readonly start: number; readonly size?: number; readonly seed?: number }> = ({
  f,
  start,
  size = 1,
  seed = 0,
  ...card
}) => {
  const u = (f - start) / 26;
  if (u <= 0 || u >= 1) return null;
  const rise = Math.sin(Math.PI * Math.min(1, u * 1.08));
  return (
    <Card w={420} h={380} foot={0} shadow={false} {...card}>
      <Layer edge={false}>
        <g transform={`scale(${size})`} stroke="#4aa6c8" strokeWidth={3}>
          {[-70, -40, -12, 16, 44, 72].map((x, i) => {
            const h = (78 + 62 * rand(seed + i * 1.9)) * rise * (1 - Math.abs(x) / 210);
            const lean = x * (0.35 + 0.7 * u);
            const w = 24 * (1 - 0.5 * u);
            return h > 4 ? (
              <g key={x} opacity={1 - u ** 3}>
                <path d={tapered(sampleQuad({ x, y: 0 }, { x: x + lean * 0.3, y: -h * 0.7 }, { x: x + lean, y: -h }, 7), (q) => w * (1 - 0.55 * q))} fill="#bdeefa" strokeLinejoin="round" />
                <circle cx={x + lean * 1.12} cy={-h - 9} r={w * 0.42} fill="#e2f9ff" />
              </g>
            ) : null;
          })}
          {Array.from({ length: 14 }, (_, i) => {
            const vx = (rand(seed + i) * 2 - 1) * 170;
            const vy = 150 + rand(seed + i * 3.1) * 110;
            return <circle key={i} cx={vx * u} cy={-vy * 3.2 * u * (1 - u)} r={(5 + 6 * rand(seed + i * 2.2)) * (1 - 0.6 * u)} fill="#d5f5fc" strokeWidth={2} />;
          })}
          <ellipse cx={0} cy={-3} rx={96 * (0.6 + 0.5 * u)} ry={9} fill="#e2f9ff" stroke="none" opacity={0.8 * (1 - u)} />
        </g>
      </Layer>
    </Card>
  );
};

/** A butterfly wandering above the page. */
export const ButterflyCard: React.FC<{ readonly x: number; readonly y: number; readonly h: number; readonly f: number; readonly seed: number; readonly color: string }> = ({
  x,
  y,
  h,
  f,
  seed,
  color,
}) => {
  const p = flutter(f, seed, 90, 40);
  return (
    <Card x={x + p.x} y={y} w={60} h={60} lift={h + p.y} foot={24}>
      <Layer>
        <Butterfly x={0} y={-30} f={f} s={1.35} color={color} />
      </Layer>
    </Card>
  );
};

/** A small parrot flapping across. */
export const Parrot: React.FC<Standing & { readonly f: number; readonly color?: string }> = ({ f, color = "#ff6f59", ...card }) => {
  const w = Math.sin(f * 0.62);
  return (
    <Card w={130} h={110} foot={40} {...card}>
      <Layer>
        <path d="M -62 -36 L -16 -52 L -18 -38 Z" fill="#3fa7d6" stroke="#1f4f6b" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M -30 -48 Q -8 -78 26 -72 Q 48 -68 44 -52 Q 34 -30 0 -32 Q -20 -34 -30 -48 Z" fill={color} stroke="#7a2a20" strokeWidth={3} />
        <path d="M 43 -62 Q 60 -58 52 -44 Q 46 -48 42 -50 Z" fill="#ffd45e" stroke="#8a5a12" strokeWidth={2.5} strokeLinejoin="round" />
        <circle cx={30} cy={-60} r={6} fill="#fff" />
        <circle cx={31} cy={-60} r={3.2} fill="#2b1c12" />
      </Layer>
      <Layer z={8}>
        <path d={`M -14 -54 Q ${-18 - 6 * w} ${-54 - 48 * w} ${6} ${-58 - 52 * w} Q 22 ${-52 - 20 * w} 14 -50 Z`} fill="#ffd45e" stroke="#7a2a20" strokeWidth={3} strokeLinejoin="round" />
      </Layer>
    </Card>
  );
};

/** Leaves drifting down from a tree. */
export const FallingLeaves: React.FC<{ readonly x: number; readonly y: number; readonly h: number; readonly f: number; readonly start: number; readonly n?: number; readonly seed?: number }> = ({
  x,
  y,
  h,
  f,
  start,
  n = 6,
  seed = 0,
}) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const u = (f - start - i * 2) / (46 + 20 * rand(seed + i));
      if (u <= 0 || u >= 1) return null;
      const lx = x + (rand(seed + i * 1.3) * 2 - 1) * 90 + 26 * Math.sin(u * 8 + i);
      return (
        <Card key={i} x={lx} y={y + 30 * rand(seed + i * 2)} w={40} h={30} lift={h * (1 - u)} foot={16} tilt={70 * Math.sin(u * 9 + i)} opacity={u > 0.85 ? (1 - u) / 0.15 : 1} at={start - 40}>
          <Layer edge={false}>
            <path d="M -15 -12 Q 0 -28 15 -12 Q 0 2 -15 -12 Z" fill={LEAF[i % 3]} stroke={LEAF_LINE} strokeWidth={2.5} />
          </Layer>
        </Card>
      );
    })}
  </>
);

/** Slow paper clouds or a moon hang behind the trees on thin threads. */
export const HangingCloud: React.FC<Standing & { readonly f: number; readonly seed?: number }> = ({ f, seed = 0, ...card }) => (
  <Card w={220} h={110} foot={0} shadow={false} {...card} x={card.x + 26 * noise(f * 0.6, seed)}>
    <Layer>
      <path d="M -84 -14 C -112 -20 -104 -58 -72 -54 C -66 -92 -8 -98 6 -68 C 30 -88 72 -72 68 -46 C 100 -48 104 -12 78 -10 Z" fill="#ffffff" stroke="#b9d4e2" strokeWidth={3} strokeLinejoin="round" />
    </Layer>
  </Card>
);
