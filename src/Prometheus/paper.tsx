import React, { createContext, useContext } from "react";
import {
  AbsoluteFill,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/fonts";

/* ------------------------------------------------------------------ fonts */
// Bundled in public/fonts (SIL Open Font License), so rendering works offline.
export const titleFont = "Cinzel";
export const captionFont = "Fredoka";
loadFont({
  family: titleFont,
  url: staticFile("fonts/cinzel-latin-700-normal.woff2"),
  weight: "700",
});
loadFont({
  family: captionFont,
  url: staticFile("fonts/fredoka-latin-600-normal.woff2"),
  weight: "600",
});
loadFont({
  family: captionFont,
  url: staticFile("fonts/fredoka-latin-700-normal.woff2"),
  weight: "700",
});

/* ---------------------------------------------------------------- palette */
/** The human world: silhouettes and warm earth. */
export const EARTH = {
  night: "#1d1720",
  nightHigh: "#2a2230",
  nightLow: "#3a2b2c",
  umber: "#3b2a20",
  umberDark: "#24180f",
  sienna: "#8a4b2a",
  terracotta: "#b35f36",
  ochre: "#d08a3c",
  sand: "#e4b878",
  silhouette: "#1c130d",
  ember: "#e2632a",
  flame: "#f29a2e",
  flameCore: "#ffd772",
};

/** Olympus: cold blue and gold. */
export const OLYMPUS = {
  deep: "#0d1f3f",
  blue: "#173a6b",
  mid: "#2f5d97",
  light: "#6f9fd1",
  pale: "#b9d3ec",
  cloud: "#dfeaf6",
  cloudShade: "#a9c1dd",
  gold: "#d6a53a",
  goldLight: "#f2cf6a",
  goldDark: "#9c7224",
  marble: "#eef1f6",
};

/* ---------------------------------------------------------------- helpers */
/** Deterministic pseudo random number in [0, 1). */
export const rand = (n: number) => {
  const r = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return r - Math.floor(r);
};

/** Stop-motion boil: a tiny offset that changes every few frames. */
export const useJitter = (seed: number, amount = 1, step = 3) => {
  const frame = useCurrentFrame();
  const k = Math.floor(frame / step);
  return {
    dx: (rand(seed * 7.13 + k * 1.37) - 0.5) * 2 * amount,
    dy: (rand(seed * 3.71 + k * 2.11) - 0.5) * 2 * amount,
    rot: (rand(seed * 5.19 + k * 0.73) - 0.5) * 0.6 * amount,
  };
};

export const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${rx * 2} 0 a ${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;

export const star = (cx: number, cy: number, r: number, points = 5) => {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / points) * i - Math.PI / 2;
    pts.push(`${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`);
  }
  return `M ${pts.join(" L ")} Z`;
};

/**
 * A wide band with a gently waving top edge, from y down to `bottom`.
 * Used for paper skies, hills and ground. Extends far past the frame so
 * the camera can pan without showing an edge.
 */
export const wavyBand = (
  y: number,
  amp: number,
  waves: number,
  seed: number,
  bottom = 2600,
  left = -400,
  right = 1480,
) => {
  const n = 24;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = left + ((right - left) * i) / n;
    const yy =
      y +
      Math.sin((i / n) * Math.PI * waves + seed) * amp +
      (rand(seed + i) - 0.5) * amp * 0.5;
    pts.push(`${x.toFixed(1)} ${yy.toFixed(1)}`);
  }
  return `M ${left} ${bottom} L ${pts.join(" L ")} L ${right} ${bottom} Z`;
};

/** Smooth closed blob through points (Catmull-Rom), for clouds and rocks. */
export const blob = (points: [number, number][]) => {
  const p = points;
  const n = p.length;
  let d = `M ${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d + " Z";
};

/* ------------------------------------------------------------ tint / mode */
/** When set, every paper piece below is cut from this one colour (shadow play). */
const TintContext = createContext<string | null>(null);
export const Tint: React.FC<{
  readonly color: string | null;
  readonly children: React.ReactNode;
}> = ({ color, children }) => (
  <TintContext.Provider value={color}>{children}</TintContext.Provider>
);
export const useTint = () => useContext(TintContext);

/* --------------------------------------------------------------- filters */
/**
 * SVG filters for the paper look. Put <PaperDefs /> once in every scene <svg>.
 * - cut:  a piece cut with scissors: tiny edge irregularity, fibre relief, drop shadow.
 * - torn: a torn sheet: ragged edge, a lighter fibrous rim, drop shadow.
 * - flat: paper texture only (backgrounds).
 */
export const PaperDefs: React.FC = () => (
  <defs>
    <filter
      id="cut"
      x="-20%"
      y="-20%"
      width="140%"
      height="150%"
      colorInterpolationFilters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.045"
        numOctaves="2"
        seed="3"
        result="edge"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="edge"
        scale="3"
        xChannelSelector="R"
        yChannelSelector="G"
        result="shape"
      />
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.8"
        numOctaves="2"
        seed="8"
        result="fibre"
      />
      <feDiffuseLighting
        in="fibre"
        surfaceScale="1.4"
        lightingColor="#ffffff"
        result="relief"
      >
        <feDistantLight azimuth="235" elevation="58" />
      </feDiffuseLighting>
      <feComponentTransfer in="relief" result="reliefSoft">
        <feFuncR type="linear" slope="0.32" intercept="0.74" />
        <feFuncG type="linear" slope="0.32" intercept="0.74" />
        <feFuncB type="linear" slope="0.32" intercept="0.74" />
      </feComponentTransfer>
      <feComposite
        in="reliefSoft"
        in2="shape"
        operator="in"
        result="reliefIn"
      />
      <feBlend in="shape" in2="reliefIn" mode="multiply" result="paper" />
      <feColorMatrix
        in="shape"
        type="matrix"
        values="0 0 0 0 0.05  0 0 0 0 0.03  0 0 0 0 0.02  0 0 0 0.42 0"
        result="shadowA"
      />
      <feGaussianBlur in="shadowA" stdDeviation="4.5" result="shadowB" />
      <feOffset in="shadowB" dx="3" dy="7" result="shadow" />
      <feMerge>
        <feMergeNode in="shadow" />
        <feMergeNode in="paper" />
      </feMerge>
    </filter>

    <filter
      id="torn"
      x="-6%"
      y="-10%"
      width="112%"
      height="125%"
      colorInterpolationFilters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.022 0.05"
        numOctaves="3"
        seed="12"
        result="n"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="n"
        scale="16"
        xChannelSelector="R"
        yChannelSelector="G"
        result="shape"
      />
      <feMorphology
        in="shape"
        operator="dilate"
        radius="2.5"
        result="fat"
      />
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.4"
        numOctaves="2"
        seed="4"
        result="n2"
      />
      <feDisplacementMap
        in="fat"
        in2="n2"
        scale="7"
        xChannelSelector="R"
        yChannelSelector="G"
        result="fatRough"
      />
      {/* The torn rim shows the paper's lighter core. */}
      <feColorMatrix
        in="fatRough"
        type="matrix"
        values="0.72 0 0 0 0.2  0 0.72 0 0 0.19  0 0 0.72 0 0.17  0 0 0 1 0"
        result="rim"
      />
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.8"
        numOctaves="2"
        seed="21"
        result="fibre"
      />
      <feDiffuseLighting
        in="fibre"
        surfaceScale="1.4"
        lightingColor="#ffffff"
        result="relief"
      >
        <feDistantLight azimuth="235" elevation="58" />
      </feDiffuseLighting>
      <feComponentTransfer in="relief" result="reliefSoft">
        <feFuncR type="linear" slope="0.32" intercept="0.74" />
        <feFuncG type="linear" slope="0.32" intercept="0.74" />
        <feFuncB type="linear" slope="0.32" intercept="0.74" />
      </feComponentTransfer>
      <feComposite
        in="reliefSoft"
        in2="shape"
        operator="in"
        result="reliefIn"
      />
      <feBlend in="shape" in2="reliefIn" mode="multiply" result="paper" />
      <feColorMatrix
        in="fatRough"
        type="matrix"
        values="0 0 0 0 0.05  0 0 0 0 0.03  0 0 0 0 0.02  0 0 0 0.4 0"
        result="shadowA"
      />
      <feGaussianBlur in="shadowA" stdDeviation="7" result="shadowB" />
      <feOffset in="shadowB" dx="0" dy="9" result="shadow" />
      <feMerge>
        <feMergeNode in="shadow" />
        <feMergeNode in="rim" />
        <feMergeNode in="paper" />
      </feMerge>
    </filter>

    <filter
      id="flat"
      x="0"
      y="0"
      width="100%"
      height="100%"
      colorInterpolationFilters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.8"
        numOctaves="2"
        seed="5"
        result="fibre"
      />
      <feDiffuseLighting
        in="fibre"
        surfaceScale="1.2"
        lightingColor="#ffffff"
        result="relief"
      >
        <feDistantLight azimuth="235" elevation="60" />
      </feDiffuseLighting>
      <feComponentTransfer in="relief" result="reliefSoft">
        <feFuncR type="linear" slope="0.3" intercept="0.76" />
        <feFuncG type="linear" slope="0.3" intercept="0.76" />
        <feFuncB type="linear" slope="0.3" intercept="0.76" />
      </feComponentTransfer>
      <feBlend in="SourceGraphic" in2="reliefSoft" mode="multiply" result="textured" />
      <feComposite in="textured" in2="SourceGraphic" operator="in" />
    </filter>

    <radialGradient id="glowWarm">
      <stop offset="0%" stopColor="#ffd27a" stopOpacity="0.85" />
      <stop offset="35%" stopColor="#f59a3a" stopOpacity="0.4" />
      <stop offset="100%" stopColor="#e2632a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glowGold">
      <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.9" />
      <stop offset="40%" stopColor="#f2cf6a" stopOpacity="0.35" />
      <stop offset="100%" stopColor="#d6a53a" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="glowCold">
      <stop offset="0%" stopColor="#e6f0ff" stopOpacity="0.8" />
      <stop offset="45%" stopColor="#9cc0ea" stopOpacity="0.25" />
      <stop offset="100%" stopColor="#6f9fd1" stopOpacity="0" />
    </radialGradient>
  </defs>
);

/* ------------------------------------------------------------------ Paper */
type PaperProps = {
  readonly d: string;
  readonly fill: string;
  readonly kind?: "cut" | "torn" | "flat" | "none";
  readonly seed?: number;
  /** Stop-motion boil in px; 0 for big landscape pieces. */
  readonly jitter?: number;
  readonly opacity?: number;
};

/** One piece of cut or torn paper. */
export const Paper: React.FC<PaperProps> = ({
  d,
  fill,
  kind = "cut",
  seed = 1,
  jitter = 0.7,
  opacity,
}) => {
  const tint = useTint();
  const { dx, dy, rot } = useJitter(seed, jitter);
  return (
    <path
      d={d}
      fill={tint ?? fill}
      opacity={opacity}
      filter={kind === "none" ? undefined : `url(#${kind})`}
      style={
        jitter
          ? {
              transformBox: "fill-box",
              transformOrigin: "center",
              translate: `${dx}px ${dy}px`,
              rotate: `${rot}deg`,
            }
          : undefined
      }
    />
  );
};

/** Soft light, drawn as a radial gradient (cheap, no blur filter). */
export const Glow: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly color?: "warm" | "gold" | "cold";
  readonly opacity?: number;
}> = ({ x, y, r, color = "warm", opacity = 1 }) => {
  const tint = useTint();
  if (tint) return null;
  return (
    <circle
      cx={x}
      cy={y}
      r={r}
      fill={`url(#glow${color[0].toUpperCase()}${color.slice(1)})`}
      opacity={opacity}
      style={{ mixBlendMode: "screen" }}
    />
  );
};

/* ---------------------------------------------------------------- camera */
type Cam = { readonly x: number; readonly y: number; readonly zoom: number };
const CameraContext = createContext<Cam>({ x: 540, y: 960, zoom: 1 });

/**
 * A 1080x1920 stage. `camera` is the world point at the centre of the frame
 * and the zoom. Put scenery in <Layer depth> for parallax.
 */
export const Stage: React.FC<{
  readonly camera?: Cam;
  readonly children: React.ReactNode;
  readonly background?: string;
}> = ({ camera = { x: 540, y: 960, zoom: 1 }, children, background }) => {
  const { width, height } = useVideoConfig();
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, backgroundColor: background }}
    >
      <PaperDefs />
      <CameraContext.Provider value={camera}>{children}</CameraContext.Provider>
    </svg>
  );
};

/**
 * Scenery at a depth: 1 moves with the camera, 0 is fixed to the frame,
 * in between moves less (far away), above 1 moves more (foreground).
 */
export const Layer: React.FC<{
  readonly depth?: number;
  readonly children: React.ReactNode;
}> = ({ depth = 1, children }) => {
  const cam = useContext(CameraContext);
  const z = 1 + (cam.zoom - 1) * depth;
  const x = 540 + (cam.x - 540) * depth;
  const y = 960 + (cam.y - 960) * depth;
  return (
    <g transform={`translate(540 960) scale(${z}) translate(${-x} ${-y})`}>
      {children}
    </g>
  );
};

/* ---------------------------------------------------------------- overlay */
/** Paper grain and a soft vignette over the whole frame. */
export const PaperOverlay: React.FC<{ readonly vignette?: number }> = ({
  vignette = 0.55,
}) => {
  const frame = useCurrentFrame();
  // A hand-shot flicker: exposure changes very slightly every few frames.
  const flicker = 0.035 * (rand(Math.floor(frame / 3) * 1.7) - 0.5);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Img
        src={staticFile("textures/paper-grain.jpg")}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          mixBlendMode: "multiply",
          opacity: 0.85,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,10,5,${vignette}) 100%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundColor: flicker > 0 ? "#fff6e0" : "#000000",
          opacity: Math.abs(flicker),
        }}
      />
    </AbsoluteFill>
  );
};
