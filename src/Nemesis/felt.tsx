import React from "react";
import { staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/fonts";

// Fonts are bundled in public/fonts (SIL Open Font License), so rendering
// works offline. loadFont() holds the render until each file is ready.
export const titleFont = "Fredoka";
export const bodyFont = "Patrick Hand";
loadFont({
  family: titleFont,
  url: staticFile("fonts/fredoka-latin-600-normal.woff2"),
  weight: "600",
});
loadFont({
  family: titleFont,
  url: staticFile("fonts/fredoka-latin-700-normal.woff2"),
  weight: "700",
});
loadFont({
  family: bodyFont,
  url: staticFile("fonts/patrick-hand-latin-400-normal.woff2"),
  weight: "400",
});

/**
 * SVG filter definitions that give flat shapes a felt look:
 * fuzzy fibre edges, a speckled wool texture and a soft drop shadow
 * as if the piece were cut out and laid on a felt board.
 * Put <FeltDefs /> once inside every <svg> that uses <Felt>.
 */
export const FeltDefs: React.FC = () => (
  <defs>
    <filter
      id="felt"
      x="-10%"
      y="-10%"
      width="120%"
      height="130%"
      colorInterpolationFilters="sRGB"
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.75"
        numOctaves="3"
        seed="4"
        result="fibre"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="fibre"
        scale="5"
        xChannelSelector="R"
        yChannelSelector="G"
        result="fuzzy"
      />
      <feTurbulence
        type="fractalNoise"
        baseFrequency="1.4"
        numOctaves="2"
        seed="9"
        result="fine"
      />
      <feColorMatrix
        in="fine"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 0.75"
        result="speck"
      />
      <feComposite in="speck" in2="fuzzy" operator="in" result="speckIn" />
      <feGaussianBlur in="fuzzy" stdDeviation="4" result="blur" />
      <feOffset in="blur" dx="4" dy="7" result="offset" />
      <feColorMatrix
        in="offset"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.45 0"
        result="shadow"
      />
      <feMerge>
        <feMergeNode in="shadow" />
        <feMergeNode in="fuzzy" />
        <feMergeNode in="speckIn" />
      </feMerge>
    </filter>
    {/* Felt texture without shadow, for the board in the background */}
    <filter id="feltBoard" x="0" y="0" width="100%" height="100%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.9"
        numOctaves="3"
        seed="2"
        result="fine"
      />
      <feColorMatrix
        in="fine"
        type="matrix"
        values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 0.7"
        result="speck"
      />
      <feComposite in="speck" in2="SourceGraphic" operator="in" result="s" />
      <feMerge>
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="s" />
      </feMerge>
    </filter>
  </defs>
);

/** Stop-motion wobble: changes every 4 frames, like hand-moved felt pieces. */
export const useWobble = (seed: number, amount = 0.8) => {
  const frame = useCurrentFrame();
  const step = Math.floor(frame / 4);
  const r = Math.sin(seed * 12.9898 + step * 78.233) * 43758.5453;
  return (r - Math.floor(r) - 0.5) * 2 * amount;
};

type FeltProps = {
  readonly d: string;
  readonly fill: string;
  readonly thread?: string;
  readonly stitch?: boolean;
  readonly seed?: number;
  readonly inset?: number;
};

/** One felt cut-out: textured fill, inner running stitch, small wobble. */
export const Felt: React.FC<FeltProps> = ({
  d,
  fill,
  thread = "rgba(255,248,230,0.85)",
  stitch = true,
  seed = 1,
  inset = 0.9,
}) => {
  const wobble = useWobble(seed);
  return (
    <g
      style={{
        transformBox: "fill-box",
        transformOrigin: "center",
        rotate: `${wobble}deg`,
      }}
    >
      <path d={d} fill={fill} filter="url(#felt)" />
      {stitch ? (
        <path
          d={d}
          fill="none"
          stroke={thread}
          strokeWidth={3}
          strokeDasharray="11 9"
          strokeLinecap="round"
          style={{
            transformBox: "fill-box",
            transformOrigin: "center",
            scale: `${inset}`,
          }}
        />
      ) : null}
    </g>
  );
};

/** True when the composition is portrait (9:16), e.g. for TikTok. */
export const useVertical = () => {
  const { width, height } = useVideoConfig();
  return height > width;
};

/** Felt board background, oversized so a 9:16 camera never sees its edge. */
export const FeltBoard: React.FC<{ readonly color: string }> = ({ color }) => (
  <rect
    x={-600}
    y={-1200}
    width={3120}
    height={4000}
    fill={color}
    filter="url(#feltBoard)"
  />
);

/** Ellipse helper as a path, so it can go through <Felt>. */
export const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${cx - rx} ${cy} a ${rx} ${ry} 0 1 0 ${rx * 2} 0 a ${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;

/** Five-point star as a path. */
export const star = (cx: number, cy: number, r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`);
  }
  return `M ${pts.join(" L ")} Z`;
};
