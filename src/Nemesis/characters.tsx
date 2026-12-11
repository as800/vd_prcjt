import React from "react";
import { Felt, ellipse, star, useWobble } from "./felt";

/* All characters are drawn in a local coordinate system with the origin at
   the bottom centre (their feet). Place them with <g transform="translate() scale()">. */

const SKIN = "#e0a872";
const SKIN_DARK = "#c98a5a";

export const Ajax: React.FC<{
  readonly pose?: "proud" | "raise" | "fall";
  readonly mouth?: "smirk" | "shout" | "scared";
}> = ({ pose = "proud", mouth = "smirk" }) => {
  const raise = pose === "raise";
  const fall = pose === "fall";
  return (
    <g>
      {/* Spear */}
      {!fall ? (
        <g>
          <Felt
            d="M 128 -560 L 140 -560 L 140 10 L 128 10 Z"
            fill="#7a4a24"
            stitch={false}
            seed={11}
          />
          <Felt
            d="M 134 -640 L 156 -560 L 112 -560 Z"
            fill="#c9ccd3"
            seed={12}
            inset={0.7}
          />
        </g>
      ) : null}
      {/* Legs */}
      <Felt
        d="M -52 -160 h 36 v 150 h -36 Z"
        fill={SKIN}
        stitch={false}
        seed={1}
      />
      <Felt
        d="M 16 -160 h 36 v 150 h -36 Z"
        fill={SKIN}
        stitch={false}
        seed={2}
      />
      <Felt
        d="M -60 -22 h 50 v 24 h -50 Z"
        fill="#6b3b1f"
        stitch={false}
        seed={3}
      />
      <Felt
        d="M 10 -22 h 50 v 24 h -50 Z"
        fill="#6b3b1f"
        stitch={false}
        seed={4}
      />
      {/* Tunic */}
      <Felt
        d="M -88 -340 L 88 -340 L 112 -140 L -112 -140 Z"
        fill="#b8322a"
        seed={5}
      />
      {/* Bronze breastplate */}
      <Felt
        d="M -78 -340 L 78 -340 L 72 -225 Q 0 -200 -72 -225 Z"
        fill="#d6a23e"
        seed={6}
        inset={0.85}
      />
      <Felt
        d="M -100 -210 h 200 v 26 h -200 Z"
        fill="#5a3418"
        stitch={false}
        seed={7}
      />
      {/* Arms */}
      {raise ? (
        <Felt
          d="M 70 -335 L 105 -350 L 175 -520 L 140 -535 Z"
          fill={SKIN}
          stitch={false}
          seed={8}
        />
      ) : fall ? (
        <Felt
          d="M 70 -335 L 100 -350 L 200 -420 L 185 -450 Z"
          fill={SKIN}
          stitch={false}
          seed={8}
        />
      ) : (
        <Felt
          d="M 75 -335 L 105 -340 L 140 -230 L 110 -220 Z"
          fill={SKIN}
          stitch={false}
          seed={8}
        />
      )}
      {raise ? (
        <Felt
          d={ellipse(160, -545, 30, 30)}
          fill={SKIN_DARK}
          stitch={false}
          seed={9}
        />
      ) : null}
      {fall ? (
        <Felt
          d="M -70 -335 L -100 -350 L -200 -420 L -185 -450 Z"
          fill={SKIN}
          stitch={false}
          seed={10}
        />
      ) : (
        <Felt
          d="M -75 -335 L -105 -340 L -140 -230 L -110 -220 Z"
          fill={SKIN}
          stitch={false}
          seed={10}
        />
      )}
      {/* Round shield */}
      {!fall ? (
        <g>
          <Felt d={ellipse(-150, -250, 95, 95)} fill="#2f5d8a" seed={13} />
          <Felt
            d={star(-150, -250, 45)}
            fill="#e8c35a"
            stitch={false}
            seed={14}
          />
        </g>
      ) : null}
      {/* Head */}
      <Felt
        d="M -22 -370 h 44 v 40 h -44 Z"
        fill={SKIN}
        stitch={false}
        seed={15}
      />
      <Felt d={ellipse(0, -425, 62, 66)} fill={SKIN} stitch={false} seed={16} />
      {/* Face */}
      <path
        d="M -38 -445 L -12 -438"
        stroke="#3a2210"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <path
        d="M 38 -445 L 12 -438"
        stroke="#3a2210"
        strokeWidth={7}
        strokeLinecap="round"
      />
      <ellipse
        cx={-24}
        cy={-425}
        rx={7}
        ry={mouth === "scared" ? 11 : 8}
        fill="#2a1a10"
      />
      <ellipse
        cx={24}
        cy={-425}
        rx={7}
        ry={mouth === "scared" ? 11 : 8}
        fill="#2a1a10"
      />
      {mouth === "smirk" ? (
        <path
          d="M -20 -390 Q 5 -378 26 -398"
          stroke="#7a2a1a"
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
        />
      ) : mouth === "shout" ? (
        <ellipse cx={2} cy={-388} rx={18} ry={13} fill="#6a1f16" />
      ) : (
        <ellipse cx={2} cy={-386} rx={10} ry={15} fill="#6a1f16" />
      )}
      {/* Bronze helmet with red crest */}
      <Felt
        d="M -72 -440 C -72 -520 72 -520 72 -440 L 72 -405 L 50 -405 L 50 -450 L -50 -450 L -50 -405 L -72 -405 Z"
        fill="#c58b2b"
        seed={17}
        inset={0.88}
      />
      <Felt
        d="M -95 -470 Q -10 -600 110 -455 L 88 -440 Q -5 -545 -72 -458 Z"
        fill="#d8392b"
        seed={18}
        inset={0.8}
      />
    </g>
  );
};

export const Nemesis: React.FC<{
  readonly tilt?: number;
  readonly glow?: number;
}> = ({ tilt = 0, glow = 0 }) => {
  const swing = useWobble(41, 1.5);
  return (
    <g>
      {/* Halo */}
      <circle
        cx={0}
        cy={-440}
        r={150}
        fill="#f5d66b"
        opacity={0.18 + glow * 0.4}
      />
      {/* Wings */}
      <Felt
        d="M -40 -400 C -230 -600 -380 -380 -330 -170 C -250 -240 -170 -250 -50 -290 Z"
        fill="#ece6f7"
        seed={21}
        inset={0.85}
      />
      <Felt
        d="M 40 -400 C 230 -600 380 -380 330 -170 C 250 -240 170 -250 50 -290 Z"
        fill="#ece6f7"
        seed={22}
        inset={0.85}
      />
      <Felt
        d="M -60 -380 C -190 -470 -270 -360 -260 -250 C -200 -290 -140 -300 -60 -320 Z"
        fill="#c9bfe3"
        stitch={false}
        seed={23}
      />
      <Felt
        d="M 60 -380 C 190 -470 270 -360 260 -250 C 200 -290 140 -300 60 -320 Z"
        fill="#c9bfe3"
        stitch={false}
        seed={24}
      />
      {/* Robe */}
      <Felt
        d="M -62 -380 L 62 -380 L 150 0 L -150 0 Z"
        fill="#2c3d7c"
        seed={25}
      />
      <Felt
        d="M -8 -380 L 8 -380 L 30 0 L -30 0 Z"
        fill="#4a5fa8"
        stitch={false}
        seed={26}
      />
      <Felt
        d="M -75 -270 h 150 v 28 h -150 Z"
        fill="#e2b33e"
        stitch={false}
        seed={27}
      />
      {/* Arms */}
      <Felt
        d="M 55 -370 L 85 -375 L 190 -300 L 172 -278 Z"
        fill={SKIN_DARK}
        stitch={false}
        seed={28}
      />
      <Felt
        d="M -55 -370 L -85 -375 L -150 -250 L -125 -240 Z"
        fill={SKIN_DARK}
        stitch={false}
        seed={29}
      />
      {/* Sword in left hand */}
      <Felt
        d="M -150 -250 L -132 -244 L -175 -60 L -192 -66 Z"
        fill="#cfd4dc"
        seed={30}
        inset={0.7}
      />
      <Felt
        d="M -165 -262 L -115 -246 L -120 -232 L -170 -248 Z"
        fill="#e2b33e"
        stitch={false}
        seed={31}
      />
      {/* Scales in right hand: beam pivots around the hand */}
      <g transform={`translate(185, -300) rotate(${tilt + swing})`}>
        <rect x={-130} y={-6} width={260} height={12} rx={6} fill="#e2b33e" />
        <circle cx={0} cy={0} r={14} fill="#c99626" />
        <g transform={`translate(-125, 0) rotate(${-(tilt + swing)})`}>
          <line
            x1={0}
            y1={0}
            x2={-40}
            y2={110}
            stroke="#e2b33e"
            strokeWidth={4}
          />
          <line
            x1={0}
            y1={0}
            x2={40}
            y2={110}
            stroke="#e2b33e"
            strokeWidth={4}
          />
          <Felt
            d="M -55 110 Q 0 160 55 110 Z"
            fill="#e2b33e"
            seed={32}
            inset={0.8}
          />
        </g>
        <g transform={`translate(125, 0) rotate(${-(tilt + swing)})`}>
          <line
            x1={0}
            y1={0}
            x2={-40}
            y2={110}
            stroke="#e2b33e"
            strokeWidth={4}
          />
          <line
            x1={0}
            y1={0}
            x2={40}
            y2={110}
            stroke="#e2b33e"
            strokeWidth={4}
          />
          <Felt
            d="M -55 110 Q 0 160 55 110 Z"
            fill="#e2b33e"
            seed={33}
            inset={0.8}
          />
        </g>
      </g>
      {/* Head and hair */}
      <Felt
        d="M -75 -470 C -90 -560 90 -560 75 -470 L 85 -330 L -85 -330 Z"
        fill="#3b2450"
        stitch={false}
        seed={34}
      />
      <Felt
        d="M -18 -400 h 36 v 30 h -36 Z"
        fill={SKIN_DARK}
        stitch={false}
        seed={35}
      />
      <Felt
        d={ellipse(0, -450, 55, 60)}
        fill={SKIN_DARK}
        stitch={false}
        seed={36}
      />
      <Felt
        d="M -58 -470 C -50 -530 50 -530 58 -470 C 30 -495 -30 -495 -58 -470 Z"
        fill="#3b2450"
        stitch={false}
        seed={37}
      />
      <Felt
        d="M -40 -505 L -20 -540 L 0 -510 L 20 -540 L 40 -505 Z"
        fill="#e2b33e"
        stitch={false}
        seed={38}
      />
      {/* Calm closed eyes and mouth */}
      <path
        d="M -32 -450 Q -20 -440 -8 -450"
        stroke="#2a1530"
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M 8 -450 Q 20 -440 32 -450"
        stroke="#2a1530"
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M -12 -420 L 12 -420"
        stroke="#7a2a3a"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>
  );
};

export const Ship: React.FC<{
  readonly seed?: number;
  readonly broken?: boolean;
}> = ({ seed = 50, broken = false }) => (
  <g>
    <Felt
      d="M -10 -300 h 16 v 300 h -16 Z"
      fill="#6b3b1f"
      stitch={false}
      seed={seed}
    />
    {broken ? (
      <Felt
        d="M 8 -280 L 130 -230 L 60 -120 L 8 -150 Z"
        fill="#efe6d0"
        seed={seed + 1}
        inset={0.85}
      />
    ) : (
      <Felt
        d="M 8 -290 L 150 -150 L 8 -100 Z"
        fill="#efe6d0"
        seed={seed + 1}
        inset={0.85}
      />
    )}
    <Felt
      d="M -12 -290 L -140 -140 L -12 -110 Z"
      fill="#d8392b"
      seed={seed + 2}
      inset={0.85}
    />
    <Felt
      d="M -200 -40 L 200 -40 L 150 30 L -160 30 Z"
      fill="#8b5a2b"
      seed={seed + 3}
    />
    <Felt
      d="M -230 -70 Q -215 -40 -200 -40 L -190 -40 Z"
      fill="#8b5a2b"
      stitch={false}
      seed={seed + 4}
    />
  </g>
);

/** A band of sea with a wavy top edge; `phase` slides the waves sideways. */
export const Sea: React.FC<{
  readonly y: number;
  readonly color: string;
  readonly phase: number;
  readonly amp?: number;
  readonly seed?: number;
}> = ({ y, color, phase, amp = 30, seed = 70 }) => {
  const w = 160;
  let d = `M ${-w * 2 + (phase % (w * 2))} ${y}`;
  for (let x = -w * 2; x < 1920 + w * 2; x += w) {
    const sx = x + (phase % (w * 2));
    d += ` Q ${sx + w / 2} ${y - amp} ${sx + w} ${y}`;
    d += ` Q ${sx + w * 1.5} ${y + amp} ${sx + w * 2} ${y}`;
    x += w;
  }
  d += ` L 2300 1200 L -400 1200 Z`;
  return <Felt d={d} fill={color} seed={seed} inset={0.98} />;
};

export const Flame: React.FC<{ readonly seed: number }> = ({ seed }) => {
  const f = useWobble(seed, 1);
  return (
    <g
      style={{
        transformBox: "fill-box",
        transformOrigin: "bottom",
        scale: `${1 + f * 0.12}`,
      }}
    >
      <Felt
        d="M 0 0 C -60 0 -70 -60 -30 -110 C -20 -70 0 -80 0 -150 C 40 -100 70 -60 50 -20 C 45 -5 25 0 0 0 Z"
        fill="#e8642a"
        seed={seed}
      />
      <Felt
        d="M 0 0 C -30 0 -35 -35 -12 -60 C -5 -40 8 -45 10 -80 C 30 -50 35 -20 20 -5 Z"
        fill="#f6c443"
        stitch={false}
        seed={seed + 1}
      />
    </g>
  );
};

export const Bolt: React.FC = () => (
  <Felt
    d="M 40 0 L -30 170 L 20 170 L -40 360 L 90 140 L 35 140 L 90 0 Z"
    fill="#f6d743"
    seed={90}
    inset={0.8}
  />
);

export const Trident: React.FC = () => (
  <g>
    <Felt
      d="M -14 -40 h 28 v 700 h -28 Z"
      fill="#d9a830"
      seed={91}
      inset={0.8}
    />
    <Felt
      d="M -110 -40 L 110 -40 L 110 -10 L -110 -10 Z"
      fill="#d9a830"
      seed={92}
      inset={0.8}
    />
    <Felt
      d="M -110 -40 L -90 -40 L -100 -200 Z"
      fill="#e8bf45"
      stitch={false}
      seed={93}
    />
    <Felt
      d="M 110 -40 L 90 -40 L 100 -200 Z"
      fill="#e8bf45"
      stitch={false}
      seed={94}
    />
    <Felt
      d="M -16 -40 L 16 -40 L 0 -250 Z"
      fill="#e8bf45"
      stitch={false}
      seed={95}
    />
    <Felt
      d="M -125 -40 L -95 -40 L -95 -10 L -125 -10 Z"
      fill="#d9a830"
      stitch={false}
      seed={96}
    />
  </g>
);

export const Owl: React.FC = () => (
  <g>
    <Felt d={ellipse(0, -60, 50, 62)} fill="#8a6a4a" seed={100} />
    <Felt
      d={ellipse(0, -40, 32, 38)}
      fill="#d8c3a0"
      stitch={false}
      seed={101}
    />
    <Felt
      d="M -45 -110 L -30 -140 L -15 -112 Z"
      fill="#8a6a4a"
      stitch={false}
      seed={102}
    />
    <Felt
      d="M 45 -110 L 30 -140 L 15 -112 Z"
      fill="#8a6a4a"
      stitch={false}
      seed={103}
    />
    <circle cx={-18} cy={-82} r={16} fill="#f3e6b0" />
    <circle cx={18} cy={-82} r={16} fill="#f3e6b0" />
    <circle cx={-18} cy={-82} r={7} fill="#1d1208" />
    <circle cx={18} cy={-82} r={7} fill="#1d1208" />
    <path d="M -6 -66 L 6 -66 L 0 -54 Z" fill="#e2a33e" />
  </g>
);
