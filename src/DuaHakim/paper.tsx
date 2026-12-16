import React, { createContext, useContext } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/fonts";

// Fonts live in public/fonts (SIL Open Font License), so rendering works offline.
export const titleFont = "Fredoka";
export const textFont = "Nunito";
export const verseFont = "Lora";
/** Arabic script (ﷺ, Quran verses). */
export const arabicFont = "Amiri";
loadFont({
  family: titleFont,
  url: staticFile("fonts/fredoka-latin-700-normal.woff2"),
  weight: "700",
});
loadFont({
  family: titleFont,
  url: staticFile("fonts/fredoka-latin-600-normal.woff2"),
  weight: "600",
});
loadFont({
  family: textFont,
  url: staticFile("fonts/nunito-latin-700-normal.woff2"),
  weight: "700",
});
loadFont({
  family: textFont,
  url: staticFile("fonts/nunito-latin-800-normal.woff2"),
  weight: "800",
});
loadFont({
  family: verseFont,
  url: staticFile("fonts/lora-latin-500-italic.woff2"),
  weight: "500",
  style: "italic",
});
loadFont({
  family: verseFont,
  url: staticFile("fonts/lora-latin-600-normal.woff2"),
  weight: "600",
});
loadFont({
  family: arabicFont,
  url: staticFile("fonts/amiri-arabic-400-normal.woff2"),
  weight: "400",
  unicodeRange:
    "U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC",
});
loadFont({
  family: arabicFont,
  url: staticFile("fonts/amiri-latin-400-normal.woff2"),
  weight: "400",
  unicodeRange: "U+0000-00FF",
});

/* ------------------------------------------------------------ maths */

export type Pt = readonly [number, number];

/** Small deterministic random generator (mulberry32). */
export const rng = (seed: number) => {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** interpolate() with clamping and a soft ease, for the many small moves. */
export const ease = (
  frame: number,
  input: readonly number[],
  output: readonly number[],
  easing: (t: number) => number = Easing.inOut(Easing.cubic),
) => interpolate(frame, input, output, { ...clamp, easing });

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const f1 = (n: number) => Math.round(n * 10) / 10;

/** Catmull-Rom spline through points, as an SVG path. */
export const smooth = (pts: readonly Pt[], closed = false) => {
  const n = pts.length;
  if (n < 2) {
    return "";
  }
  const p = (i: number): Pt =>
    closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M ${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${f1(c1x)} ${f1(c1y)} ${f1(c2x)} ${f1(c2y)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return closed ? d + " Z" : d;
};

/** Rolling ground line from x0 to x1, closed down to `bottom`. */
export const ridge = (
  x0: number,
  x1: number,
  y: number,
  seed: number,
  waves: readonly (readonly [number, number])[],
  bottom = 1500,
  step = 70,
) => {
  const r = rng(seed);
  const phases = waves.map(() => r() * Math.PI * 2);
  const pts: Pt[] = [];
  for (let x = x0; x <= x1 + 0.1; x += step) {
    let yy = y;
    waves.forEach(([amp, len], i) => {
      yy += amp * Math.sin((x / len) * Math.PI * 2 + phases[i]);
    });
    yy += (r() - 0.5) * 4;
    pts.push([x, yy]);
  }
  return `${smooth(pts)} L ${x1} ${bottom} L ${x0} ${bottom} Z`;
};

/** An irregular rounded blob, like a shape cut freehand with scissors. */
export const blob = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  wobble = 0.12,
  n = 9,
) => {
  const r = rng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (r() - 0.5) * 2 * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts, true);
};

/** A pointed leaf, base at (0,0), tip at (0,-len). */
export const leafPath = (len: number, w: number) =>
  `M 0 0 C ${f1(w)} ${f1(-len * 0.25)} ${f1(w * 0.7)} ${f1(-len * 0.75)} 0 ${f1(-len)} C ${f1(-w * 0.7)} ${f1(-len * 0.75)} ${f1(-w)} ${f1(-len * 0.25)} 0 0 Z`;

/** A five-lobed grape leaf around (0,0). */
export const grapeLeafPath = (r: number) => {
  const pts: Pt[] = [];
  const n = 30;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const lobe = 0.78 + 0.22 * Math.cos(5 * (a + Math.PI / 2));
    const notch = 1 - 0.35 * Math.exp(-(((a - Math.PI / 2) / 0.35) ** 2));
    pts.push([Math.cos(a) * r * lobe * notch, Math.sin(a) * r * lobe * notch]);
  }
  return smooth(pts, true);
};

/* ------------------------------------------------------------ SVG defs */

/**
 * Filters for the paper look. Each `lift` casts the soft shadow of a paper
 * layer standing a little in front of the one behind it; `rim` adds the warm
 * edge light that outlines the prophets' silhouettes.
 */
export const PaperDefs: React.FC = () => (
  <defs>
    {(
      [
        [1, 2.5, 2, 4, 0.32],
        [2, 6, 4, 8, 0.36],
        [3, 11, 7, 14, 0.4],
      ] as const
    ).map(([id, blur, dx, dy, a]) => (
      <filter
        key={id}
        id={`lift${id}`}
        x="-15%"
        y="-15%"
        width="135%"
        height="140%"
        colorInterpolationFilters="sRGB"
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation={blur} />
        <feOffset dx={dx} dy={dy} result="o" />
        <feColorMatrix
          in="o"
          type="matrix"
          values={`0 0 0 0 0.12  0 0 0 0 0.07  0 0 0 0 0.03  0 0 0 ${a} 0`}
          result="s"
        />
        <feMerge>
          <feMergeNode in="s" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    ))}
    {/* Silhouette with a golden rim of light on the right and a soft shadow. */}
    <filter
      id="rim"
      x="-20%"
      y="-15%"
      width="140%"
      height="135%"
      colorInterpolationFilters="sRGB"
    >
      <feOffset in="SourceAlpha" dx="-5" dy="2" result="shift" />
      <feComposite in="SourceAlpha" in2="shift" operator="out" result="edge" />
      <feGaussianBlur in="edge" stdDeviation="1.2" result="edgeSoft" />
      <feFlood floodColor="#ffd98c" />
      <feComposite in2="edgeSoft" operator="in" result="rimLight" />
      <feGaussianBlur in="SourceAlpha" stdDeviation="7" />
      <feOffset dx="-6" dy="8" result="o" />
      <feColorMatrix
        in="o"
        type="matrix"
        values="0 0 0 0 0.1  0 0 0 0 0.05  0 0 0 0 0.05  0 0 0 0.35 0"
        result="shadow"
      />
      <feMerge>
        <feMergeNode in="shadow" />
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="rimLight" />
      </feMerge>
    </filter>
    <linearGradient id="shadeV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff6dc" stopOpacity="0.16" />
      <stop offset="0.35" stopColor="#000" stopOpacity="0" />
      <stop offset="1" stopColor="#1a0e04" stopOpacity="0.22" />
    </linearGradient>
    <radialGradient id="glow">
      <stop offset="0" stopColor="#fff1c4" stopOpacity="0.95" />
      <stop offset="0.4" stopColor="#ffd97a" stopOpacity="0.45" />
      <stop offset="1" stopColor="#ffd97a" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#fff3c8" stopOpacity="0.55" />
      <stop offset="1" stopColor="#fff3c8" stopOpacity="0" />
    </linearGradient>
  </defs>
);

/* ------------------------------------------------------------ paper pieces */

/** Groups paper pieces that sit on the same layer; the group casts one shadow. */
export const Lift: React.FC<{
  readonly level?: 1 | 2 | 3;
  readonly children: React.ReactNode;
  readonly opacity?: number;
}> = ({ level = 2, children, opacity }) => (
  <g filter={`url(#lift${level})`} opacity={opacity}>
    {children}
  </g>
);

/** One cut-out piece: flat colour, optional top-light shading, pale cut edge. */
export const Cut: React.FC<{
  readonly d: string;
  readonly fill: string;
  readonly shade?: boolean;
  readonly edge?: boolean;
  readonly opacity?: number;
}> = ({ d, fill, shade = false, edge = true, opacity }) => (
  <g opacity={opacity}>
    <path d={d} fill={fill} />
    {shade ? <path d={d} fill="url(#shadeV)" /> : null}
    {edge ? (
      <path
        d={d}
        fill="none"
        stroke="rgba(255,248,230,0.42)"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    ) : null}
  </g>
);

/** A single piece on its own layer. */
export const Paper: React.FC<{
  readonly d: string;
  readonly fill: string;
  readonly lift?: 1 | 2 | 3;
  readonly shade?: boolean;
  readonly edge?: boolean;
  readonly opacity?: number;
}> = ({ d, fill, lift = 2, shade, edge, opacity }) => (
  <Lift level={lift} opacity={opacity}>
    <Cut d={d} fill={fill} shade={shade} edge={edge} />
  </Lift>
);

/* ------------------------------------------------------------ camera */

export type Cam = {
  readonly x: number;
  readonly y: number;
  readonly z: number;
};
const CamContext = createContext<Cam>({ x: 960, y: 540, z: 1 });

/**
 * The stage, drawn in 1920x1080 coordinates. `cam` is the point the camera
 * looks at and its zoom; each <Layer> moves with it by its own depth, so
 * near layers slide past far ones like a paper diorama.
 */
/** True when the video is portrait (the Shorts cut). */
export const useVertical = (): boolean => {
  const { width, height } = useVideoConfig();
  return height > width;
};

/** Width of the 1920x1080 stage that a portrait frame shows. */
export const V_WIDTH = 760;
const V_Y = 560;

/**
 * Horizontal focus for the portrait cut, in stage units: the scene's camera
 * works in the full 16:9 stage and the portrait frame is a window over it.
 * Keyframes are [frame, vx]; consecutive keys on neighbouring frames cut.
 */
export const vAt = (
  frame: number,
  keys: ReadonlyArray<readonly [number, number]>,
): number => {
  if (keys.length === 1 || frame <= keys[0][0]) {
    return keys[0][1];
  }
  for (let i = 1; i < keys.length; i++) {
    const [f1, v1] = keys[i];
    const [f0, v0] = keys[i - 1];
    if (frame <= f1) {
      return ease(frame, [f0, f1], [v0, v1]);
    }
  }
  return keys[keys.length - 1][1];
};

export const Stage: React.FC<{
  readonly cam?: Cam;
  readonly children: React.ReactNode;
  readonly opacity?: number;
  /** Portrait cut only: where the window sits, left (-) or right (+). */
  readonly vx?: number;
}> = ({ cam = { x: 960, y: 540, z: 1 }, children, opacity, vx = 0 }) => {
  const { width, height } = useVideoConfig();
  const vh = (V_WIDTH * height) / width;
  const viewBox =
    height > width
      ? `${960 - V_WIDTH / 2 + vx} ${V_Y - vh / 2} ${V_WIDTH} ${vh}`
      : "0 0 1920 1080";
  return (
    <svg
      width={width}
      height={height}
      viewBox={viewBox}
      style={{ position: "absolute", opacity }}
    >
      <PaperDefs />
      <CamContext.Provider value={cam}>{children}</CamContext.Provider>
    </svg>
  );
};

/** Pop-up-book entrance: the layer rises from below and settles. */
export type Rise = { readonly at: number; readonly dist?: number };

export const Layer: React.FC<{
  readonly depth?: number;
  readonly children: React.ReactNode;
  readonly rise?: Rise;
  readonly opacity?: number;
}> = ({ depth = 1, children, rise, opacity }) => {
  const cam = useContext(CamContext);
  const frame = useCurrentFrame();
  const z = 1 + (cam.z - 1) * depth;
  const cx = 960 + (cam.x - 960) * depth;
  const cy = 540 + (cam.y - 540) * depth;
  const lift = rise
    ? interpolate(frame - rise.at, [0, 22], [rise.dist ?? 700, 0], {
        ...clamp,
        easing: Easing.bezier(0.2, 1.25, 0.4, 1),
      })
    : 0;
  return (
    <g
      transform={`translate(960 ${540 + lift}) scale(${z}) translate(${-cx} ${-cy})`}
      opacity={opacity}
    >
      {children}
    </g>
  );
};

/** Smooth camera between keyframes: [frame, x, y, zoom][]. */
export const camAt = (
  frame: number,
  keys: readonly (readonly [number, number, number, number])[],
): Cam => {
  const fr = keys.map((k) => k[0]);
  const opts = { ...clamp, easing: Easing.inOut(Easing.sin) };
  if (keys.length === 1) {
    return { x: keys[0][1], y: keys[0][2], z: keys[0][3] };
  }
  // Ease each segment separately so the camera settles at every keyframe.
  let i = 0;
  while (i < keys.length - 2 && frame > fr[i + 1]) {
    i++;
  }
  const a = keys[i];
  const b = keys[i + 1];
  return {
    x: interpolate(frame, [a[0], b[0]], [a[1], b[1]], opts),
    y: interpolate(frame, [a[0], b[0]], [a[2], b[2]], opts),
    z: interpolate(frame, [a[0], b[0]], [a[3], b[3]], opts),
  };
};

/** Gentle idle movement (sway, breathing), smooth and seeded. */
export const sway = (frame: number, seed: number, amp = 1, period = 90) =>
  Math.sin((frame / period) * Math.PI * 2 + seed * 1.7) * amp;

/* ------------------------------------------------------------ overlays */

/** Paper grain over the whole frame, plus a soft vignette. */
export const PaperGrain: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <Img
      src={staticFile("dua-hakim/kertas.jpg")}
      style={{
        width: "100%",
        height: "100%",
        mixBlendMode: "soft-light",
        opacity: 0.75,
      }}
    />
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(40,20,5,0.32) 100%)",
      }}
    />
  </AbsoluteFill>
);
