import React from "react";
import {
  AbsoluteFill,
  Easing,
  Freeze,
  interpolate,
  Sequence,
  useCurrentFrame,
} from "remotion";
import type { CalculateMetadataFunction } from "remotion";
import { DuaHakim } from "./DuaHakim";
import { clamp, textFont, titleFont } from "./paper";
import { splitShortParts, SHORT_TAIL } from "./shorts";
import { audioData, TIMELINE } from "./timeline";

export const SHORT_PARTS = splitShortParts(TIMELINE, audioData);

export type DuaHakimShortProps = {
  /** 1-based part number. */
  readonly part: number;
  readonly musik: boolean;
};

export const calculateShortMetadata: CalculateMetadataFunction<
  DuaHakimShortProps
> = ({ props }) => {
  const p = SHORT_PARTS[props.part - 1];
  if (!p) {
    throw new Error(`There are ${SHORT_PARTS.length} parts, not ${props.part}`);
  }
  return { durationInFrames: p.durationInFrames };
};

const Header: React.FC<{ readonly n: number; readonly of: number }> = ({
  n,
  of,
}) => {
  const frame = useCurrentFrame();
  const drop = interpolate(frame, [4, 22], [-160, 0], {
    ...clamp,
    easing: Easing.bezier(0.2, 1.3, 0.4, 1),
  });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 120 }}>
      <div
        style={{
          translate: `0px ${drop}px`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
        }}
      >
        {n === 1 ? null : (
          <div
            style={{
              backgroundColor: "#f6e8c6",
              padding: "12px 34px 14px",
              borderRadius: 8,
              rotate: "-1deg",
              boxShadow:
                "0 10px 20px rgba(40,20,0,0.38), inset 0 0 0 2px rgba(199,149,79,0.6)",
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 44,
              color: "#7a4a22",
              whiteSpace: "nowrap",
            }}
          >
            Dua Hakim,{" "}
            <span style={{ color: "#3f6f5a" }}>Satu Kebijaksanaan</span>
          </div>
        )}
        <div
          style={{
            backgroundColor: "#4b3a7a",
            color: "#fff8e8",
            fontFamily: textFont,
            fontWeight: 800,
            fontSize: 32,
            padding: "4px 22px 6px",
            borderRadius: 30,
            rotate: "1.5deg",
            boxShadow: "0 6px 12px rgba(30,15,0,0.35)",
          }}
        >
          Bagian {n} / {of}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The frozen last frame: "to be continued in part n+1". */
const Bersambung: React.FC<{ readonly next: number }> = ({ next }) => {
  const frame = useCurrentFrame();
  const pop = interpolate(frame, [0, 12], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.3, 1.5, 0.5, 1),
  });
  const dim = interpolate(frame, [0, 10], [0, 0.4], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: `rgba(25,16,30,${dim})` }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div
          style={{
            scale: `${pop}`,
            rotate: "-2deg",
            backgroundColor: "#fbf3df",
            borderRadius: 10,
            padding: "28px 56px 30px",
            boxShadow:
              "0 16px 30px rgba(30,15,0,0.5), inset 0 0 0 3px rgba(199,149,79,0.6)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 70,
              color: "#7a4a22",
            }}
          >
            Bersambung…
          </div>
          <div
            style={{
              fontFamily: textFont,
              fontWeight: 800,
              fontSize: 38,
              color: "#3f6f5a",
              marginTop: 6,
            }}
          >
            Lanjut ke Bagian {next} ▸
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/**
 * One part of the story as a portrait Short (max. 20 s). It plays a window
 * of the main video, which lays itself out for portrait, then freezes on its
 * last frame with a "to be continued" card.
 */
export const DuaHakimShort: React.FC<DuaHakimShortProps> = ({
  part,
  musik,
}) => {
  const p = SHORT_PARTS[part - 1];
  const last = part === SHORT_PARTS.length;
  const length = p.to - p.from;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* The story window; past its end, its last frame stays frozen. */}
      <Freeze frame={length - 1} active={(f) => f >= length}>
        <Sequence name="Cerita" from={-p.from} layout="none">
          <DuaHakim musik={musik} />
        </Sequence>
      </Freeze>
      {last ? null : (
        <Sequence name="Bersambung" from={length} durationInFrames={SHORT_TAIL}>
          <Bersambung next={part + 1} />
        </Sequence>
      )}
      <Header n={part} of={SHORT_PARTS.length} />
    </AbsoluteFill>
  );
};
