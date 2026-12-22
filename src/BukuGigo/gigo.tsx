import React, { useContext } from "react";
import { noise, saccade, wave } from "../buku/anim";
import type { Gaze, Mood } from "../buku/kit";
import { Card, Layer, PopCtx, standing } from "../buku/popup";
import { type Pt, quadAt, sampleQuad, tapered } from "../BukuPenguin/geom";
import { Eye, type Standing } from "./parts";

const SKIN = "#79bd5c";
const SKIN_DARK = "#5a9c48";
const SKIN_LIGHT = "#a5d877";
const BELLY = "#f6ebae";
const SPIKE = "#f3b04a";
const LINE = "#2f5a34";
const GUM = "#e9788a";
const THROAT = "#7c2438";
const TOOTH = "#fffdf2";

// ------------------------------------------------------------------ a head made of paper planes

/** Outline of a jaw seen from above: hinge at y = 0, the tip towards the reader. */
const JAW_L = 196;
const jawPath = (inset: number) => {
  const w = 116 - inset;
  const l = JAW_L - inset;
  return `M ${-w} ${inset ? 0 : -14} L ${-w} 46 C ${-w + 4} 120 ${-w + 30} ${l} 0 ${l} C ${w - 30} ${l} ${w - 4} 120 ${w} 46 L ${w} ${inset ? 0 : -14} Z`;
};

/** A flat drawing placed in the head's own 3D space (x right, y to the reader, z up). */
const Plane: React.FC<{
  readonly at: string;
  readonly w: number;
  readonly h: number;
  /** Where the drawing's origin is inside the box. */
  readonly ox: number;
  readonly oy: number;
  readonly children: React.ReactNode;
}> = ({ at, w, h, ox, oy, children }) => (
  <div style={{ position: "absolute", left: -ox, top: -oy, width: w, height: h, transformOrigin: `${ox}px ${oy}px`, transform: at }}>
    <svg width={w} height={h} viewBox={`${-ox} ${-oy} ${w} ${h}`} style={{ position: "absolute", inset: 0, overflow: "visible", display: "block" }}>
      {children}
    </svg>
  </div>
);

/** The rim of a jaw as three standing strips (left, front, right), each with its row of teeth. */
const Rim: React.FC<{ readonly up: boolean; readonly shine: number }> = ({ up, shine }) => {
  const band = 28;
  const dir = up ? -1 : 1;
  const teeth = (len: number, n: number, size: number) =>
    Array.from({ length: n }, (_, i) => {
      const x = -len / 2 + ((i + 0.5) * len) / n;
      const big = size * (0.82 + 0.3 * ((i * 7 + (up ? 0 : 1)) % 2));
      return (
        <path
          key={i}
          d={`M ${x - 9.5} 0 Q ${x - 6} ${dir * big * 0.7} ${x} ${dir * big} Q ${x + 6} ${dir * big * 0.7} ${x + 9.5} 0 Z`}
          fill={shine > 0 ? "#ffffff" : TOOTH}
          stroke="#8b8f6f"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      );
    });
  const strip = (len: number, n: number, size: number) => (
    <>
      {teeth(len, n, size)}
      <rect x={-len / 2 - 2} y={up ? 0 : -band} width={len + 4} height={band} fill={SKIN} />
      <path
        d={`M ${-len / 2 - 2} ${up ? 0 : -band} H ${len / 2 + 2} M ${-len / 2 - 2} ${up ? band : 0} H ${len / 2 + 2}`}
        stroke={LINE}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path d={`M ${-len / 2 + 6} ${up ? 7 : -7} L ${len / 2 - 6} ${up ? 7 : -7}`} stroke={SKIN_LIGHT} strokeWidth={5} strokeLinecap="round" opacity={0.8} />
    </>
  );
  // the strips stand on the outline: [x, y, length, turn around the upright axis]
  const sides: readonly (readonly [number, number, number, number, number, number])[] = [
    [-109, 62, 130, 84, 5, 24],
    [109, 62, 130, -84, 5, 24],
    [-78, 158, 88, 50, 3, 27],
    [78, 158, 88, -50, 3, 27],
    [0, 191, 104, 0, 4, 30],
  ];
  return (
    <>
      {sides.map(([x, y, len, turn, n, size], i) => (
        <Plane key={i} at={`translate3d(${x}px, ${y}px, 0px) rotateZ(${turn}deg) rotateX(-90deg)`} w={len + 20} h={90} ox={len / 2 + 10} oy={45}>
          {strip(len, n, size)}
        </Plane>
      ))}
    </>
  );
};

/** One slice of the body, standing behind the head, with a pair of spikes on top. */
const Rib: React.FC<{ readonly w: number; readonly h: number; readonly dark: boolean }> = ({ w, h, dark }) => (
  <>
    <path
      d={`M ${-w * 0.2} ${-h + 6} l ${w * 0.07} -30 l ${w * 0.1} 26 Z M ${w * 0.03} ${-h + 4} l ${w * 0.1} -28 l ${w * 0.08} 30 Z`}
      fill={SPIKE}
      stroke="#a56a1c"
      strokeWidth={3}
      strokeLinejoin="round"
    />
    <path
      d={`M ${-w / 2} 0 C ${-w / 2 - 6} ${-h * 0.7} ${-w * 0.3} ${-h} 0 ${-h} C ${w * 0.3} ${-h} ${w / 2 + 6} ${-h * 0.7} ${w / 2} 0 Z`}
      fill={dark ? SKIN_DARK : SKIN}
      stroke={LINE}
      strokeWidth={3.5}
    />
    <ellipse cx={-w * 0.24} cy={-h * 0.62} rx={w * 0.07} ry={h * 0.07} fill={dark ? SKIN : SKIN_LIGHT} />
    <ellipse cx={w * 0.27} cy={-h * 0.56} rx={w * 0.06} ry={h * 0.06} fill={dark ? SKIN : SKIN_LIGHT} />
  </>
);

export type GigoHeadProps = {
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly f: number;
  /** 0 mouth shut … 1 wide open. */
  readonly open?: number;
  readonly mood?: Mood;
  readonly gaze?: Gaze;
  /** Height above the page; below 0 he is under water (the page hides him). */
  readonly lift?: number;
  /** Turned around the upright axis, and leaning (degrees). */
  readonly turn?: number;
  readonly roll?: number;
  /** 0..1 crying. */
  readonly tears?: number;
  /** 0..1 clean, sparkling teeth. */
  readonly shine?: number;
  readonly body?: boolean;
  readonly at?: number;
  readonly delay?: number;
  readonly seed?: number;
  /** Extra planes placed in the head's 3D space: in the lower jaw, or fixed to the upper jaw. */
  readonly inMouth?: React.ReactNode;
  readonly inUpper?: React.ReactNode;
};

/** The angle of the upper jaw. */
const jawAngle = (open: number) => 4 + 74 * open;

/**
 * Gigo the crocodile coming straight at the reader: two jaws hinged like a paper box that really
 * open and shut, eyes on a forehead behind them, and a body of standing slices. (x, y) is the
 * hinge of the jaws; the snout reaches about 200 px towards the reader.
 */
export const GigoHead: React.FC<GigoHeadProps> = ({
  x,
  y,
  s = 1,
  f,
  open = 0,
  mood = "happy",
  gaze,
  lift = 0,
  turn = 0,
  roll = 0,
  tears = 0,
  shine = 0,
  body = true,
  at,
  delay = 0,
  seed = 7,
  inMouth,
  inUpper,
}) => {
  const ctx = useContext(PopCtx);
  const p = standing(ctx, x, y, at, delay);
  if (p <= 0.015) return null;
  if (ctx.mode === "shadow") {
    const up = Math.max(0, Math.min(1, p)) * Math.max(0, Math.min(1, 1 + lift / 150));
    return (
      <svg style={{ position: "absolute", left: x, top: y, overflow: "visible" }} width={1} height={1}>
        <g transform={`scale(${s * up}) rotate(${turn})`}>
          <path d="M -128 -60 L 150 -80 L 190 -30 L 150 80 Q 120 226 10 222 Q -112 214 -124 60 Z" />
          {body ? <path d="M -140 -20 L -132 -210 L -20 -330 L 170 -300 L 240 -120 L 180 0 Z" opacity={0.85} /> : null}
        </g>
      </svg>
    );
  }
  if (ctx.mode === "flat") return null;
  const breath = wave(f, 70, seed);
  const g = gaze ?? saccade(f, seed);
  const a = jawAngle(open);
  // the eyes ride up as the snout rises, so they always look over it
  const eyeZ = 112 + 134 * open + breath * 2;
  const wag = noise(f * 1.6, seed) * 14;
  const ribs: readonly (readonly [number, number, number, number])[] = [
    [0, -58, 268, 132],
    [0, -112, 292, 150],
    [2 + wag * 0.1, -168, 270, 138],
    [8 + wag * 0.3, -222, 218, 112],
    [22 + wag * 0.7, -272, 152, 82],
    [46 + wag * 1.3, -316, 96, 56],
    [80 + wag * 2, -350, 54, 34],
  ];
  const grow = Math.max(0.02, p);
  const foreTop = eyeZ - 6;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 0,
        height: 0,
        transformStyle: "preserve-3d",
        transform: `translateZ(${lift + 1}px) rotateZ(${turn}deg) rotateY(${roll}deg) scale3d(${s}, ${s * (0.5 + 0.5 * Math.min(1, grow))}, ${s * grow})`,
      }}
    >
      {body
        ? ribs.map(([rx, ry, w, h], i) => (
            <Plane key={i} at={`translate3d(${rx}px, ${ry}px, 0px) rotateX(-90deg)`} w={w + 30} h={h + 50} ox={w / 2 + 15} oy={h + 40}>
              <Rib w={w} h={h + breath * 2} dark={i % 2 === 1} />
            </Plane>
          ))
        : null}
      {/* front feet */}
      {body
        ? [-1, 1].map((d) => (
            <Plane key={d} at={`translate3d(${d * 158}px, -22px, 0px) rotateX(-84deg)`} w={120} h={110} ox={60} oy={100}>
              <path d={`M ${-d * 44} -76 Q ${d * 24} -88 ${d * 34} -20 L ${d * 44} 0 L ${-d * 30} 0 Q ${-d * 20} -30 ${-d * 44} -40 Z`} fill={SKIN} stroke={LINE} strokeWidth={3.5} strokeLinejoin="round" />
              {[-20, 2, 24].map((q) => (
                <path key={q} d={`M ${d * q - 8} 1 l 8 -15 l 8 15 Z`} fill={TOOTH} stroke={LINE} strokeWidth={2} strokeLinejoin="round" />
              ))}
            </Plane>
          ))
        : null}

      {/* forehead with the eyes */}
      <Plane at="translate3d(0px, -14px, 0px) rotateX(-86deg)" w={330} h={420} ox={165} oy={410}>
        <path
          d={`M -122 0 L -120 -52 C -112 ${-foreTop + 30} -104 ${-foreTop - 36} -56 ${-foreTop - 40} C -26 ${-foreTop - 42} -14 ${-foreTop - 27} 0 ${-foreTop - 27} C 14 ${-foreTop - 27} 26 ${-foreTop - 42} 56 ${-foreTop - 40} C 104 ${-foreTop - 36} 112 ${-foreTop + 30} 120 -52 L 122 0 Z`}
          fill={SKIN}
          stroke={LINE}
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
        <ellipse cx={-90} cy={-foreTop + 34} rx={15} ry={9} fill="#f7a58b" opacity={0.8} />
        <ellipse cx={90} cy={-foreTop + 34} rx={15} ry={9} fill="#f7a58b" opacity={0.8} />
        <Eye cx={-55} cy={-eyeZ} r={31} side={-1} f={f} mood={mood} gaze={g} seed={seed} lid={SKIN_DARK} line={LINE} />
        <Eye cx={55} cy={-eyeZ} r={31} side={1} f={f} mood={mood} gaze={g} seed={seed} lid={SKIN_DARK} line={LINE} />
        {[-1, 1].map((d) => (
          <path
            key={d}
            d={`M ${d * 30} ${-eyeZ - 40 - (mood === "surprised" ? 6 : 0) - (mood === "sad" ? 10 : 0)} q ${d * 24} ${mood === "sad" ? 2 : -12} ${d * 50} ${mood === "sad" ? 22 : 4}`}
            stroke={LINE}
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
          />
        ))}
      </Plane>

      {/* tears run down the cheeks and jump off */}
      {tears > 0
        ? [-1, 1].flatMap((d) =>
            [0, 1, 2, 3].map((i) => {
              const u = (f / 34 + i / 4 + (d > 0 ? 0.12 : 0)) % 1;
              const tx = d * (76 + 74 * u);
              const tz = eyeZ - 8 + 40 * Math.sin(Math.PI * Math.min(1, u * 1.35)) - (eyeZ + 8) * u * u;
              return (
                <Plane key={`${d}${i}`} at={`translate3d(${tx}px, ${-4 + 60 * u}px, ${tz}px) rotateX(-80deg)`} w={40} h={44} ox={20} oy={22}>
                  <path
                    d="M 0 -17 C 9 -4 12 2 12 7 A 12 12 0 0 1 -12 7 C -12 2 -9 -4 0 -17 Z"
                    fill="#7cc8f2"
                    stroke="#3b87b8"
                    strokeWidth={2.5}
                    transform={`rotate(${-d * 50 * (1 - u)}) scale(${tears * (0.7 + 0.5 * u)})`}
                  />
                </Plane>
              );
            }),
          )
        : null}

      {/* lower jaw */}
      <Plane at="translate3d(0px, 0px, 8px)" w={260} h={240} ox={130} oy={20}>
        <path d={jawPath(0)} fill={SKIN_DARK} stroke={LINE} strokeWidth={3} />
      </Plane>
      <Plane at="translate3d(0px, 0px, 33px)" w={260} h={240} ox={130} oy={20}>
        <path d={jawPath(0)} fill={SKIN} stroke={LINE} strokeWidth={3.5} />
        <path d={jawPath(13)} fill={GUM} stroke="#b94b62" strokeWidth={3} />
        <path d="M -62 0 C -72 70 -52 146 0 150 C 52 146 72 70 62 0 Z" fill="#f7a3ae" stroke="#cf6478" strokeWidth={3} />
        <path d="M 0 14 L 0 122" stroke="#df7f90" strokeWidth={5} strokeLinecap="round" />
        <rect x={-100} y={-2} width={200} height={20} fill={THROAT} opacity={0.55} />
      </Plane>
      <div style={{ position: "absolute", transformStyle: "preserve-3d", transform: "translateZ(35px)" }}>
        <Rim up shine={shine} />
      </div>

      {/* the dark throat between the jaws */}
      {open > 0.04 ? (
        <Plane at="translate3d(0px, 2px, 30px) rotateX(-90deg)" w={220} h={90} ox={110} oy={80}>
          <path d={`M -103 0 L -103 ${-30 - 24 * open} L 103 ${-30 - 24 * open} L 103 0 Z`} fill={THROAT} />
        </Plane>
      ) : null}

      {inMouth}

      {/* upper jaw, hinged above the lower one */}
      <div style={{ position: "absolute", transformStyle: "preserve-3d", transform: `translateZ(58px) rotateX(${a}deg)` }}>
        <Plane at="translate3d(0px, 0px, 2px)" w={260} h={240} ox={130} oy={20}>
          <path d={jawPath(0)} fill={SKIN} stroke={LINE} strokeWidth={3.5} />
          <path d={jawPath(13)} fill="#e2687c" stroke="#b94b62" strokeWidth={3} />
          {[40, 70, 100, 130].map((q) => (
            <path key={q} d={`M ${-74 + q * 0.18} ${q} Q 0 ${q + 18} ${74 - q * 0.18} ${q}`} stroke="#c4506a" strokeWidth={5} strokeLinecap="round" fill="none" />
          ))}
          <rect x={-102} y={0} width={204} height={26} fill={THROAT} opacity={0.5} />
        </Plane>
        <Plane at="translate3d(0px, 0px, 28px)" w={260} h={240} ox={130} oy={20}>
          {/* no line along the hinge, where this sheet cuts through the forehead */}
          <path d={jawPath(0).replace(" Z", "")} fill={SKIN} stroke={LINE} strokeWidth={3.5} />
          <path d="M -52 14 C -44 90 -36 130 0 134 C 36 130 44 90 52 14 Z" fill={SKIN_LIGHT} opacity={0.7} />
          {[
            [-74, 40],
            [76, 58],
            [-58, 96],
            [60, 108],
          ].map(([q, r]) => (
            <ellipse key={q} cx={q} cy={r} rx={10} ry={8} fill={SKIN_DARK} opacity={0.7} />
          ))}
        </Plane>
        {/* nostrils stand up at the tip of the snout */}
        <Plane at="translate3d(0px, 158px, 27px) rotateX(-80deg)" w={140} h={50} ox={70} oy={44}>
          <path d="M -58 2 C -58 -36 -14 -38 -8 -8 Q 0 -14 8 -8 C 14 -38 58 -36 58 2 Z" fill={SKIN} stroke={LINE} strokeWidth={3.5} strokeLinejoin="round" />
          <ellipse cx={-32} cy={-13} rx={9} ry={7} fill="#35613a" />
          <ellipse cx={32} cy={-13} rx={9} ry={7} fill="#35613a" />
        </Plane>
        <div style={{ position: "absolute", transformStyle: "preserve-3d", transform: "translateZ(3px)" }}>
          <Rim up={false} shine={shine} />
        </div>
        {inUpper}
      </div>
    </div>
  );
};

/** A plane for things in the mouth, standing at (x, y, z) of the head's space and facing the reader. */
export const MouthCard: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly lean?: number;
  readonly children: React.ReactNode;
}> = ({ x, y, z, lean = 78, children }) => (
  <Plane at={`translate3d(${x}px, ${y}px, ${z}px) rotateX(${-lean}deg)`} w={300} h={300} ox={150} oy={150}>
    {children}
  </Plane>
);

// ------------------------------------------------------------------ side view

/** The line of Gigo's back in the side view, from the top of his head (0) to the tip of his tail (1). */
export const gigoBack = (t: number, tail = 0): Pt => {
  const parts: readonly (readonly [Pt, Pt, Pt])[] = [
    [{ x: 150, y: -186 }, { x: 104, y: -158 }, { x: 40, y: -150 }],
    [{ x: 40, y: -150 }, { x: -60, y: -146 }, { x: -134, y: -104 }],
    [{ x: -134, y: -104 }, { x: -226, y: -44 }, { x: -338, y: -46 - tail }],
  ];
  const u = Math.max(0, Math.min(0.9999, t)) * 3;
  const i = Math.floor(u);
  return quadAt(parts[i][0], parts[i][1], parts[i][2], u - i);
};

type GigoSideProps = Standing & {
  readonly f: number;
  readonly mood?: Mood;
  readonly gaze?: Gaze;
  readonly open?: number;
  readonly tail?: number;
  /** A cloth tied around his sore jaw. */
  readonly bandage?: boolean;
  readonly spikes?: boolean;
  readonly seed?: number;
};

/** Gigo from the side, facing right. About 680 px long and 230 px tall at s = 1. */
export const GigoSide: React.FC<GigoSideProps> = ({
  f,
  mood = "happy",
  gaze,
  open = 0,
  tail = 0,
  bandage = false,
  spikes = true,
  seed = 7,
  ...card
}) => {
  const breath = wave(f, 72, seed);
  const tipY = -46 - tail - 6 * noise(f * 1.5, seed);
  const tailPts = sampleQuad({ x: -92, y: -84 }, { x: -226, y: -20 }, { x: -338, y: tipY }, 14);
  const g = gaze ?? saccade(f, seed);
  const leg = (lx: number, fill: string, k: number) => (
    <g key={lx}>
      <path d={`M ${lx - 30} -72 Q ${lx - 34} -20 ${lx - 22} 0 L ${lx + 34} 0 Q ${lx + 36} -14 ${lx + 20} -16 Q ${lx + 30} -40 ${lx + 30} -72 Z`} fill={fill} stroke={LINE} strokeWidth={3.5} strokeLinejoin="round" />
      {[6, 18, 30].map((q) => (
        <path key={q} d={`M ${lx + q - 5} 1 l 6 -11 l 6 11 Z`} fill={TOOTH} stroke={LINE} strokeWidth={1.8} opacity={k} />
      ))}
    </g>
  );
  const teeth = (x0: number, x1: number, n: number, y0: number, y1: number, dir: number) =>
    Array.from({ length: n }, (_, i) => {
      const u = (i + 0.5) / n;
      const tx = x0 + (x1 - x0) * u;
      const ty = y0 + (y1 - y0) * u;
      return <path key={i} d={`M ${tx - 7} ${ty} l 7 ${dir * 17} l 7 ${-dir * 17} Z`} fill={TOOTH} stroke="#8b8f6f" strokeWidth={1.8} strokeLinejoin="round" />;
    });
  return (
    <Card w={720} h={260} foot={380} {...card}>
      <Layer z={-14}>
        {leg(-54, SKIN_DARK, 0.7)}
        {leg(110, SKIN_DARK, 0.7)}
      </Layer>
      <Layer>
        {spikes
          ? Array.from({ length: 13 }, (_, i) => {
              const t = 0.13 + i * 0.062;
              const a = gigoBack(t, tail);
              const b = gigoBack(t + 0.045, tail);
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const h = 25 - Math.max(0, i - 6) * 2;
              const nx = (b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y);
              const ny = -(b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y);
              return (
                <path key={i} d={`M ${a.x + 2} ${a.y + 8} L ${mx - nx * h} ${my - ny * h * 1.0} L ${b.x - 2} ${b.y + 8} Z`} fill={SPIKE} stroke="#a56a1c" strokeWidth={2.5} strokeLinejoin="round" />
              );
            })
          : null}
        <path d={tapered(tailPts, (t) => 92 * (1 - t) ** 0.9 + 8)} fill={SKIN} stroke={LINE} strokeWidth={3.5} strokeLinejoin="round" />
        <path
          d={`M -136 -86 C -126 -140 -40 ${-152 - breath * 2} 40 ${-152 - breath * 2} C 100 -152 140 -160 150 -130 C 158 -84 130 -40 70 -36 L -70 -36 C -120 -36 -140 -58 -136 -86 Z`}
          fill={SKIN}
          stroke={LINE}
          strokeWidth={3.5}
        />
        <path d="M -118 -58 C -96 -38 -80 -38 -66 -38 L 70 -38 C 112 -42 138 -66 146 -98 C 110 -76 60 -66 0 -66 C -50 -66 -90 -64 -118 -58 Z" fill={BELLY} />
        {[-70, -36, 0, 36, 72].map((q) => (
          <path key={q} d={`M ${q} -62 q 4 12 0 22`} stroke="#d5c37a" strokeWidth={3} fill="none" strokeLinecap="round" />
        ))}
        {[
          [-70, -108, 13],
          [-20, -124, 11],
          [34, -112, 14],
          [82, -126, 10],
          [-110, -84, 9],
        ].map(([q, r, k]) => (
          <ellipse key={q} cx={q} cy={r} rx={k} ry={k * 0.72} fill={SKIN_DARK} opacity={0.65} />
        ))}
      </Layer>
      <Layer z={6}>
        <g transform={`rotate(${20 * open} 150 -96)`}>
          {teeth(196, 318, 6, -84, -86, -1)}
          <path d="M 128 -112 C 130 -66 160 -58 210 -60 L 312 -66 Q 336 -72 330 -88 L 200 -82 Q 160 -86 150 -112 Z" fill={BELLY} stroke={LINE} strokeWidth={3.5} strokeLinejoin="round" />
        </g>
      </Layer>
      <Layer z={14}>
        {leg(-98, SKIN, 1)}
        {leg(74, SKIN, 1)}
      </Layer>
      <Layer z={22}>
        <g transform={`rotate(${-16 * open + 1.5 * noise(f, seed + 1)} 140 -110)`}>
          {teeth(192, 326, 6, -88, -90, 1)}
          <path
            d="M 116 -124 C 112 -160 122 -196 154 -198 C 184 -200 190 -168 210 -154 C 246 -140 280 -146 306 -142 C 338 -140 346 -112 336 -94 C 330 -84 300 -88 270 -87 L 200 -86 C 160 -82 122 -90 116 -124 Z"
            fill={SKIN}
            stroke={LINE}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
          <path d="M 296 -143 Q 300 -160 318 -156 Q 334 -150 330 -136" fill={SKIN} stroke={LINE} strokeWidth={3.5} />
          <ellipse cx={316} cy={-142} rx={6} ry={5} fill="#35613a" />
          <ellipse cx={196} cy={-112} rx={16} ry={10} fill="#f7a58b" opacity={0.85} />
          <Eye cx={156} cy={-172} r={23} side={1} f={f} mood={mood} gaze={g} seed={seed} lid={SKIN_DARK} line={LINE} />
          {bandage ? (
            <g>
              <path d="M 232 -154 C 226 -110 226 -80 236 -52 L 262 -52 C 254 -80 254 -114 262 -150 Z" fill="#fff" stroke="#8a97a5" strokeWidth={3} strokeLinejoin="round" />
              <path d="M 246 -150 C 226 -190 206 -184 214 -168 C 220 -156 236 -152 246 -150 C 262 -188 286 -184 280 -168 C 274 -154 258 -150 246 -150 Z" fill="#fff" stroke="#8a97a5" strokeWidth={3} strokeLinejoin="round" />
              {[-130, -104, -78].map((q) => (
                <circle key={q} cx={244} cy={q} r={5} fill="#ff8fa3" />
              ))}
            </g>
          ) : null}
        </g>
      </Layer>
    </Card>
  );
};
