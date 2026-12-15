import React from "react";
import { interpolateColors } from "remotion";
import { Layer, Paper, rand, wavyBand } from "../Prometheus/paper";
import { Bands, Moon, Stars, Sun } from "../Prometheus/scenery";
import { FlowerField, GrassTufts, Puff, WheatRow } from "./land";
import { SPRING, WINTER, WITHER } from "./look";

/** A colour through the year: spring green, withered gold-brown, winter. */
export const tone = (spring: string, dead: string, winter: string, wither: number, snow: number) =>
  interpolateColors(snow, [0, 1], [interpolateColors(wither, [0, 1], [spring, dead]), winter]);

/** Small paper birds crossing the sky. */
export const Birds: React.FC<{
  readonly t: number;
  readonly n?: number;
  readonly y?: number;
  readonly seed?: number;
  readonly color?: string;
}> = ({ t, n = 4, y = 480, seed = 1, color = "#3d4a5a" }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const sp = 70 + rand(seed + i) * 50;
      const x = ((rand(seed + i * 3) * 1700 + t * sp) % 1700) - 300;
      const yy = y + rand(seed + i * 5) * 220 + Math.sin(t * 1.5 + i) * 20;
      const flap = Math.sin(t * 9 + i * 2) * 11;
      const s = 0.7 + rand(seed + i * 7) * 0.6;
      return (
        <path
          key={i}
          transform={`translate(${x.toFixed(1)} ${yy.toFixed(1)}) scale(${s.toFixed(2)})`}
          d={`M -26 ${-flap} Q -12 ${-6 - flap * 0.4} 0 2 Q 12 ${-6 - flap * 0.4} 26 ${-flap} Q 12 -1 0 8 Q -12 -1 -26 ${-flap} Z`}
          fill={color}
        />
      );
    })}
  </g>
);

/**
 * The meadow of Demeter, in layers: sky, far hills, a wheat field and the near flower meadow.
 * `wither` turns it gold and brown, `snow` turns it to winter. The near ground starts at
 * `groundY`. Children are drawn on the near ground; `front` in the foreground.
 */
export const Meadow: React.FC<{
  readonly t: number;
  readonly wither?: number;
  readonly snow?: number;
  readonly groundY?: number;
  readonly night?: boolean;
  readonly sun?: boolean;
  readonly sunX?: number;
  readonly birds?: number;
  readonly flowers?: number;
  readonly bloom?: (x: number, y: number) => number;
  readonly seed?: number;
  readonly children?: React.ReactNode;
  readonly front?: React.ReactNode;
}> = ({
  t,
  wither = 0,
  snow = 0,
  groundY = 1080,
  night = false,
  sun = true,
  sunX = 820,
  birds = 0,
  flowers = 70,
  bloom,
  seed = 1,
  children,
  front,
}) => {
  const c = (spring: string, dead: string, winter: string) => tone(spring, dead, winter, wither, snow);
  const skyHigh = night ? "#262a4c" : c(SPRING.skyHigh, WITHER.sky, WINTER.sky);
  const skyMid = night ? "#3b3a63" : c("#a9dbee", "#d4c199", "#c8d5e4");
  const skyLow = night ? "#5e5279" : c(SPRING.skyLow, WITHER.skyLow, WINTER.skyLow);
  const hillFar = c(SPRING.hillFar, "#c4ab70", "#c9d4e2");
  const hill = c(SPRING.hill, WITHER.hill, "#dde5ef");
  const field = c("#d9b452", "#b79856", "#e7edf5");
  const grass = c(SPRING.grass, WITHER.grass, WINTER.snow);
  const grassDark = c(SPRING.grassDark, WITHER.grassDark, WINTER.snowShade);
  const g = groundY;
  return (
    <>
      <Layer depth={0.1}>
        <Bands
          back={skyHigh}
          bands={[
            [g - 560, skyMid],
            [g - 330, skyLow],
          ]}
          bottom={g + 400}
          seed={seed + 11}
        />
        {night ? (
          <>
            <Stars count={40} seed={seed + 12} top={-200} bottom={g - 400} color="#f1e6c0" />
            <Moon x={sunX} y={g - 760} r={70} />
          </>
        ) : sun ? (
          <Sun x={sunX} y={g - 700} r={82} />
        ) : null}
        {!night
          ? [0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${((((i * 520 + t * 14) % 1700) + 1700) % 1700) - 300} ${g - 820 + i * 120})`}>
                <Puff w={260 + i * 60} color={snow > 0.3 ? "#eef2f7" : "#ffffff"} seed={seed + 20 + i} />
              </g>
            ))
          : null}
        {birds > 0 ? <Birds t={t} n={birds} y={g - 760} seed={seed + 30} /> : null}
      </Layer>
      <Layer depth={0.3}>
        <Paper d={wavyBand(g - 250, 40, 3, seed + 31)} fill={hillFar} kind="torn" jitter={0} seed={seed + 31} />
      </Layer>
      <Layer depth={0.5}>
        <Paper d={wavyBand(g - 180, 26, 2, seed + 37)} fill={hill} kind="torn" jitter={0} seed={seed + 37} />
        <Paper d={wavyBand(g - 135, 12, 4, seed + 41)} fill={field} kind="torn" jitter={0} seed={seed + 41} />
        {snow < 0.9 ? (
          <g opacity={1 - snow}>
            <WheatRow y={g - 108} t={t} gap={15} scale={0.45} wither={wither} seed={seed + 43} />
            <WheatRow y={g - 80} t={t} gap={19} scale={0.58} wither={wither} seed={seed + 47} />
          </g>
        ) : null}
      </Layer>
      <Layer depth={1}>
        <Paper d={wavyBand(g - 30, 12, 3, seed + 51)} fill={grass} kind="torn" jitter={0} seed={seed + 51} />
        <GrassTufts y={g - 20} t={t} color={grassDark} h={34} seed={seed + 53} />
        {flowers > 0 && snow < 0.9 ? (
          <g opacity={1 - snow}>
            <FlowerField y0={g - 10} y1={g + 560} count={flowers} t={t} wither={wither} bloom={bloom} seed={seed + 57} />
          </g>
        ) : null}
        {children}
      </Layer>
      <Layer depth={1.25}>
        <GrassTufts y={g + 760} t={t} gap={28} h={120} color={grassDark} seed={seed + 61} />
        {front}
      </Layer>
    </>
  );
};
