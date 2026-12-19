import React, { createContext, useContext } from "react";

/**
 * A slow camera push-in inside each picture, towards the page's point of interest.
 * q goes 0 → 1 over the time the page is shown. Far layers (sky, sun, far hills) zoom less
 * and near layers (front grass) more, which gives the picture depth (parallax).
 */
export type Cam = { readonly q: number; readonly fx: number; readonly fy: number };

export const CameraCtx = createContext<Cam>({ q: 0, fx: 800, fy: 310 });

const ZOOM = 0.08;

const about = (fx: number, fy: number, s: number) =>
  `translate(${fx} ${fy}) scale(${s}) translate(${-fx} ${-fy})`;

export const CameraG: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => {
  const c = useContext(CameraCtx);
  return <g transform={about(c.fx, c.fy, 1 + ZOOM * c.q)}>{children}</g>;
};

/** depth < 1: farther away (moves less); depth > 1: closer (moves more). */
const Layer: React.FC<{ readonly depth: number; readonly children: React.ReactNode }> = ({
  depth,
  children,
}) => {
  const c = useContext(CameraCtx);
  const s = (1 + ZOOM * c.q * depth) / (1 + ZOOM * c.q);
  return <g transform={about(c.fx, c.fy, s)}>{children}</g>;
};

export const Far: React.FC<{ readonly children: React.ReactNode; readonly depth?: number }> = ({
  children,
  depth = 0.25,
}) => <Layer depth={depth}>{children}</Layer>;

export const Near: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => (
  <Layer depth={1.7}>{children}</Layer>
);
