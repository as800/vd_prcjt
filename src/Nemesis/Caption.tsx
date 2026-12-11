import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { bodyFont, useVertical } from "./felt";

/** A cream felt strip with running stitches, holding the narration. */
export const Caption: React.FC<{
  readonly children: React.ReactNode;
  readonly delay?: number;
}> = ({ children, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  return (
    <div
      className={vertical ? "caption-vertical" : undefined}
      style={{
        position: "absolute",
        // In 9:16 keep clear of TikTok's bottom text and right-hand buttons.
        left: vertical ? 70 : 160,
        right: vertical ? 150 : 160,
        // 9:16: in the open sky near the top, below TikTok's header.
        ...(vertical ? { top: 230 } : { bottom: 70 }),
        display: "flex",
        justifyContent: "center",
        opacity: interpolate(frame - delay, [0, 0.6 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        translate: interpolate(
          frame - delay,
          [0, 0.8 * fps],
          [vertical ? "0px -40px" : "0px 40px", "0px 0px"],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.16, 1, 0.3, 1),
          },
        ),
      }}
    >
      <div
        style={{
          backgroundColor: "#f3e6c8",
          borderRadius: 28,
          padding: "26px 48px",
          boxShadow: "6px 10px 0 rgba(0,0,0,0.28)",
          outline: "4px dashed rgba(140,90,50,0.55)",
          outlineOffset: -16,
          fontFamily: bodyFont,
          fontSize: vertical ? 52 : 50,
          lineHeight: 1.25,
          color: "#3a2414",
          textAlign: "center",
        }}
      >
        {/* Line breaks are written for 16:9; let 9:16 wrap naturally. */}
        {vertical ? (
          <style>{".caption-vertical br{display:none}"}</style>
        ) : null}
        {children}
      </div>
    </div>
  );
};

/** Speech bubble in felt, positioned in frame coordinates. */
export const Speech: React.FC<{
  readonly children: React.ReactNode;
  readonly x: number;
  readonly y: number;
  /** Position in the 9:16 frame; defaults to x / y. */
  readonly vx?: number;
  readonly vy?: number;
  readonly delay?: number;
  readonly color?: string;
}> = ({ children, x, y, vx, vy, delay = 0, color = "#ffffff" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  return (
    <div
      style={{
        position: "absolute",
        left: vertical ? (vx ?? x) : x,
        top: vertical ? (vy ?? y) : y,
        maxWidth: vertical ? 560 : 620,
        backgroundColor: color,
        borderRadius: 40,
        padding: "22px 38px",
        outline: "4px dashed rgba(0,0,0,0.25)",
        outlineOffset: -14,
        boxShadow: "5px 8px 0 rgba(0,0,0,0.3)",
        fontFamily: bodyFont,
        fontSize: 48,
        color: "#2a1a10",
        scale: interpolate(frame - delay, [0, 0.4 * fps], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.spring({ damping: 12 }),
        }),
        transformOrigin: "bottom left",
      }}
    >
      {children}
    </div>
  );
};
