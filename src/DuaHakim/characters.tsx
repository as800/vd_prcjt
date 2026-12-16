import React from "react";
import { useCurrentFrame } from "remotion";
import { Cut, Lift, blob, leafPath, mix, smooth, type Pt } from "./paper";

/* ================================================================ people */

export type Palette = {
  readonly robe: string;
  readonly cloak: string;
  readonly sash: string;
  readonly skin: string;
  readonly beard: string;
  readonly head: string;
  readonly head2: string;
};

export const HAMID: Palette = {
  robe: "#8d6b3e",
  cloak: "#5a3d22",
  sash: "#d1a24f",
  skin: "#c58b5c",
  beard: "#bdb3a4",
  head: "#eee3c8",
  head2: "#c9b993",
};

export const YUSUF: Palette = {
  robe: "#5d87a8",
  cloak: "#3b5873",
  sash: "#c95f3b",
  skin: "#b67a4e",
  beard: "#2d221b",
  head: "#efe0c0",
  head2: "#b8473a",
};

export const GUARD: Palette = {
  robe: "#8e3b31",
  cloak: "#5e2620",
  sash: "#d9a441",
  skin: "#b98153",
  beard: "#3a2a20",
  head: "#e2d2ad",
  head2: "#c9a45a",
};

export const SCRIBE: Palette = {
  robe: "#3f7a6e",
  cloak: "#2a544c",
  sash: "#e0b65a",
  skin: "#c28a5d",
  beard: "#4a372a",
  head: "#f0e6cf",
  head2: "#a8c3b9",
};

/** The prophets are never shown with a face: a deep silhouette edged with light. */
export const SILHOUETTE = "#2b2442";

export type PersonProps = {
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
  /** Faces left when true. */
  readonly flip?: boolean;
  readonly pal: Palette;
  readonly headwear?: "turban" | "keffiyeh" | "helmet" | "cap";
  readonly beard?: "full" | "short" | "none";
  /** 0..1 mouth opening (lip sync). */
  readonly mouth?: number;
  readonly mood?: "neutral" | "sad" | "happy" | "worried" | "bitter";
  /** Degrees forward from hanging down. */
  readonly armFront?: number;
  readonly armBack?: number;
  /** Head tilt in degrees; positive looks down. */
  readonly nod?: number;
  /** Whole-body lean in degrees; positive leans forward. */
  readonly lean?: number;
  /** 0 standing .. 1 seated on a chair. */
  readonly sit?: number;
  /** 0 standing .. 1 kneeling. */
  readonly kneel?: number;
  /** Walk cycle phase (in steps); undefined when standing still. */
  readonly walk?: number;
  readonly staff?: "crook" | "spear";
  /** Something held in the front hand. */
  readonly holding?: "leaf" | "grapes" | "scroll" | "pail" | "can" | "pen";
  readonly silhouette?: boolean;
  /** Glow behind a silhouette, 0..1. */
  readonly glow?: number;
  readonly seed?: number;
};

type P9 = readonly Pt[];

// Robe outline, clockwise from the back shoulder, in three poses with the
// same number of points so any mix of them is a valid shape.
const ROBE_STAND: P9 = [
  [-36, -226],
  [-45, -140],
  [-55, -60],
  [-61, -6],
  [63, -6],
  [53, -60],
  [43, -140],
  [38, -226],
  [0, -238],
];
const ROBE_SIT: P9 = [
  [-36, -191],
  [-45, -112],
  [-48, -72],
  [36, -6],
  [94, -6],
  [90, -84],
  [36, -102],
  [38, -191],
  [0, -203],
];
const ROBE_KNEEL: P9 = [
  [-36, -146],
  [-46, -76],
  [-58, -38],
  [-66, -6],
  [76, -6],
  [76, -36],
  [44, -78],
  [38, -146],
  [0, -158],
];

const blend = (a: P9, b: P9, c: P9, sit: number, kneel: number): Pt[] =>
  a.map((p, i) => {
    const s: Pt = [mix(p[0], b[i][0], sit), mix(p[1], b[i][1], sit)];
    return [mix(s[0], c[i][0], kneel), mix(s[1], c[i][1], kneel)];
  });

const SLEEVE = smooth(
  [
    [-11, -2],
    [-15, 40],
    [-17, 88],
    [0, 96],
    [16, 90],
    [15, 40],
    [12, -2],
  ],
  true,
);

const rot = (p: Pt, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  return [
    p[0] * Math.cos(a) - p[1] * Math.sin(a),
    p[0] * Math.sin(a) + p[1] * Math.cos(a),
  ];
};

const Held: React.FC<{
  readonly what: PersonProps["holding"];
  readonly dark: boolean;
}> = ({ what, dark }) => {
  if (what === "leaf") {
    return (
      <g transform="rotate(-60)">
        <Cut d={leafPath(46, 16)} fill={dark ? SILHOUETTE : "#7a8c3a"} />
        <path d="M 0 0 L 0 -40" stroke="#4f5c22" strokeWidth={2} />
        <path d="M -8 -22 L 7 -30 L 1 -34 Z" fill="#c9b27a" opacity={0.8} />
      </g>
    );
  }
  if (what === "grapes") {
    return <Grapes x={0} y={6} s={0.9} />;
  }
  if (what === "scroll") {
    return (
      <g transform="rotate(-10)">
        <rect x={-6} y={-10} width={56} height={40} rx={4} fill="#f1e4c2" />
        <rect x={-10} y={-14} width={10} height={48} rx={5} fill="#c8a873" />
        <path
          d="M 8 0 L 40 0 M 8 9 L 36 9 M 8 18 L 42 18"
          stroke="#6b5136"
          strokeWidth={2}
        />
      </g>
    );
  }
  if (what === "pen") {
    // A reed pen (qalam), held between the fingers, nib down.
    return (
      <g transform="rotate(-35)">
        <path
          d="M -2 14 L 4 -46"
          stroke={dark ? SILHOUETTE : "#a8834f"}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <path
          d="M -4 12 L 0 24 L 2 13 Z"
          fill={dark ? SILHOUETTE : "#2a1d14"}
        />
      </g>
    );
  }
  if (what === "pail") {
    return (
      <g>
        <path d="M -16 6 L -12 44 L 16 44 L 20 6 Z" fill="#9aa3a8" />
        <ellipse cx={2} cy={8} rx={18} ry={6} fill="#f4f1ea" />
        <path
          d="M -16 6 Q 2 -18 20 6"
          fill="none"
          stroke="#5d6468"
          strokeWidth={3}
        />
      </g>
    );
  }
  if (what === "can") {
    return (
      <g>
        <path d="M -18 4 L -16 40 L 18 40 L 20 4 Z" fill="#8b9a6a" />
        <path d="M 18 14 L 52 -6 L 56 0 L 20 24 Z" fill="#6d7b50" />
        <path
          d="M -18 4 Q 0 -16 20 4"
          fill="none"
          stroke="#4d5838"
          strokeWidth={4}
        />
      </g>
    );
  }
  return null;
};

export const Person: React.FC<PersonProps> = ({
  x,
  y,
  scale = 1,
  flip = false,
  pal,
  headwear = "turban",
  beard = "full",
  mouth = 0,
  mood = "neutral",
  armFront = 6,
  armBack = -4,
  nod = 0,
  lean = 0,
  sit = 0,
  kneel = 0,
  walk,
  staff,
  holding,
  silhouette = false,
  glow = 0,
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const dark = silhouette;
  const c = (col: string) => (dark ? SILHOUETTE : col);

  // Walking: feet swap, body bobs, arms swing.
  const ph = walk === undefined ? 0 : walk * Math.PI;
  const walking = walk !== undefined;
  const stride = walking ? Math.sin(ph) : 0;
  const bob = walking ? -Math.abs(Math.cos(ph)) * 5 : 0;
  const breathe = Math.sin(frame / 22 + seed) * 1.2;

  const robe = blend(ROBE_STAND, ROBE_SIT, ROBE_KNEEL, sit, kneel);
  const dy = mix(mix(0, 35, sit), 80, kneel); // how far the upper body drops
  const cloak = robe.map(([px, py], i) =>
    i === 7 || i === 8
      ? ([px - 6, py + 2] as Pt)
      : ([px * 1.1 - 10, py - (i === 3 || i === 4 ? 8 : 0)] as Pt),
  );

  const footY = (k: number) =>
    walking ? -Math.max(0, Math.sin(ph + k * Math.PI)) * 7 : 0;
  const feet: Pt[] = [
    [mix(mix(-16, 64, sit), -60, kneel) - stride * 16, -5 + footY(0)],
    [mix(mix(18, 92, sit), -52, kneel) + stride * 16, -5 + footY(1)],
  ];

  const swing = walking ? Math.sin(ph) * 14 : 0;
  const aF = armFront + swing;
  const aB = armBack - swing;
  const shoulderF: Pt = [12, -214 + dy];
  const shoulderB: Pt = [-8, -216 + dy];
  const handF = rot([0, 104], -aF);

  // Blink for 3 frames every few seconds.
  const blink = (frame + seed * 37) % 110 < 3;
  const brow =
    mood === "sad" || mood === "worried" || mood === "bitter"
      ? "M 13 -279 L 29 -285"
      : mood === "happy"
        ? "M 13 -284 Q 21 -289 29 -285"
        : "M 13 -282 L 29 -283";
  const mouthCurve =
    mood === "happy"
      ? "M 20 -249 Q 28 -243 35 -250"
      : mood === "sad" || mood === "worried"
        ? "M 21 -246 Q 28 -251 35 -246"
        : mood === "bitter"
          ? "M 21 -247 Q 28 -246 35 -250"
          : "M 21 -248 L 34 -248";

  const head = (
    <g
      transform={`translate(2 ${-236 + dy}) rotate(${nod}) translate(-2 ${236})`}
    >
      {/* Back of headwear (behind the head) */}
      {headwear === "keffiyeh" ? (
        <Cut
          d="M 36 -284 C 40 -326 -32 -330 -32 -284 L -46 -224 L -6 -230 L 0 -262 Z"
          fill={c(pal.head)}
        />
      ) : null}
      {headwear === "turban" ? (
        <Cut
          d="M -18 -280 C -34 -266 -40 -246 -34 -228 L -22 -232 C -24 -248 -18 -262 -8 -274 Z"
          fill={c(pal.head2)}
        />
      ) : null}
      <Cut
        d={blob(8, -267, 29, 30, seed + 3, 0.04, 10)}
        fill={c(pal.skin)}
        edge={!dark}
      />
      {/* Nose */}
      <path d="M 33 -272 Q 44 -262 34 -255 Z" fill={c(pal.skin)} />
      {!dark ? (
        <ellipse cx={-1} cy={-265} rx={6} ry={9} fill="rgba(0,0,0,0.12)" />
      ) : null}
      {/* Beard */}
      {beard === "none" ? null : (
        <Cut
          d={
            beard === "full"
              ? "M -6 -266 C -4 -236 8 -222 22 -220 C 36 -222 42 -236 40 -252 L 31 -256 C 24 -250 14 -252 6 -260 Z"
              : "M -4 -264 C -2 -244 10 -234 22 -233 C 34 -234 39 -242 39 -252 L 31 -256 C 24 -251 14 -252 6 -260 Z"
          }
          fill={c(pal.beard)}
          edge={!dark}
        />
      )}
      {!dark ? (
        <>
          {/* Face */}
          {blink ? (
            <path
              d="M 18 -272 L 26 -272"
              stroke="#2a1a10"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          ) : (
            <ellipse cx={22} cy={-272} rx={3.8} ry={4.6} fill="#2a1a10" />
          )}
          <path
            d={brow}
            stroke={pal.beard === "#bdb3a4" ? "#8f8678" : "#2a1a10"}
            strokeWidth={3.2}
            fill="none"
            strokeLinecap="round"
          />
          {beard === "none" ? null : (
            <path
              d="M 18 -256 Q 28 -260 38 -254 L 36 -251 Q 28 -254 20 -252 Z"
              fill={pal.beard}
            />
          )}
          {mouth > 0.05 ? (
            <ellipse
              cx={28}
              cy={-247}
              rx={5.5}
              ry={1.5 + mouth * 5.5}
              fill="#5a2a1c"
            />
          ) : (
            <path
              d={mouthCurve}
              stroke="#5a2a1c"
              strokeWidth={2.6}
              fill="none"
              strokeLinecap="round"
            />
          )}
          {mood === "happy" ? (
            <ellipse
              cx={30}
              cy={-262}
              rx={6}
              ry={3.5}
              fill="#e07a5f"
              opacity={0.35}
            />
          ) : null}
        </>
      ) : null}
      {/* Front of headwear */}
      {headwear === "turban" ? (
        <>
          <Cut
            d="M -24 -282 C -26 -322 44 -326 42 -282 C 26 -290 -6 -290 -24 -282 Z"
            fill={c(pal.head)}
          />
          {!dark ? (
            <path
              d="M -20 -296 Q 10 -310 40 -292 M -16 -306 Q 12 -318 34 -304"
              stroke={pal.head2}
              strokeWidth={3}
              fill="none"
            />
          ) : null}
        </>
      ) : null}
      {headwear === "keffiyeh" ? (
        <>
          <Cut
            d="M 38 -282 C 40 -318 -24 -322 -26 -284 C -6 -292 20 -292 38 -282 Z"
            fill={c(pal.head)}
          />
          {!dark ? (
            <path
              d="M -16 -300 L 30 -298 M -20 -290 L 34 -288"
              stroke={pal.head2}
              strokeWidth={2}
              strokeDasharray="5 5"
            />
          ) : null}
          <path
            d="M -26 -289 Q 6 -298 40 -287"
            stroke={dark ? SILHOUETTE : "#2a221d"}
            strokeWidth={7}
            fill="none"
            strokeLinecap="round"
          />
        </>
      ) : null}
      {headwear === "cap" ? (
        <Cut
          d="M -22 -282 C -22 -314 38 -316 38 -282 C 20 -288 -4 -288 -22 -282 Z"
          fill={c(pal.head)}
        />
      ) : null}
      {headwear === "helmet" ? (
        <>
          <Cut
            d="M -24 -280 C -26 -320 42 -324 42 -280 Z"
            fill={c("#b9a06a")}
          />
          <path
            d="M 8 -322 L 8 -336"
            stroke={c("#8e3b31")}
            strokeWidth={8}
            strokeLinecap="round"
          />
        </>
      ) : null}
    </g>
  );

  const staffEl =
    staff && !dark ? (
      <g>
        <path
          d={`M ${shoulderF[0] + handF[0]} ${shoulderF[1] + handF[1] - 150} L ${shoulderF[0] + handF[0]} ${-2}`}
          stroke={staff === "spear" ? "#6b4a2e" : "#7a5531"}
          strokeWidth={8}
          strokeLinecap="round"
        />
        {staff === "crook" ? (
          <path
            d={`M ${shoulderF[0] + handF[0]} ${shoulderF[1] + handF[1] - 148} q 0 -34 24 -34 q 22 0 20 24`}
            stroke="#7a5531"
            strokeWidth={8}
            fill="none"
            strokeLinecap="round"
          />
        ) : (
          <path
            d={`M ${shoulderF[0] + handF[0] - 10} ${shoulderF[1] + handF[1] - 150} l 10 -34 l 10 34 Z`}
            fill="#c9ccd0"
          />
        )}
      </g>
    ) : null;

  const body = (
    <g transform={`translate(0 ${bob}) rotate(${lean} 0 0)`}>
      {/* Back arm */}
      <g
        transform={`translate(${shoulderB[0]} ${shoulderB[1]}) rotate(${-aB})`}
      >
        <Cut d={SLEEVE} fill={c(pal.cloak)} edge={!dark} />
        <circle cx={0} cy={102} r={11} fill={c(pal.skin)} />
      </g>
      {/* Cloak, robe, sash */}
      <Cut d={smooth(cloak, true)} fill={c(pal.cloak)} edge={!dark} />
      <g transform={`translate(0 ${breathe * 0.5})`}>
        <Cut
          d={smooth(robe, true)}
          fill={c(pal.robe)}
          shade={!dark}
          edge={!dark}
        />
      </g>
      {!dark ? (
        <path
          d={`M ${robe[1][0] + 2} ${robe[1][1] + 4} Q 0 ${robe[1][1] + 12} ${robe[6][0] - 2} ${robe[6][1] + 4}`}
          stroke={pal.sash}
          strokeWidth={13}
          fill="none"
        />
      ) : null}
      {feet.map(([fx, fy], i) => (
        <ellipse
          key={i}
          cx={fx + 6}
          cy={fy}
          rx={17}
          ry={7}
          fill={c(i ? "#3b2a1c" : "#4a3524")}
        />
      ))}
      {head}
      {staff === "crook" ? null : staffEl}
      {/* Front arm, with whatever it holds */}
      <g
        transform={`translate(${shoulderF[0]} ${shoulderF[1]}) rotate(${-aF})`}
      >
        <Cut d={SLEEVE} fill={c(pal.robe)} shade={!dark} edge={!dark} />
        <g transform={`translate(0 104) rotate(${aF})`}>
          {holding ? <Held what={holding} dark={dark} /> : null}
        </g>
        <circle cx={0} cy={102} r={11.5} fill={c(pal.skin)} />
      </g>
      {staff === "crook" ? staffEl : null}
    </g>
  );

  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
    >
      {silhouette && glow > 0 ? (
        <ellipse
          cx={0}
          cy={-180 + dy}
          rx={150}
          ry={190}
          fill="url(#glow)"
          opacity={glow}
        />
      ) : null}
      <g filter={silhouette ? "url(#rim)" : "url(#lift2)"}>{body}</g>
    </g>
  );
};

/* ================================================================ goats */

export type GoatProps = {
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly flip?: boolean;
  readonly color?: string;
  readonly patch?: string;
  /** Walk phase in steps; undefined when standing. */
  readonly walk?: number;
  /** 0..1, head lowered to the grass. */
  readonly graze?: number;
  readonly kid?: boolean;
  readonly seed?: number;
};

const LEG = "M -5 0 L -6 46 L 6 46 L 5 0 Z";

export const Goat: React.FC<GoatProps> = ({
  x,
  y,
  s = 1,
  flip = false,
  color = "#f1e8d4",
  patch,
  walk,
  graze = 0,
  kid = false,
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const ph = walk === undefined ? 0 : walk * Math.PI;
  const swingA = walk === undefined ? 0 : Math.sin(ph) * 22;
  const bob = walk === undefined ? 0 : -Math.abs(Math.cos(ph)) * 3;
  const chew = graze > 0.5 ? Math.sin(frame / 3 + seed) * 4 : 0;
  const idle = Math.sin(frame / 40 + seed * 2) * 4;
  const headRot = mix(-8 + idle, 62 + chew, graze);
  const tail = Math.sin(frame / 5 + seed) * 12;
  const dark = "#3a2a22";
  const legShade = "#d9ceb6";
  const legs = (front: boolean) =>
    (front
      ? [
          [-34, 1],
          [38, -1],
        ]
      : [
          [-24, -1],
          [48, 1],
        ]
    ).map(([lx, dir], i) => (
      <g
        key={i}
        transform={`translate(${lx} -48) rotate(${swingA * dir * (front ? 1 : -1)})`}
      >
        <path d={LEG} fill={front ? color : legShade} />
        <rect x={-6} y={40} width={12} height={8} rx={2} fill={dark} />
      </g>
    ));
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <Lift level={1}>
        {legs(false)}
        <g transform={`translate(0 ${bob})`}>
          <g transform={`translate(-60 -84) rotate(${-30 + tail})`}>
            <path d="M 0 0 L -6 -24 L 8 -4 Z" fill={patch ?? color} />
          </g>
          <path d={blob(0, -72, 64, 31, seed + 11, 0.06, 10)} fill={color} />
          {patch ? (
            <path d={blob(-18, -80, 28, 18, seed + 4, 0.2, 7)} fill={patch} />
          ) : null}
          <path
            d={blob(0, -72, 64, 31, seed + 11, 0.06, 10)}
            fill="url(#shadeV)"
          />
          {/* Neck and head, pivoting at the shoulder */}
          <g transform={`translate(42 -86) rotate(${headRot})`}>
            <path d="M -14 10 L 4 -26 L 24 -20 L 14 16 Z" fill={color} />
            <g transform="translate(18 -30) rotate(18)">
              <path d={blob(10, 0, 26, 15, seed + 7, 0.05, 8)} fill={color} />
              <ellipse
                cx={33}
                cy={3}
                rx={7}
                ry={6}
                fill={patch ? "#d9b9a0" : "#e8cdb8"}
              />
              <circle cx={10} cy={-5} r={3.2} fill="#2a1a10" />
              {kid ? null : (
                <path
                  d="M 0 -12 C -6 -34 -24 -36 -30 -22 C -22 -30 -10 -26 -6 -10 Z"
                  fill="#b9a68a"
                />
              )}
              <path
                d="M -2 -6 C -18 -2 -26 12 -22 22 C -14 14 -6 6 2 2 Z"
                fill={patch ?? "#e3d7bf"}
              />
              {kid ? null : (
                <path d="M 24 12 L 22 30 L 30 14 Z" fill="#d6cab0" />
              )}
            </g>
          </g>
        </g>
        {legs(true)}
      </Lift>
    </g>
  );
};

export const GOAT_COLORS: readonly (readonly [string, string | undefined])[] = [
  ["#f1e8d4", undefined],
  ["#8e5f3d", "#f1e8d4"],
  ["#f1e8d4", "#4a3c36"],
  ["#4a3c36", undefined],
  ["#c69a6a", "#f1e8d4"],
  ["#f1e8d4", "#a06c45"],
];

/* ================================================================ fruit */

export const Grapes: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly s?: number;
  readonly color?: string;
}> = ({ x, y, s = 1, color = "#6a3a78" }) => {
  const rows = [4, 3, 3, 2, 1];
  const berries: Pt[] = [];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i++) {
      berries.push([(i - (n - 1) / 2) * 11, r * 10]);
    }
  });
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 0 -10 L 0 2" stroke="#5b6b2a" strokeWidth={3} />
      {berries.map(([bx, by], i) => (
        <g key={i}>
          <circle cx={bx} cy={by + 6} r={6.5} fill={color} />
          <circle cx={bx - 2} cy={by + 4} r={2} fill="#ffffff" opacity={0.35} />
        </g>
      ))}
    </g>
  );
};
