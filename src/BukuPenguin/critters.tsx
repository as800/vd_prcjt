import React from "react";
import { blink, noise, rand } from "../buku/anim";
import { useUid } from "../buku/kit";
import { particles } from "./geom";

const LINE = "#3d3a2e";

// ---------------------------------------------------------------- whale

/**
 * A friendly whale, the part above the water. Origin at the water line under the middle of the
 * back, facing right. `spout` is the frame it blows. The top of its back is at y = -116.
 */
export const Whale: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly spout?: number;
  readonly mood?: "happy" | "squint";
  readonly seed?: number;
}> = ({ x, y, f, s = 1, spout = -999, mood = "happy", seed = 3 }) => {
  const id = useUid();
  const bob = 4 * Math.sin(f / 22 + seed);
  const roll = 1.5 * Math.sin(f / 31 + seed);
  const b = blink(f, seed);
  const tail = 12 * Math.sin(f / 16 + seed);
  const hole = { x: 60, y: -112 };
  const drops = particles({
    f,
    at: () => hole,
    from: spout,
    to: spout + 26,
    perFrame: 2,
    life: 38,
    vx: 0,
    vy: -7.5,
    spread: 2.6,
    gravity: 0.36,
    seed: 11,
  });
  const column = Math.max(0, Math.min(1, (f - spout) / 6)) * Math.max(0, 1 - (f - spout - 20) / 14);
  const body = "M -250 14 C -246 -52 -150 -112 -10 -116 C 120 -120 236 -78 262 -10 C 266 4 262 14 262 14 Z";
  return (
    <g transform={`translate(${x} ${y + bob * s}) scale(${s}) rotate(${roll})`}>
      <g transform={`rotate(${tail} -246 0)`}>
        <path
          d="M -250 0 C -270 -14 -292 -36 -318 -52 C -330 -70 -360 -78 -380 -72 C -366 -62 -356 -50 -350 -38 C -368 -38 -384 -28 -390 -14 C -360 -14 -326 -10 -300 4 Z"
          fill="#4f75a8"
          stroke="#2f4f7c"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      </g>
      <clipPath id={`${id}-w`}>
        <path d={body} />
      </clipPath>
      <path d={body} fill="#5d86ba" />
      <g clipPath={`url(#${id}-w)`}>
        <ellipse cx={120} cy={14} rx={170} ry={34} fill="#b9d3ee" />
        <ellipse cx={-40} cy={-98} rx={90} ry={14} fill="rgba(255,255,255,0.22)" />
        {[
          [-120, -60, 9],
          [-80, -84, 6],
          [-30, -70, 8],
          [20, -92, 5],
        ].map(([cx, cy, r]) => (
          <circle key={cx} cx={cx} cy={cy} r={r} fill="rgba(255,255,255,0.18)" />
        ))}
      </g>
      <path d={body} fill="none" stroke="#2f4f7c" strokeWidth={4} />
      <path d="M 150 -14 Q 205 8 252 -14" stroke="#2f4f7c" strokeWidth={4} fill="none" strokeLinecap="round" />
      <ellipse cx={206} cy={-30} rx={10} ry={6} fill="#f2a7a7" opacity={0.6} />
      {mood === "squint" || b < 0.3 ? (
        <path d="M 166 -50 Q 176 -60 186 -50" stroke="#1f2a3a" strokeWidth={4} fill="none" strokeLinecap="round" />
      ) : (
        <g transform={`translate(176 -50) scale(1 ${b})`}>
          <circle r={10} fill="#fff" stroke="#2f4f7c" strokeWidth={2.5} />
          <circle cx={2} cy={1} r={5.5} fill="#1f2a3a" />
          <circle cx={4} cy={-2} r={2} fill="#fff" />
        </g>
      )}
      <ellipse cx={hole.x} cy={hole.y + 2} rx={7} ry={3} fill="#2f4f7c" />
      {column > 0 ? (
        <path
          d={`M ${hole.x - 5} ${hole.y} C ${hole.x - 12} ${hole.y - 60 * column} ${hole.x - 30} ${hole.y - 110 * column} ${hole.x - 20} ${hole.y - 120 * column} C ${hole.x} ${hole.y - 135 * column} ${hole.x + 20} ${hole.y - 118 * column} ${hole.x + 26} ${hole.y - 108 * column} C ${hole.x + 30} ${hole.y - 70 * column} ${hole.x + 10} ${hole.y - 40 * column} ${hole.x + 5} ${hole.y} Z`}
          fill="rgba(230,245,255,0.85)"
          stroke="rgba(150,200,240,0.9)"
          strokeWidth={2}
        />
      ) : null}
      {drops.map((d) => (
        <circle key={d.i} cx={d.x} cy={d.y} r={3 + 3 * rand(d.i)} fill="#e6f5ff" stroke="#9fd0f2" strokeWidth={1} opacity={1 - d.age} />
      ))}
    </g>
  );
};

// ---------------------------------------------------------------- crab

export const Crab: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  /** Scuttling (sideways) */
  readonly walking?: boolean;
  readonly seed?: number;
}> = ({ x, y, f, s = 1, walking = false, seed = 1 }) => {
  const step = walking ? f * 0.9 : 0;
  const bob = walking ? 2 * Math.abs(Math.sin(step)) : 0;
  const snap = Math.max(0, Math.sin(f / 9 + seed)) ** 6;
  const b = blink(f, seed + 4);
  const RED = "#ec6a52";
  const RED_LINE = "#a63a2a";
  return (
    <g transform={`translate(${x} ${y - bob}) scale(${s})`}>
      <ellipse cx={0} cy={bob + 2} rx={30} ry={5} fill="rgba(90,60,20,0.2)" />
      {[-1, 1].map((side) =>
        [0, 1, 2].map((k) => {
          const a = side * (40 + k * 18) + (walking ? 12 * Math.sin(step + k * 1.3 + (side > 0 ? 0 : Math.PI)) : 0);
          return (
            <path
              key={`${side}${k}`}
              d={`M ${side * 16} -16 q ${side * 14} ${-6 + k * 2} ${side * 20} 14`}
              transform={`rotate(${(a - side * 58) * 0.5} ${side * 16} -16)`}
              stroke={RED_LINE}
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
            />
          );
        }),
      )}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 30} -34) rotate(${side * (-20 + 8 * snap)})`}>
          <path d={`M ${-side * 10} 14 L 0 0`} stroke={RED_LINE} strokeWidth={5} strokeLinecap="round" />
          <ellipse cx={side * 4} cy={-8} rx={10} ry={9} fill={RED} stroke={RED_LINE} strokeWidth={2.5} />
          <path
            transform={`rotate(${side * -30 * snap} ${side * 4} -14)`}
            d={`M ${side * 4} -14 q ${side * 10} -10 ${side * 2} -16 q ${side * 2} 8 ${side * -6} 12 Z`}
            fill={RED}
            stroke={RED_LINE}
            strokeWidth={2.5}
          />
        </g>
      ))}
      <path d="M -6 -30 L -9 -44 M 6 -30 L 9 -44" stroke={RED_LINE} strokeWidth={3} />
      <ellipse cx={0} cy={-22} rx={26} ry={15} fill={RED} stroke={RED_LINE} strokeWidth={3} />
      <ellipse cx={-6} cy={-28} rx={10} ry={4} fill="rgba(255,255,255,0.3)" />
      {[-9, 9].map((ex) => (
        <g key={ex} transform={`translate(${ex} -47) scale(1 ${b})`}>
          <circle r={5.5} fill="#fff" stroke={RED_LINE} strokeWidth={2} />
          <circle cx={1} cy={0.5} r={2.6} fill="#222" />
        </g>
      ))}
      <path d="M -6 -16 Q 0 -11 6 -16" stroke={RED_LINE} strokeWidth={2.5} fill="none" strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- seagull

export const Gull: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly s?: number;
  readonly flip?: boolean;
  readonly tilt?: number;
  readonly seed?: number;
}> = ({ x, y, f, s = 1, flip = false, tilt = 0, seed = 0 }) => {
  const ph = f * 0.42 + seed;
  const flap = Math.sin(ph + 0.5 * Math.sin(ph));
  const wing = (far: boolean) => (
    <g transform={`rotate(${(far ? -1 : 1) * 4 + flap * (far ? -38 : 46)} -4 -4) scale(1 ${far ? 0.8 : 1})`}>
      <path
        d="M -4 -4 C -12 -30 -36 -44 -64 -40 C -50 -30 -40 -22 -30 -12 C -24 -8 -14 -4 -4 -4 Z"
        fill={far ? "#a9b3bf" : "#c8d0d9"}
        stroke="#5b6470"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path d="M -64 -40 C -56 -34 -50 -30 -46 -26 C -52 -30 -58 -34 -64 -40 Z" fill="#3c4148" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y + 3 * flap}) scale(${flip ? -s : s} ${s}) rotate(${tilt})`}>
      {wing(true)}
      <path d="M -30 0 L -44 -6 L -42 6 Z" fill="#c8d0d9" stroke="#5b6470" strokeWidth={2} strokeLinejoin="round" />
      <ellipse cx={0} cy={0} rx={28} ry={11} fill="#fbfbfb" stroke="#5b6470" strokeWidth={2.2} />
      <circle cx={24} cy={-7} r={10} fill="#fbfbfb" stroke="#5b6470" strokeWidth={2.2} />
      <path d="M 32 -8 L 46 -5 L 32 -2 Z" fill="#f5b041" stroke="#b9770e" strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={27} cy={-10} r={2.4} fill="#222" />
      {wing(false)}
    </g>
  );
};

// ---------------------------------------------------------------- fish

/** A fish leaping out of the water and back in, from `start` for `dur` frames. */
export const JumpFish: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly f: number;
  readonly start: number;
  readonly dist?: number;
  readonly height?: number;
  readonly dur?: number;
  readonly s?: number;
  readonly color?: string;
}> = ({ x, y, f, start, dist = 110, height = 90, dur = 30, s = 1, color = "#f4a259" }) => {
  const k = (f - start) / dur;
  const splash = (at: number, cx: number) => {
    const u = (f - at) / 18;
    if (u < 0 || u > 1) return null;
    return (
      <g opacity={1 - u}>
        <ellipse cx={cx} cy={y} rx={10 + 26 * u} ry={3 + 6 * u} fill="none" stroke="#e8f6ff" strokeWidth={3} />
        {[-1, -0.4, 0.4, 1].map((d) => (
          <circle key={d} cx={cx + d * 14 * (0.5 + u)} cy={y - 26 * Math.sin(Math.PI * u) * (1 - Math.abs(d) * 0.3)} r={3} fill="#e8f6ff" />
        ))}
      </g>
    );
  };
  const body =
    k >= 0 && k <= 1 ? (
      <g
        transform={`translate(${x + dist * k} ${y - 4 * height * k * (1 - k)}) rotate(${(Math.atan2(-4 * height * (1 - 2 * k), dist) * 180) / Math.PI}) scale(${s})`}
      >
        <path d="M -22 0 L -34 -10 L -32 0 L -34 10 Z" fill={color} stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
        <ellipse cx={0} cy={0} rx={24} ry={11} fill={color} stroke={LINE} strokeWidth={2.2} />
        <path d="M -4 -10 Q 2 -18 8 -10" fill={color} stroke={LINE} strokeWidth={2} />
        <circle cx={12} cy={-3} r={2.6} fill="#222" />
        <path d="M -8 -6 Q -4 0 -8 6" stroke="rgba(0,0,0,0.25)" strokeWidth={2} fill="none" />
      </g>
    ) : null;
  return (
    <g>
      {splash(start, x)}
      {splash(start + dur, x + dist)}
      {body}
    </g>
  );
};

// ---------------------------------------------------------------- lizard

/** A little desert lizard doing push-ups on a rock. Origin on the rock top. */
export const Lizard: React.FC<{ readonly x: number; readonly y: number; readonly f: number; readonly s?: number }> = ({
  x,
  y,
  f,
  s = 1,
}) => {
  const bout = Math.sin(f / 40) > 0.2;
  const push = bout ? Math.max(0, Math.sin(f * 0.6)) * 6 : 0;
  const tongue = Math.sin(f / 23) > 0.93;
  const b = blink(f, 9);
  const C = "#9bb05a";
  const CL = "#5e6e2c";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={`M -20 -4 C -40 0 -52 -6 -54 -16 C -52 -22 -46 -20 -46 -14`} stroke={CL} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d={`M -20 -4 C -40 0 -52 -6 -54 -16 C -52 -22 -46 -20 -46 -14`} stroke={C} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M -14 -2 l -6 6 M 12 -2 l 6 6" stroke={CL} strokeWidth={4} strokeLinecap="round" />
      <g transform={`translate(0 ${-push})`}>
        <ellipse cx={0} cy={-6} rx={22} ry={8} fill={C} stroke={CL} strokeWidth={2.5} />
        <ellipse cx={24} cy={-10} rx={11} ry={7.5} fill={C} stroke={CL} strokeWidth={2.5} />
        {tongue ? <path d="M 34 -8 l 8 1 l 3 -2 M 42 -7 l 3 2" stroke="#e05a6a" strokeWidth={1.8} fill="none" strokeLinecap="round" /> : null}
        <g transform={`translate(26 -13) scale(1 ${b})`}>
          <circle r={3.2} fill="#fff" stroke={CL} strokeWidth={1.2} />
          <circle cx={0.8} r={1.6} fill="#222" />
        </g>
        <circle cx={-6} cy={-9} r={2} fill="#c9d68a" />
        <circle cx={6} cy={-10} r={1.6} fill="#c9d68a" />
      </g>
      <path d="M -10 -2 l -4 7 M 16 -4 l 4 7" stroke={CL} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
};

// ---------------------------------------------------------------- fennec fox

/** A fennec fox with huge ears peeking over a dune. Origin at the dune edge it hides behind. */
export const Fennec: React.FC<{ readonly x: number; readonly y: number; readonly f: number; readonly s?: number; readonly peek: number }> = ({
  x,
  y,
  f,
  s = 1,
  peek,
}) => {
  const b = blink(f, 31);
  const twitch = Math.max(0, Math.sin(f / 29)) ** 16 * 14;
  const C = "#e9c08a";
  const CL = "#8a6234";
  return (
    <g transform={`translate(${x} ${y + (1 - peek) * 60}) scale(${s}) rotate(${4 * noise(f, 32)})`}>
      <g transform={`rotate(${-14 - twitch} -14 -30)`}>
        <path d="M -14 -30 L -40 -96 L -2 -44 Z" fill={C} stroke={CL} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M -16 -38 L -34 -84 L -8 -46 Z" fill="#f3b3a6" />
      </g>
      <g transform={`rotate(${14} 14 -30)`}>
        <path d="M 14 -30 L 40 -96 L 2 -44 Z" fill={C} stroke={CL} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M 16 -38 L 34 -84 L 8 -46 Z" fill="#f3b3a6" />
      </g>
      <ellipse cx={0} cy={-22} rx={26} ry={22} fill={C} stroke={CL} strokeWidth={2.5} />
      <path d="M -10 -10 Q 0 6 10 -10 Z" fill="#fff6e8" />
      {[-9, 9].map((ex) => (
        <g key={ex} transform={`translate(${ex} -26) scale(1 ${b})`}>
          <circle r={4.6} fill="#2a1f14" />
          <circle cx={1.4} cy={-1.4} r={1.5} fill="#fff" />
        </g>
      ))}
      <ellipse cx={0} cy={-11} rx={3.6} ry={2.6} fill="#2a1f14" />
    </g>
  );
};
