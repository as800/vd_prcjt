import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { limb, rrect } from "./characters";
import {
  EARTH,
  Glow,
  OLYMPUS,
  Paper,
  ellipse,
  rand,
  star,
  useJitter,
  wavyBand,
} from "./paper";

/* --------------------------------------------------------------- sky bits */

export const Stars: React.FC<{
  readonly count?: number;
  readonly seed?: number;
  readonly top?: number;
  readonly bottom?: number;
  readonly color?: string;
  readonly opacity?: number;
}> = ({
  count = 26,
  seed = 1,
  top = -200,
  bottom = 900,
  color = "#f1dfa0",
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  return (
    <g opacity={opacity}>
      {new Array(count).fill(0).map((_, i) => {
        const x = -150 + rand(seed + i * 1.3) * 1380;
        const y = top + rand(seed + i * 2.7) * (bottom - top);
        const r = 5 + rand(seed + i * 4.1) * 11;
        const tw = 0.75 + 0.25 * rand(seed + i + Math.floor(frame / 5) * 0.37);
        return r > 11 ? (
          <Paper
            key={i}
            d={star(x, y, r * tw * 1.4)}
            fill={color}
            seed={seed + i}
            jitter={0.4}
          />
        ) : (
          <circle key={i} cx={x} cy={y} r={r * 0.4 * tw} fill={color} />
        );
      })}
    </g>
  );
};

export const Moon: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly r?: number;
  readonly seed?: number;
}> = ({ x, y, r = 90, seed = 90 }) => (
  <g>
    <Glow x={x} y={y} r={r * 3.2} color="cold" opacity={0.7} />
    <Paper d={ellipse(x, y, r, r)} fill="#f1ead2" seed={seed} jitter={0.3} />
    <Paper
      d={ellipse(x + r * 0.3, y - r * 0.2, r * 0.22, r * 0.18)}
      fill="#ddd2b2"
      seed={seed + 1}
      jitter={0.3}
    />
    <Paper
      d={ellipse(x - r * 0.35, y + r * 0.3, r * 0.15, r * 0.13)}
      fill="#ddd2b2"
      seed={seed + 2}
      jitter={0.3}
    />
  </g>
);

export const Sun: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly r?: number;
  readonly seed?: number;
}> = ({ x, y, r = 80, seed = 95 }) => (
  <g>
    <Glow x={x} y={y} r={r * 3.4} color="gold" opacity={0.8} />
    <Paper d={star(x, y, r * 1.35, 12)} fill="#f0b24a" seed={seed} jitter={0.3} />
    <Paper d={ellipse(x, y, r, r)} fill="#f7d26a" seed={seed + 1} jitter={0.3} />
  </g>
);

const cloudPath = (w: number, seed: number) => {
  const n = 5;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    pts.push([-w / 2 + f * w, -Math.sin(f * Math.PI) * w * 0.12]);
  }
  let d = `M ${pts[0][0]} 0 L ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i <= n; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const r = (Math.hypot(x1 - x0, y1 - y0) / 2) * (1.0 + rand(seed + i) * 0.25);
    d += ` A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d + ` L ${pts[n][0]} 0 Z`;
};

/** A paper cloud with a flat underside; origin at the middle of its base. */
export const Cloud: React.FC<{
  readonly w?: number;
  readonly color?: string;
  readonly shade?: string;
  readonly seed?: number;
  readonly kind?: "cut" | "torn";
}> = ({
  w = 400,
  color = OLYMPUS.cloud,
  shade = OLYMPUS.cloudShade,
  seed = 1,
  kind = "cut",
}) => (
  <g>
    <g transform={`translate(${w * 0.08} 14)`}>
      <Paper d={cloudPath(w * 0.9, seed + 7)} fill={shade} seed={seed} kind={kind} jitter={0.4} />
    </g>
    <Paper d={cloudPath(w, seed)} fill={color} seed={seed + 1} kind={kind} jitter={0.4} />
  </g>
);

/* ----------------------------------------------------------------- Olympus */

/** A golden column; origin at its base centre. */
export const Pillar: React.FC<{
  readonly h?: number;
  readonly w?: number;
  readonly seed?: number;
}> = ({ h = 700, w = 90, seed = 1 }) => (
  <g>
    <Paper d={rrect(-w * 0.75, -30, w * 1.5, 30, 4)} fill={OLYMPUS.goldDark} seed={seed} jitter={0} />
    <Paper d={rrect(-w / 2, -h + 50, w, h - 80, 2)} fill={OLYMPUS.gold} seed={seed + 1} jitter={0} />
    {[-0.3, -0.1, 0.1, 0.3].map((f, i) => (
      <path
        key={i}
        d={`M ${f * w - 3} ${-h + 64} L ${f * w + 3} ${-h + 64} L ${f * w + 3} ${-44} L ${f * w - 3} ${-44} Z`}
        fill={OLYMPUS.goldDark}
        opacity={0.55}
      />
    ))}
    <Paper d={rrect(-w * 0.8, -h + 18, w * 1.6, 34, 6)} fill={OLYMPUS.goldLight} seed={seed + 2} jitter={0} />
    <Paper d={ellipse(-w * 0.72, -h + 50, 16, 16)} fill={OLYMPUS.gold} seed={seed + 3} jitter={0} />
    <Paper d={ellipse(w * 0.72, -h + 50, 16, 16)} fill={OLYMPUS.gold} seed={seed + 4} jitter={0} />
    <Paper d={rrect(-w * 0.9, -h, w * 1.8, 22, 3)} fill={OLYMPUS.goldDark} seed={seed + 5} jitter={0} />
  </g>
);

/** The golden palace front: steps, columns, architrave and pediment. Origin: floor centre. */
export const Palace: React.FC<{ readonly seed?: number }> = ({ seed = 200 }) => (
  <g>
    <Paper d="M -470 -640 L 470 -640 L 470 -600 L -470 -600 Z" fill={OLYMPUS.goldDark} seed={seed} jitter={0} />
    <Paper d="M -500 -640 L 0 -860 L 500 -640 Z" fill={OLYMPUS.gold} seed={seed + 1} jitter={0} />
    <Paper d="M -400 -652 L 0 -820 L 400 -652 Z" fill={OLYMPUS.blue} seed={seed + 2} jitter={0} />
    <Paper d={star(0, -716, 34)} fill={OLYMPUS.goldLight} seed={seed + 3} jitter={0} />
    <Paper d="M -480 -606 L 480 -606 L 480 -570 L -480 -570 Z" fill={OLYMPUS.goldLight} seed={seed + 4} jitter={0} />
    {[-400, -240, 240, 400].map((x, i) => (
      <g key={i} transform={`translate(${x} 0)`}>
        <Pillar h={570} w={74} seed={seed + 10 + i * 10} />
      </g>
    ))}
    <Paper d="M -520 0 L 520 0 L 520 26 L -520 26 Z" fill={OLYMPUS.marble} seed={seed + 60} jitter={0} />
    <Paper d="M -560 26 L 560 26 L 560 56 L -560 56 Z" fill={OLYMPUS.pale} seed={seed + 61} jitter={0} />
    <Paper d="M -600 56 L 600 56 L 600 90 L -600 90 Z" fill={OLYMPUS.marble} seed={seed + 62} jitter={0} />
  </g>
);

/** Zeus's throne; origin at the floor centre. */
export const Throne: React.FC<{ readonly seed?: number }> = ({ seed = 260 }) => (
  <g>
    <Paper d="M -150 -560 Q 0 -650 150 -560 L 150 -120 L -150 -120 Z" fill={OLYMPUS.gold} seed={seed} jitter={0} />
    <Paper d="M -118 -540 Q 0 -610 118 -540 L 118 -160 L -118 -160 Z" fill={OLYMPUS.deep} seed={seed + 1} jitter={0} />
    <Paper d={star(0, -560, 24)} fill={OLYMPUS.goldLight} seed={seed + 2} jitter={0} />
    <Paper d="M -190 -190 L 190 -190 L 180 0 L -180 0 Z" fill={OLYMPUS.goldDark} seed={seed + 3} jitter={0} />
    <Paper d={rrect(-210, -260, 60, 90, 18)} fill={OLYMPUS.gold} seed={seed + 4} jitter={0} />
    <Paper d={rrect(150, -260, 60, 90, 18)} fill={OLYMPUS.gold} seed={seed + 5} jitter={0} />
  </g>
);

/* -------------------------------------------------------------- the earth */

/** Bare tree; origin at the root. It sways (and creaks) with `sway` degrees. */
export const BareTree: React.FC<{
  readonly color?: string;
  readonly sway?: number;
  readonly seed?: number;
}> = ({ color = EARTH.silhouette, sway = 0, seed = 120 }) => (
  <g transform={`rotate(${sway} 0 0)`}>
    <Paper d="M -24 0 L -12 -330 L 12 -330 L 26 0 Z" fill={color} seed={seed} jitter={0} />
    <Paper d={limb([-4, -200], [-130, -330], 20)} fill={color} seed={seed + 1} jitter={0} />
    <Paper d={limb([-110, -305], [-170, -320], 10)} fill={color} seed={seed + 2} jitter={0} />
    <Paper d={limb([4, -260], [120, -400], 18)} fill={color} seed={seed + 3} jitter={0} />
    <Paper d={limb([90, -360], [150, -360], 9)} fill={color} seed={seed + 4} jitter={0} />
    <Paper d={limb([0, -320], [-30, -470], 14)} fill={color} seed={seed + 5} jitter={0} />
    <Paper d={limb([-20, -420], [-80, -470], 8)} fill={color} seed={seed + 6} jitter={0} />
    <Paper d={limb([0, -330], [50, -450], 10)} fill={color} seed={seed + 7} jitter={0} />
  </g>
);

/** Dry leaves blown across the frame by the wind. */
export const Leaves: React.FC<{
  readonly count?: number;
  readonly seed?: number;
  readonly top?: number;
  readonly bottom?: number;
  readonly speed?: number;
}> = ({ count = 7, seed = 1, top = 600, bottom = 1300, speed = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <g>
      {new Array(count).fill(0).map((_, i) => {
        const period = (3 + rand(seed + i) * 3) * fps;
        const t = ((frame * speed + rand(seed + i * 3) * period) % period) / period;
        const x = -100 + t * 1300;
        const y = top + rand(seed + i * 5) * (bottom - top) + Math.sin(t * 9 + i) * 40;
        const rot = t * 720 * (rand(seed + i * 7) > 0.5 ? 1 : -1);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
            <Paper
              d="M 0 -14 Q 10 0 0 14 Q -10 0 0 -14 Z"
              fill={i % 2 ? "#6b4a2b" : "#7d5530"}
              seed={seed + i}
              jitter={0}
            />
          </g>
        );
      })}
    </g>
  );
};

/** A low mound of earth. Origin at its base centre. */
export const Mound: React.FC<{ readonly w?: number; readonly color?: string; readonly seed?: number }> = ({
  w = 420,
  color = "#3e2b20",
  seed = 140,
}) => (
  <Paper
    d={`M ${-w / 2} 0 Q ${-w * 0.35} ${-w * 0.28} 0 ${-w * 0.3} Q ${w * 0.38} ${-w * 0.28} ${w / 2} 0 Z`}
    fill={color}
    seed={seed}
    kind="torn"
    jitter={0}
  />
);

/** A hut. Its doorway glows when lit (0..1). Origin at its base centre. */
export const House: React.FC<{
  readonly lit?: number;
  readonly scale?: number;
  readonly seed?: number;
  readonly wall?: string;
  readonly roof?: string;
}> = ({ lit = 1, scale = 1, seed = 160, wall = "#6b4630", roof = "#3b2619" }) => {
  const j = useJitter(seed, 1, 4);
  return (
    <g transform={`scale(${scale})`}>
      {lit > 0 ? <Glow x={0} y={-50} r={170} opacity={0.55 * lit} /> : null}
      <Paper d="M -70 0 L -70 -90 L 70 -90 L 70 0 Z" fill={wall} seed={seed} jitter={0} />
      <Paper d="M -95 -84 L 0 -160 L 95 -84 Z" fill={roof} seed={seed + 1} jitter={0} />
      <Paper
        d="M -18 0 L -18 -52 Q 0 -66 18 -52 L 18 0 Z"
        fill={lit > 0 ? (j.dx > 0 ? "#f7b443" : "#f29a2e") : "#1c130d"}
        seed={seed + 2}
        jitter={0}
      />
      <Paper
        d={rrect(30, -66, 24, 22, 3)}
        fill={lit > 0 ? "#f7c35a" : "#1c130d"}
        seed={seed + 3}
        jitter={0}
      />
    </g>
  );
};

/** Cold rock cliff for Prometheus. Origin at the base centre. */
export const Cliff: React.FC<{
  readonly seed?: number;
  readonly rock?: string;
  readonly shade?: string;
  readonly light?: string;
}> = ({ seed = 180, rock = "#56606e", shade = "#3c4450", light = "#76808e" }) => (
  <g>
    <Paper
      d="M -420 0 L -380 -620 L -300 -900 L -120 -1080 L 60 -1040 L 210 -1110 L 340 -880 L 400 -560 L 440 0 Z"
      fill={rock}
      kind="torn"
      seed={seed}
      jitter={0}
    />
    <Paper
      d="M -300 -900 L -120 -1080 L -60 -760 L -220 -560 Z"
      fill={light}
      seed={seed + 1}
      jitter={0}
    />
    <Paper
      d="M 210 -1110 L 340 -880 L 400 -560 L 250 -700 Z"
      fill={shade}
      seed={seed + 2}
      jitter={0}
    />
    <Paper
      d="M -380 -620 L -220 -560 L -260 -200 L -400 -120 Z"
      fill={shade}
      seed={seed + 3}
      jitter={0}
    />
    <Paper
      d="M 120 -460 L 300 -380 L 330 -60 L 160 -140 Z"
      fill={light}
      seed={seed + 4}
      jitter={0}
    />
  </g>
);

/** A chain of paper links from a to b. */
export const Chain: React.FC<{
  readonly a: [number, number];
  readonly b: [number, number];
}> = ({ a, b }) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(2, Math.round(len / 34));
  const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return (
    <g>
      {new Array(n).fill(0).map((_, i) => {
        const f = (i + 0.5) / n;
        const x = a[0] + (b[0] - a[0]) * f;
        const y = a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * len * 0.06;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${ang})`}>
            <path
              d={i % 2 ? ellipse(0, 0, 20, 7) : ellipse(0, 0, 20, 12)}
              fill="none"
              stroke={i % 2 ? "#4a525d" : "#6c7480"}
              strokeWidth={7}
              filter="url(#cut)"
            />
          </g>
        );
      })}
    </g>
  );
};

/** A small rock ledge. Origin at its top centre. */
export const Ledge: React.FC<{ readonly w?: number; readonly seed?: number; readonly color?: string }> = ({
  w = 260,
  seed = 240,
  color = "#4a525d",
}) => (
  <Paper
    d={`M ${-w / 2} 0 L ${w / 2} 0 L ${w * 0.4} 50 L ${-w * 0.3} 70 Z`}
    fill={color}
    seed={seed}
    jitter={0}
  />
);

/**
 * Layered paper sky or land: a flat colour behind and torn bands in front.
 * bands: [top edge y, colour]; each band reaches down to the next one.
 */
export const Bands: React.FC<{
  readonly back?: string;
  readonly bands: [number, string][];
  readonly bottom?: number;
  readonly top?: number;
  readonly seed?: number;
  readonly amp?: number;
  readonly left?: number;
  readonly right?: number;
}> = ({
  back,
  bands,
  bottom = 2200,
  top = -300,
  seed = 1,
  amp = 22,
  left = -200,
  right = 1280,
}) => (
  <g>
    {back ? (
      <rect x={left} y={top} width={right - left} height={bottom - top} fill={back} />
    ) : null}
    {bands.map(([y, color], i) => (
      <Paper
        key={i}
        d={wavyBand(
          y,
          amp,
          2 + (i % 3),
          seed + i * 3,
          i + 1 < bands.length ? bands[i + 1][0] + amp * 3 : bottom,
          left,
          right,
        )}
        fill={color}
        kind="torn"
        jitter={0}
        seed={seed + i}
      />
    ))}
  </g>
);

/** Olympus marble floor in shadow, with gold tile lines in perspective. */
export const MarbleFloor: React.FC<{
  readonly y: number;
  readonly left?: number;
  readonly right?: number;
  readonly vx?: number;
}> = ({ y, left = -600, right = 2600, vx = 540 }) => {
  const rows = [26, 70, 140, 240, 380, 560];
  const cols: number[] = [];
  for (let x = left; x <= right; x += 160) cols.push(x);
  return (
    <g>
      <Paper
        d={`M ${left} ${y} L ${right} ${y} L ${right} ${y + 1400} L ${left} ${y + 1400} Z`}
        fill="#3e5885"
        kind="flat"
        jitter={0}
      />
      <Paper
        d={`M ${left} ${y} L ${right} ${y} L ${right} ${y + 22} L ${left} ${y + 22} Z`}
        fill={OLYMPUS.gold}
        jitter={0}
      />
      <g stroke={OLYMPUS.goldDark} strokeWidth={3} opacity={0.6}>
        {rows.map((r, i) => (
          <line key={`r${i}`} x1={left} x2={right} y1={y + 22 + r} y2={y + 22 + r} />
        ))}
        {cols.map((x, i) => (
          <line
            key={`c${i}`}
            x1={vx + (x - vx) * 0.35}
            y1={y + 22}
            x2={vx + (x - vx) * 3}
            y2={y + 1400}
          />
        ))}
      </g>
    </g>
  );
};
