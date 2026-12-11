import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { bodyFont, titleFont } from "../Nemesis/felt";
import { CUE, LINES, len, ramp } from "./timeline";
import { horror } from "./story";

const NAMES: Record<string, { label: string; color: string; text: string }> = {
  narator: { label: "", color: "#f3e6c8", text: "#3a2414" },
  ibu: { label: "Ibu", color: "#f6d3de", text: "#4a1a2a" },
  becce: { label: "Becce", color: "#fbe7a6", text: "#4a3208" },
  baco: { label: "Baco", color: "#f7cfc8", text: "#4a1410" },
  ancu: { label: "Ancu", color: "#cfeedd", text: "#123a24" },
  nenek: { label: "Nenek Pakande", color: "#cfe7c4", text: "#13261a" },
};

const fadeInOut = (f: number, a: number, b: number, inLen = 8, outLen = 8) =>
  interpolate(f, [a, a + inLen, b - outLen, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** A felt strip with running stitches holding each spoken line. */
const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const line = LINES.find((l) => l.text && frame >= l.at && frame < l.at + len(l.id) + 10);
  if (!line) return null;
  const style = NAMES[line.who];
  const end = line.at + len(line.id) + 10;
  const o = fadeInOut(frame, line.at, end, 6, 8);
  const ghost = line.who === "nenek";
  const wobble = ghost ? Math.sin(frame * 0.4) * 2 : 0;
  return (
    <div
      style={{
        position: "absolute",
        left: 180,
        right: 180,
        bottom: 64,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: o,
        translate: `${wobble}px ${(1 - o) * 24}px`,
      }}
    >
      {style.label ? (
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: 34,
            color: style.text,
            backgroundColor: style.color,
            padding: "6px 26px 8px",
            borderRadius: 18,
            marginBottom: -12,
            zIndex: 1,
            outline: "3px dashed rgba(0,0,0,0.28)",
            outlineOffset: -8,
            boxShadow: "4px 6px 0 rgba(0,0,0,0.35)",
            rotate: "-2deg",
          }}
        >
          {style.label}
        </div>
      ) : null}
      <div
        style={{
          backgroundColor: style.color,
          borderRadius: 26,
          padding: "24px 46px",
          boxShadow: ghost ? "0 0 40px rgba(120,255,150,0.45), 6px 10px 0 rgba(0,0,0,0.4)" : "6px 10px 0 rgba(0,0,0,0.4)",
          outline: "4px dashed rgba(90,60,40,0.5)",
          outlineOffset: -14,
          fontFamily: bodyFont,
          fontSize: 48,
          lineHeight: 1.22,
          color: style.text,
          textAlign: "center",
          maxWidth: 1400,
        }}
      >
        {line.text}
      </div>
    </div>
  );
};

/** Big felt letters for the title and the end card. */
const FeltTitle: React.FC<{ readonly children: React.ReactNode; readonly size: number; readonly color?: string; readonly glow?: string }> = ({
  children,
  size,
  color = "#f6e7c1",
  glow = "rgba(120,255,150,0.35)",
}) => (
  <div
    style={{
      fontFamily: titleFont,
      fontWeight: 700,
      fontSize: size,
      color,
      letterSpacing: 4,
      textAlign: "center",
      lineHeight: 1,
      WebkitTextStroke: `${size * 0.02}px #6b4a2e`,
      textShadow: `0 0 ${size * 0.4}px ${glow}, ${size * 0.04}px ${size * 0.06}px 0 rgba(0,0,0,0.55)`,
    }}
  >
    {children}
  </div>
);

const Title: React.FC = () => {
  const frame = useCurrentFrame();
  const o = fadeInOut(frame, 8, CUE.n01 + 10, 20, 24);
  if (o <= 0) return null;
  const s = interpolate(frame, [8, 40], [0.85, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: o, paddingBottom: 260 }}>
      <div style={{ scale: `${s}`, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <FeltTitle size={150}>Nenek Pakande</FeltTitle>
        <div
          style={{
            fontFamily: bodyFont,
            fontSize: 44,
            color: "#3a2414",
            backgroundColor: "#f3e6c8",
            padding: "10px 34px 12px",
            borderRadius: 20,
            outline: "3px dashed rgba(140,90,50,0.55)",
            outlineOffset: -9,
            boxShadow: "5px 8px 0 rgba(0,0,0,0.35)",
            rotate: "-1.5deg",
          }}
        >
          Cerita rakyat Bugis · Sulawesi Selatan
        </div>
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const o = ramp(frame, CUE.end, CUE.end + 24);
  if (o <= 0) return null;
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: `rgba(8,12,30,${0.55 * o})`,
        opacity: o,
        gap: 30,
      }}
    >
      <FeltTitle size={96} glow="rgba(255,200,120,0.35)">
        Pulanglah sebelum magrib...
      </FeltTitle>
      <div
        style={{
          fontFamily: bodyFont,
          fontSize: 46,
          color: "#3a2414",
          backgroundColor: "#f3e6c8",
          padding: "10px 40px 12px",
          borderRadius: 20,
          outline: "3px dashed rgba(140,90,50,0.55)",
          outlineOffset: -9,
          boxShadow: "5px 8px 0 rgba(0,0,0,0.35)",
          opacity: ramp(frame, CUE.end + 20, CUE.end + 40),
        }}
      >
        ...nanti Nenek Pakande datang! · TAMAT
      </div>
    </AbsoluteFill>
  );
};

export const Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const h = Math.max(0, Math.min(1, horror(frame)));
  const flash = frame >= CUE.d06 - 2 ? Math.max(0, 1 - (frame - CUE.d06 + 2) / 9) : 0;
  const fadeIn = 1 - ramp(frame, 0, 20);
  const fadeOut = ramp(frame, CUE.total - 20, CUE.total);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* vignette, deeper and greener when she is near */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) ${55 - 15 * h}%, rgba(${Math.round(4 + 6 * h)},${Math.round(6 + 14 * h)},${Math.round(20 - 6 * h)},${0.55 + 0.3 * h}) 100%)`,
        }}
      />
      <AbsoluteFill style={{ backgroundColor: `rgba(190,255,200,${0.35 * flash})` }} />
      <Title />
      <Subtitles />
      <EndCard />
      <AbsoluteFill style={{ backgroundColor: `rgba(0,0,0,${Math.max(fadeIn, fadeOut)})` }} />
    </AbsoluteFill>
  );
};
