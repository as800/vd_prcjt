import React from "react";
import { Easing } from "remotion";

/*
 * A turning paper page: vertical strips hinged together, so the sheet curls as it turns.
 * Shared by the upright picture books and the pop-up books.
 */

/** Width of one page (half a spread). */
export const PAGE_W = 800;
export const STRIPS = 10;
const SW = PAGE_W / STRIPS;

export const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Angle of each strip while a page turns (0 = lying right, 180 = lying left).
 * The free edge leads and the part near the spine follows, so the paper bends.
 */
export const stripAngles = (turn: number) =>
  Array.from({ length: STRIPS }, (_, i) => {
    const s = (i + 0.5) / STRIPS;
    const lag = 0.3;
    const local = Math.max(0, Math.min(1, (turn - (1 - s) * lag) / (1 - lag)));
    return 180 * Easing.inOut(Easing.sin)(local);
  });

export const Shade: React.FC<{ readonly css: string }> = ({ css }) => (
  <div style={{ position: "absolute", inset: 0, background: css, pointerEvents: "none" }} />
);

type CurlProps = {
  readonly angles: readonly number[];
  /** Page height. */
  readonly h: number;
  /** The printed page (PAGE_W × h) on each side of the sheet. */
  readonly front: React.ReactNode;
  readonly back: React.ReactNode;
};

/** A curling page: strip i hangs on strip i-1, each turned a little more. */
const CurlStrip: React.FC<CurlProps & { readonly i: number }> = ({ i, angles, h, front, back }) => {
  const a = angles[i];
  const delta = a - (i === 0 ? 0 : angles[i - 1]);
  // shade each strip with a gradient between the angles at its two edges, so the curve looks smooth
  const n = angles.length;
  const edgeL = i === 0 ? a - (angles[1] - a) / 2 : (angles[i - 1] + a) / 2;
  const edgeR = i === n - 1 ? a + (a - angles[i - 1]) / 2 : (a + angles[i + 1]) / 2;
  const dark = (deg: number) => (0.34 * Math.abs(Math.sin(rad(deg))) ** 1.4).toFixed(3);
  const sheen = (deg: number) => (Math.max(0, Math.sin(rad(2 * deg))) * 0.12).toFixed(3);
  const frontShade = `linear-gradient(to right, rgba(255,255,255,${sheen(edgeL)}), rgba(255,255,255,${sheen(edgeR)})), linear-gradient(to right, rgba(0,0,0,${dark(edgeL)}), rgba(0,0,0,${dark(edgeR)}))`;
  const backShade = `linear-gradient(to left, rgba(0,0,0,${dark(edgeL)}), rgba(0,0,0,${dark(edgeR)}))`;
  const face: React.CSSProperties = {
    position: "absolute",
    top: 0,
    left: 0,
    height: h,
    width: SW + 1.5,
    overflow: "hidden",
    backfaceVisibility: "hidden",
    WebkitBackfaceVisibility: "hidden",
  };
  return (
    <div
      style={{
        position: "absolute",
        left: i === 0 ? 0 : SW,
        top: 0,
        width: SW,
        height: h,
        transformOrigin: "left center",
        transformStyle: "preserve-3d",
        transform: `rotateY(${-delta}deg)`,
      }}
    >
      <div style={face}>
        <div style={{ position: "absolute", left: -i * SW, top: 0, width: PAGE_W, height: h }}>{front}</div>
        <Shade css={frontShade} />
      </div>
      <div style={{ ...face, transform: "rotateY(180deg)" }}>
        <div style={{ position: "absolute", left: -(PAGE_W - (i + 1) * SW), top: 0, width: PAGE_W, height: h }}>{back}</div>
        <Shade css={backShade} />
      </div>
      {i < STRIPS - 1 ? <CurlStrip i={i + 1} angles={angles} h={h} front={front} back={back} /> : null}
    </div>
  );
};

/** The whole turning sheet; place it with its left edge on the spine. */
export const CurlPage: React.FC<CurlProps> = (p) => (
  <div
    style={{
      position: "absolute",
      left: PAGE_W,
      top: 0,
      width: SW,
      height: p.h,
      transformStyle: "preserve-3d",
      transform: "translateZ(1px)",
    }}
  >
    <CurlStrip i={0} {...p} />
  </div>
);
