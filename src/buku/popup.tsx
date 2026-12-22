import React, { createContext, useContext } from "react";
import { pop } from "./anim";

/*
 * Pop-up pieces: paper cut-outs that stand up out of a book lying flat on the table.
 *
 * A page is a 1600 × 900 floor (x to the right, y towards the reader, height above the paper).
 * A <Card> stands on that floor at (x, y). Its drawing uses its own coordinates: the origin is the
 * middle of its foot, x to the right, y negative upwards. <Layer>s inside a card sit a little in
 * front of each other, so a figure has real depth when the camera moves around the book.
 *
 * Every scene is drawn twice: once as shadows lying on the paper and once as standing cards.
 */

export const FLOOR_W = 1600;
export const FLOOR_H = 900;

export type PopMode = "stand" | "shadow" | "flat";

export type PopState = {
  readonly mode: PopMode;
  /** Frames since the page first appeared, when its turn has finished, and when it leaves. */
  readonly f: number;
  readonly settle: number;
  readonly leave: number;
};

export const PopCtx = createContext<PopState>({ mode: "flat", f: 0, settle: 0, leave: 1e9 });

/** Where the light comes from: how far a shadow falls per pixel of height (right, and away). */
const LIGHT = { x: 0.42, y: 0.34 };
/** Cards lean back a touch from upright, so they face the reader. */
const UPRIGHT = 83;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** 0 folded flat → 1 standing (with a springy overshoot), and back to 0 just before the page turns. */
export const standing = (s: PopState, x: number, y: number, at?: number, delay = 0) => {
  if (s.mode === "flat") return 1;
  // the right page is free once the turning sheet has passed the spine; the left one when it lands
  const free = x > 900 ? s.settle * 0.62 : s.settle - 5;
  const start = at ?? free + (y / FLOOR_H) * 9 + delay;
  const out = clamp01((s.f - (s.leave - 15 + (1 - y / FLOOR_H) * 4)) / 9);
  return pop(s.f, start, 150, 12.5) * (1 - out * out);
};

export type CardProps = {
  /** Foot of the card on the page, and the size of its drawing area. */
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly children: React.ReactNode;
  /** Height above the paper (jumping, flying). */
  readonly lift?: number;
  readonly s?: number;
  readonly flip?: boolean;
  /** Turned around its upright axis, degrees. */
  readonly turn?: number;
  /** Leaning sideways, degrees, and forwards (+, towards the reader). */
  readonly tilt?: number;
  readonly pitch?: number;
  /** Height above the foot around which the card tilts (somersaults turn around the belly). */
  readonly pivot?: number;
  /** Frame at which it pops up (default: when its half of the page is free). */
  readonly at?: number;
  readonly delay?: number;
  /** Width of the dark contact shadow under it (0: none). */
  readonly foot?: number;
  readonly shadow?: boolean;
  readonly opacity?: number;
};

export const Card: React.FC<CardProps> = ({
  x,
  y,
  w,
  h,
  children,
  lift = 0,
  s = 1,
  flip = false,
  turn = 0,
  tilt = 0,
  pitch = 0,
  pivot = 0,
  at,
  delay = 0,
  foot,
  shadow = true,
  opacity = 1,
}) => {
  const ctx = useContext(PopCtx);
  const p = standing(ctx, x, y, at, delay);
  if (p <= 0.015 || opacity <= 0.01) return null;
  const box: React.CSSProperties = {
    position: "absolute",
    left: x - w / 2,
    top: y - h,
    width: w,
    height: h,
    transformOrigin: "50% 100%",
  };
  const fx = flip ? -1 : 1;
  const lean = pivot ? `translateY(${-pivot}px) rotateZ(${tilt}deg) translateY(${pivot}px)` : `rotateZ(${tilt}deg)`;
  if (ctx.mode === "shadow") {
    if (!shadow) return null;
    const up = Math.min(1, p);
    const far = 1 / (1 + lift / 260);
    const fw = (foot ?? w * 0.5) * s * (1 + lift / 500);
    return (
      <>
        {fw > 0 ? (
          <div
            style={{
              position: "absolute",
              left: x + lift * LIGHT.x - fw / 2,
              top: y - lift * LIGHT.y - fw * 0.09,
              width: fw,
              height: fw * 0.18,
              borderRadius: "50%",
              backgroundColor: "#000",
              opacity: 0.8 * far * up * opacity,
            }}
          />
        ) : null}
        <div
          style={{
            ...box,
            opacity: far * opacity,
            transform: `translate(${lift * LIGHT.x}px, ${-lift * LIGHT.y}px) matrix(1, 0, ${-LIGHT.x * up}, ${LIGHT.y * up}, 0, 0) ${lean} scale(${s * fx * Math.max(0.25, Math.cos((turn * Math.PI) / 180))}, ${s})`,
          }}
        >
          {children}
        </div>
      </>
    );
  }
  if (ctx.mode === "flat") {
    return (
      <div style={{ ...box, opacity, transform: `translateY(${-lift}px) ${lean} scale(${s * fx}, ${s})` }}>{children}</div>
    );
  }
  const grow = 0.35 + 0.65 * Math.min(1, p * 1.2);
  return (
    <div
      style={{
        ...box,
        transformStyle: "preserve-3d",
        // opacity flattens the layers, so only use it while the card is still rising
        opacity: p < 0.3 || opacity < 1 ? clamp01(p * 3.4) * opacity : undefined,
        transform: `translateZ(${lift + 1}px) rotateX(${-(UPRIGHT + pitch) * p}deg) rotateY(${turn}deg) ${lean} scale3d(${s * fx}, ${s * grow}, ${s})`,
      }}
    >
      {children}
    </div>
  );
};

/** A cut-paper edge around the drawing, and the soft shade it throws on the layer behind. */
const PAPER =
  "drop-shadow(1.6px 0 0 #fffaf0) drop-shadow(-1.6px 0 0 #fffaf0) drop-shadow(0 -1.6px 0 #fffaf0) drop-shadow(2px 4px 3px rgba(30,20,40,0.28))";

/**
 * One sheet of a card, z pixels in front of the card's own plane.
 * sink: lowered by this much behind the paper (standing in water); what is below the foot is hidden.
 */
export const Layer: React.FC<{
  readonly z?: number;
  readonly children: React.ReactNode;
  readonly sink?: number;
  readonly edge?: boolean;
}> = ({ z = 0, children, sink = 0, edge = true }) => {
  const { mode } = useContext(PopCtx);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: mode === "stand" && z ? `translateZ(${z}px)` : undefined,
        filter: edge && mode !== "shadow" ? PAPER : undefined,
        clipPath: sink ? "inset(-900px -900px 0px -900px)" : undefined,
      }}
    >
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible", display: "block" }}>
        <svg x="50%" y="100%" overflow="visible">
          <g transform={sink ? `translate(0 ${sink})` : undefined}>{children}</g>
        </svg>
      </svg>
    </div>
  );
};

/** Colours only matter for standing cards: shadows skip expensive extras such as shading. */
export const useIsShadow = () => useContext(PopCtx).mode === "shadow";
