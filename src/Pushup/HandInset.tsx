import React from "react";
import type { VariantId } from "./geometry";

const HAND_SCALE = 1.35;

// Top-down hand icon: fingers point up (toward the head) at rotation 0,
// thumb on the right. `flip` mirrors it for the other hand.
const Hand: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly rot: number;
  readonly flip: boolean;
  readonly color: string;
  readonly fingertip?: boolean;
}> = ({ x, y, rot, flip, color, fingertip }) => {
  const fingers: [number, number][] = [
    [-6.6, -19],
    [-2.2, -22],
    [2.2, -21],
    [6.6, -17],
  ];
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -HAND_SCALE : HAND_SCALE} ${HAND_SCALE})`}
    >
      {fingertip ? (
        <>
          <rect
            x={-9}
            y={-8}
            width={18}
            height={19}
            rx={6}
            fill="none"
            stroke={color}
            strokeWidth={1.4}
            strokeDasharray="3 2.5"
            opacity={0.75}
          />
          {fingers.map(([fx, fy], i) => (
            <circle key={i} cx={fx} cy={fy + 1} r={3.2} fill={color} />
          ))}
          <circle cx={14} cy={-5} r={3.2} fill={color} />
        </>
      ) : (
        <>
          <rect x={-9} y={-8} width={18} height={19} rx={6} fill={color} />
          {fingers.map(([fx, fy], i) => (
            <line
              key={i}
              x1={fx}
              y1={-4}
              x2={fx}
              y2={fy}
              stroke={color}
              strokeWidth={4}
              strokeLinecap="round"
            />
          ))}
          <line
            x1={6}
            y1={4}
            x2={14}
            y2={-5}
            stroke={color}
            strokeWidth={4.4}
            strokeLinecap="round"
          />
        </>
      )}
    </g>
  );
};

// Outline of the head and torso seen from above, head at the top
const Body: React.FC = () => (
  <g fill="none" stroke="#FFFFFF" strokeOpacity={0.22} strokeWidth={2}>
    <circle cx={116} cy={16} r={11} />
    <path
      d="M80 40 Q116 31 152 40 L145 134 Q116 140 87 134 Z"
      strokeDasharray="5 4"
    />
  </g>
);

export const HandInset: React.FC<{
  readonly variant: VariantId;
  readonly accent: string;
}> = ({ variant, accent }) => {
  const hand = "#E4E9F0";
  return (
    <svg width={232} height={142} viewBox="0 0 232 142">
      <Body />
      {variant === "chest" ? (
        <>
          <Hand x={34} y={70} rot={-18} flip={false} color={hand} />
          <Hand x={198} y={70} rot={18} flip color={hand} />
          <g
            stroke={accent}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <line x1={30} y1={112} x2={202} y2={112} />
            <path d="M38 105 L30 112 L38 119 M194 105 L202 112 L194 119" />
          </g>
        </>
      ) : null}
      {variant === "triceps" ? (
        <>
          <path
            d="M116 67 L124 78 L116 90 L108 78 Z"
            fill={accent}
            fillOpacity={0.55}
            stroke={accent}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <Hand x={94} y={81} rot={42} flip={false} color={hand} />
          <Hand x={138} y={81} rot={-42} flip color={hand} />
        </>
      ) : null}
      {variant === "biceps" ? (
        <>
          <Hand x={78} y={94} rot={180} flip={false} color={hand} />
          <Hand x={154} y={94} rot={180} flip color={hand} />
          <g
            stroke={accent}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <line x1={116} y1={62} x2={116} y2={122} />
            <path d="M108 113 L116 122 L124 113" />
          </g>
        </>
      ) : null}
      {variant === "forearm" ? (
        <>
          <Hand x={80} y={72} rot={0} flip={false} color={hand} fingertip />
          <Hand x={152} y={72} rot={0} flip color={hand} fingertip />
        </>
      ) : null}
    </svg>
  );
};
