import React from "react";
import type {
  TransitionPresentation,
  TransitionPresentationComponentProps,
} from "@remotion/transitions";
import { AbsoluteFill, Easing } from "remotion";
import { rand } from "./paper";

type TearProps = { readonly seed: number };

const W = 1080;
const H = 1920;
const N = 22;

const pts = (p: [number, number][]) =>
  p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/**
 * The old scene is a sheet torn away from the bottom up: the next scene shows
 * below a ragged edge, which has the old sheet's lighter torn rim and casts
 * a shadow onto the new scene. (Drawn on the entering scene, which is on top.)
 */
const PaperTear: React.FC<
  TransitionPresentationComponentProps<TearProps>
> = ({ children, presentationDirection, presentationProgress, passedProps }) => {
  if (presentationDirection === "exiting") {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  const { seed } = passedProps;
  const p = Easing.bezier(0.55, 0, 0.35, 1)(presentationProgress);
  const tilt = (rand(seed) - 0.5) * 260;
  const base = H + 160 - p * (H + 480);
  const edge: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * W;
    edge.push([x, base + tilt * (i / N - 0.5) + (rand(seed + i * 1.7) - 0.5) * 46]);
  }
  const clip = `polygon(${edge
    .map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`)
    .join(", ")}, ${W}px ${H + 200}px, 0px ${H + 200}px)`;
  const back = edge.slice().reverse();
  const rim = pts([
    ...edge.map(([x, y]) => [x, y - 4] as [number, number]),
    ...back.map(([x, y], i) => [x, y + 6 + rand(seed + 40 + i) * 14] as [number, number]),
  ]);
  const shadow = pts([
    ...edge,
    ...back.map(([x, y]) => [x, y + 60] as [number, number]),
  ]);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ clipPath: clip }}>{children}</AbsoluteFill>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <filter id={`tearShadow${seed}`} x="-10%" y="-50%" width="120%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        <polygon
          points={shadow}
          fill="rgba(10,5,2,0.55)"
          filter={`url(#tearShadow${seed})`}
        />
        <polygon points={rim} fill="#efe4cf" />
      </svg>
    </AbsoluteFill>
  );
};

export const paperTear = (seed = 1): TransitionPresentation<TearProps> => ({
  component: PaperTear,
  props: { seed },
});
