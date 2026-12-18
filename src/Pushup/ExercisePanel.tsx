import React from "react";
import {
  Interactive,
  useCurrentFrame,
  type InteractivitySchema,
} from "remotion";
import type { Camera, VariantId } from "./geometry";
import { HandInset } from "./HandInset";
import { PushupFigure } from "./PushupFigure";
import { repState, type Phase } from "./timing";
import { bodyFont, headFont } from "./fonts";

const PANEL_W = 940;
const PANEL_H = 520;

const CAMERA: Camera = {
  yaw: (24 * Math.PI) / 180,
  pitch: (12 * Math.PI) / 180,
  scale: 3.75,
  ox: 84,
  oy: 352,
};

const PHASE_LABEL: Record<Phase, string> = {
  siap: "SIAP",
  turun: "TURUN",
  tahan: "TAHAN",
  naik: "DORONG",
  selesai: "SELESAI",
};

const FigureLayer: React.FC<{
  readonly variant: VariantId;
  readonly accent: string;
  readonly repStart: number;
  readonly reps: number;
}> = ({ variant, accent, repStart, reps }) => {
  const frame = useCurrentFrame();
  const { progress } = repState(frame - repStart, reps);
  return (
    <PushupFigure
      variant={variant}
      progress={progress}
      accent={accent}
      cam={CAMERA}
      width={PANEL_W}
      height={PANEL_H}
    />
  );
};

const PhaseArrow: React.FC<{
  readonly phase: Phase;
  readonly color: string;
}> = ({ phase, color }) => {
  if (phase === "turun" || phase === "naik") {
    return (
      <svg width={18} height={22} viewBox="0 0 18 22">
        <path
          d={
            phase === "turun"
              ? "M9 2 V19 M2 12 L9 19 L16 12"
              : "M9 20 V3 M2 10 L9 3 L16 10"
          }
          stroke={color}
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
    );
  }
  return (
    <svg width={18} height={22} viewBox="0 0 18 22">
      <rect x={2} y={8} width={14} height={6} rx={3} fill={color} />
    </svg>
  );
};

const RepCounter: React.FC<{
  readonly accent: string;
  readonly repStart: number;
  readonly reps: number;
}> = ({ accent, repStart, reps }) => {
  const frame = useCurrentFrame();
  const { completed, phase } = repState(frame - repStart, reps);
  const active = phase === "turun" || phase === "naik" || phase === "tahan";
  return (
    <div
      style={{
        position: "absolute",
        right: 24,
        top: 236,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "10px 18px",
          borderRadius: 999,
          backgroundColor: active ? accent : "rgba(255,255,255,0.08)",
          color: active ? "#0B0F17" : "#CBD5E1",
          fontFamily: headFont,
          fontWeight: 800,
          fontSize: 26,
          letterSpacing: 1.5,
        }}
      >
        <PhaseArrow phase={phase} color={active ? "#0B0F17" : "#CBD5E1"} />
        {PHASE_LABEL[phase]}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
        }}
      >
        <div
          style={{
            fontFamily: bodyFont,
            fontWeight: 700,
            fontSize: 15,
            letterSpacing: 2.5,
            color: "#94A3B8",
          }}
        >
          REPETISI
        </div>
        <div
          style={{
            fontFamily: headFont,
            fontWeight: 800,
            fontSize: 64,
            lineHeight: 1,
            color: "#FFFFFF",
          }}
        >
          {completed}
          <span style={{ fontSize: 32, color: "#64748B" }}>/{reps}</span>
        </div>
      </div>
    </div>
  );
};

const Check: React.FC<{ readonly color: string }> = ({ color }) => (
  <svg width={28} height={28} viewBox="0 0 28 28" style={{ flexShrink: 0 }}>
    <circle cx={14} cy={14} r={13} fill={color} />
    <path
      d="M8 14.5 L12.3 18.6 L20 10"
      stroke="#0B0F17"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);

type PanelProps = {
  readonly variant: VariantId;
  readonly number: string;
  readonly muscle: string;
  readonly exercise: string;
  readonly handLabel: string;
  readonly cue1: string;
  readonly cue2: string;
  readonly accent: string;
  readonly repStart: number;
  readonly reps: number;
  readonly style?: React.CSSProperties;
};

const ExercisePanelInner: React.FC<PanelProps> = ({
  variant,
  number,
  muscle,
  exercise,
  handLabel,
  cue1,
  cue2,
  accent,
  repStart,
  reps,
  style,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        width: PANEL_W,
        height: PANEL_H,
        borderRadius: 26,
        overflow: "hidden",
        backgroundColor: "#121826",
        border: `2px solid ${accent}55`,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 70% 60% at 45% 68%, ${accent}26 0%, transparent 70%)`,
        }}
      />
      <FigureLayer
        variant={variant}
        accent={accent}
        repStart={repStart}
        reps={reps}
      />

      {/* Header */}
      <div
        style={{
          position: "absolute",
          left: 30,
          top: 24,
          display: "flex",
          alignItems: "center",
          gap: 18,
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 18,
            backgroundColor: accent,
            color: "#0B0F17",
            fontFamily: headFont,
            fontWeight: 800,
            fontSize: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {number}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontFamily: headFont,
              fontWeight: 800,
              fontSize: 54,
              lineHeight: 0.95,
              letterSpacing: 1,
              color: accent,
            }}
          >
            {muscle}
          </div>
          <div
            style={{
              fontFamily: bodyFont,
              fontWeight: 600,
              fontSize: 25,
              color: "#E2E8F0",
              marginTop: 4,
            }}
          >
            {exercise}
          </div>
        </div>
      </div>

      {/* Hand placement, seen from above */}
      <div
        style={{
          position: "absolute",
          right: 24,
          top: 22,
          width: 232,
          height: 196,
          borderRadius: 16,
          backgroundColor: "rgba(255,255,255,0.045)",
          border: "1.5px solid rgba(255,255,255,0.12)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 10,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            fontFamily: bodyFont,
            fontWeight: 700,
            fontSize: 14,
            letterSpacing: 2.5,
            color: "#94A3B8",
          }}
        >
          POSISI TANGAN
        </div>
        <HandInset variant={variant} accent={accent} />
        <div
          style={{
            fontFamily: headFont,
            fontWeight: 700,
            fontSize: 20,
            letterSpacing: 1.5,
            color: accent,
            marginTop: -6,
          }}
        >
          {handLabel}
        </div>
      </div>

      <RepCounter accent={accent} repStart={repStart} reps={reps} />

      {/* Technique cues */}
      <div
        style={{
          position: "absolute",
          left: 30,
          right: 30,
          bottom: 22,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          fontFamily: bodyFont,
          fontWeight: 600,
          fontSize: 23,
          color: "#E2E8F0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Check color={accent} />
          {cue1}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Check color={accent} />
          {cue2}
        </div>
      </div>
    </div>
  );
};

const panelSchema = {
  number: { type: "string", default: "01", description: "Nomor" },
  muscle: { type: "string", default: "DADA", description: "Otot target" },
  exercise: { type: "string", default: "", description: "Nama gerakan" },
  handLabel: {
    type: "string",
    default: "",
    description: "Label posisi tangan",
  },
  cue1: { type: "string", default: "", description: "Tips 1" },
  cue2: { type: "string", default: "", description: "Tips 2" },
  accent: { type: "color", default: "#FF5A5F", description: "Warna aksen" },
  repStart: {
    type: "number",
    default: 90,
    min: 0,
    step: 1,
    integer: true,
    keyframable: false,
    hiddenFromList: false,
    description: "Frame mulai repetisi",
  },
  reps: {
    type: "number",
    default: 9,
    min: 1,
    step: 1,
    integer: true,
    keyframable: false,
    hiddenFromList: false,
    description: "Jumlah repetisi",
  },
} as const satisfies InteractivitySchema;

export const ExercisePanel = Interactive.create({
  Component: ExercisePanelInner,
  layout: "none",
  schema: panelSchema,
});
