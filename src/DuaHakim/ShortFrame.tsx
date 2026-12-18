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
import { clamp, textFont, titleFont } from "./paper";
import { SHORT_TAIL } from "./shorts";
import type { ShortPart } from "./shorts";

export type ShortProps = {
  /** 1-based part number. */
  readonly part: number;
  readonly musik: boolean;
};

/** Each part of a Short series is as long as its window of the story. */
export const shortMetadata =
  (parts: ShortPart[]): CalculateMetadataFunction<ShortProps> =>
  ({ props }) => {
    const p = parts[props.part - 1];
    if (!p) {
      throw new Error(`There are ${parts.length} parts, not ${props.part}`);
    }
    return { durationInFrames: p.durationInFrames };
  };

/** The story's title, in two colours. */
export type ShortTitle = {
  readonly a: string;
  readonly b: string;
  readonly colorA: string;
  readonly colorB: string;
};

const Header: React.FC<{
  readonly n: number;
  readonly of: number;
  readonly title: ShortTitle;
}> = ({ n, of, title }) => {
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
              color: title.colorA,
              whiteSpace: "nowrap",
            }}
          >
            {title.a} <span style={{ color: title.colorB }}>{title.b}</span>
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
 * One part of a story as a portrait Short. It plays a window of the main
 * video, which lays itself out for portrait, then freezes on its last frame
 * with a "to be continued" card.
 */
export const ShortFrame: React.FC<{
  readonly parts: ShortPart[];
  readonly part: number;
  readonly title: ShortTitle;
  /** The whole story, from its first frame. */
  readonly children: React.ReactNode;
}> = ({ parts, part, title, children }) => {
  const p = parts[part - 1];
  const last = part === parts.length;
  const length = p.to - p.from;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* The story window; past its end, its last frame stays frozen. */}
      <Freeze frame={length - 1} active={(f) => f >= length}>
        <Sequence name="Cerita" from={-p.from} layout="none">
          {children}
        </Sequence>
      </Freeze>
      {last ? null : (
        <Sequence name="Bersambung" from={length} durationInFrames={SHORT_TAIL}>
          <Bersambung next={part + 1} />
        </Sequence>
      )}
      <Header n={part} of={parts.length} title={title} />
    </AbsoluteFill>
  );
};
