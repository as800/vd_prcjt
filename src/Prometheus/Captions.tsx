import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import data from "./audio-data.json";
import { captionFont, rand, titleFont } from "./paper";

type Word = { t: string; s: number; e: number };
export type Phrase = { text: string; s: number; e: number; words: Word[] };
export type LineId = keyof typeof data.lines;

/** Duration of a generated audio file in seconds. */
export const audioSeconds = (name: keyof typeof data.durations) =>
  data.durations[name];

/** Split phrases into caption pages short enough for a phone screen. */
const pagesOf = (phrases: Phrase[]) => {
  const pages: Word[][] = [];
  for (const p of phrases) {
    const w = p.words;
    const n = Math.ceil(Math.max(w.length / 5, p.text.length / 30, 1));
    const size = Math.ceil(w.length / n);
    for (let i = 0; i < w.length; i += size) pages.push(w.slice(i, i + size));
  }
  return pages;
};

/** A ragged edge for torn-paper strips, as a CSS clip-path. */
export const tornClip = (seed: number, jag = 7) => {
  const top: string[] = [];
  const bottom: string[] = [];
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 100;
    top.push(`${x}% ${(rand(seed + i) * jag).toFixed(1)}px`);
    bottom.push(
      `${(100 - x).toFixed(2)}% calc(100% - ${(rand(seed + 50 + i) * jag).toFixed(1)}px)`,
    );
  }
  return `polygon(${[...top, ...bottom].join(", ")})`;
};

export const CaptionTrack: React.FC<{ readonly phrases: Phrase[] }> = ({
  phrases,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pages = pagesOf(phrases);
  let idx = -1;
  for (let i = 0; i < pages.length; i++) {
    if (t >= pages[i][0].s - 0.1) idx = i;
  }
  if (idx < 0) return null;
  const page = pages[idx];
  const start = page[0].s - 0.1;
  const end = page[page.length - 1].e + 0.5;
  const next = pages[idx + 1];
  const holdsUntilNext = next && next[0].s - end < 0.9;
  if (t > end && !holdsUntilNext) return null;
  let active = -1;
  page.forEach((w, i) => {
    if (t >= w.s - 0.03) active = i;
  });
  const seed = idx * 13 + Math.round(page[0].s * 10);
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 150,
        // Clear of the platform UI: above the title and description at the
        // bottom, left of the like / comment buttons.
        top: 1190,
        display: "flex",
        justifyContent: "center",
        opacity: interpolate(t, [start, start + 0.12, end - 0.15, end], [0, 1, 1, holdsUntilNext ? 1 : 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        scale: interpolate(t, [start, start + 0.25], [0.86, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.spring({ damping: 12 }),
          output: "perceptual-scale",
        }),
        rotate: `${(rand(seed) - 0.5) * 3}deg`,
      }}
    >
      <div style={{ filter: "drop-shadow(5px 9px 0 rgba(20,10,4,0.38))" }}>
        <div
          style={{
            backgroundColor: "#f3e7cf",
            clipPath: tornClip(seed),
            padding: "30px 40px 34px",
            fontFamily: captionFont,
            fontWeight: 600,
            fontSize: 64,
            lineHeight: 1.22,
            color: "#2a1a10",
            textAlign: "center",
            maxWidth: 850,
          }}
        >
          {page.map((w, i) => (
            <span
              key={i}
              style={{
                display: "inline-block",
                margin: "2px 6px",
                padding: "0 10px",
                borderRadius: 8,
                backgroundColor: i === active ? "#c8501f" : "transparent",
                color: i === active ? "#fff4e2" : "#2a1a10",
                rotate: i === active ? `${(rand(seed + i) - 0.5) * 5}deg` : "0deg",
                scale: i === active ? 1.06 : 1,
              }}
            >
              {w.t}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

/** One narration line: the voice and its word-by-word captions. */
export const Narration: React.FC<{
  readonly line: LineId;
  readonly from: number;
  readonly captions?: boolean;
}> = ({ line, from, captions = true }) => (
  <Sequence from={from} name={`Narasi ${line}`} layout="none">
    <Audio name={`Suara ${line}`} src={staticFile(`audio/prometheus/${line}.mp3`)} />
    {captions ? (
      <AbsoluteFill>
        <CaptionTrack phrases={data.lines[line] as Phrase[]} />
      </AbsoluteFill>
    ) : null}
  </Sequence>
);

/** Sound effect or music from public/audio/prometheus. */
export const Sfx: React.FC<{
  readonly name: string;
  readonly from?: number;
  readonly volume?: number;
  readonly loop?: boolean;
  /** Start this many frames into the file, to carry music on from the previous scene. */
  readonly startAt?: number;
}> = ({ name, from = 0, volume = 1, loop = false, startAt }) => (
  <Audio
    name={name}
    src={staticFile(`audio/prometheus/${name}.mp3`)}
    from={from}
    volume={volume}
    loop={loop}
    trimBefore={startAt}
  />
);

/* ------------------------------------------------------------ title cards */

/** Series title on a torn paper banner, with the part number on a red tag. */
export const TitleBanner: React.FC<{
  readonly part: string;
  readonly outAt: number;
  readonly title?: string;
  readonly subtitle?: string;
  readonly titleSize?: number;
}> = ({ part, outAt, title = "PROMETHEUS", subtitle = "DAN API", titleSize = 104 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        alignItems: "center",
        paddingTop: 250,
        opacity: interpolate(frame, [outAt, outAt + 0.4 * fps], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        translate: interpolate(
          frame,
          [0, 0.7 * fps, outAt, outAt + 0.5 * fps],
          ["0px -420px", "0px 0px", "0px 0px", "0px -160px"],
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
          filter: "drop-shadow(6px 12px 0 rgba(10,5,2,0.4))",
          rotate: interpolate(frame, [0, 0.9 * fps], [-6, -1.5], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 9 }),
          }) + "deg",
        }}
      >
        <div
          style={{
            backgroundColor: "#efe2c6",
            clipPath: tornClip(7, 10),
            padding: "40px 60px 46px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: titleSize,
              letterSpacing: 6,
              color: "#3a1d0f",
              lineHeight: 1,
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 54,
              letterSpacing: 10,
              color: "#9c4a1e",
              marginTop: 12,
            }}
          >
            {subtitle}
          </div>
        </div>
      </div>
      <div
        style={{
          marginTop: -26,
          marginLeft: 380,
          filter: "drop-shadow(4px 7px 0 rgba(10,5,2,0.4))",
          scale: interpolate(frame, [0.6 * fps, 1.0 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 10 }),
          }),
          rotate: "6deg",
        }}
      >
        <div
          style={{
            backgroundColor: "#c8501f",
            clipPath: tornClip(31, 6),
            padding: "14px 30px 16px",
            fontFamily: captionFont,
            fontWeight: 700,
            fontSize: 50,
            color: "#fff4e2",
            letterSpacing: 2,
          }}
        >
          {part}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** End of Part 1: "Kita lanjut Part 2". */
export const ToBeContinued: React.FC<{ readonly delay?: number }> = ({
  delay = 0,
}) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: 260 }}>
      <div
        style={{
          fontFamily: captionFont,
          fontWeight: 600,
          fontSize: 46,
          letterSpacing: 12,
          color: "#efe2c6",
          marginBottom: 26,
          opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        BERSAMBUNG...
      </div>
      <div
        style={{
          filter: "drop-shadow(6px 12px 0 rgba(10,5,2,0.45))",
          scale: interpolate(frame, [0.15 * fps, 0.65 * fps], [0.4, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 10 }),
            output: "perceptual-scale",
          }),
          rotate: "-2deg",
        }}
      >
        <div
          style={{
            backgroundColor: "#efe2c6",
            clipPath: tornClip(77, 10),
            padding: "40px 64px 48px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: captionFont,
              fontWeight: 700,
              fontSize: 78,
              color: "#3a1d0f",
              lineHeight: 1.1,
            }}
          >
            Kita lanjut
          </div>
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 120,
              color: "#c8501f",
              letterSpacing: 4,
              lineHeight: 1.1,
              marginTop: 8,
            }}
          >
            PART 2
            <span
              style={{
                display: "inline-block",
                marginLeft: 22,
                translate: `${Math.sin((frame / fps) * Math.PI * 2) * 10}px 0px`,
              }}
            >
              ➜
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Closing title of Part 2: "Prometheus, Sang Pencuri Api" unless told otherwise. */
export const EndTitle: React.FC<{
  readonly delay?: number;
  readonly title?: string;
  readonly subtitle?: string;
}> = ({ delay = 0, title = "PROMETHEUS", subtitle = "SANG PENCURI API" }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const appear = (at: number) => ({
    opacity: interpolate(frame, [at * fps, (at + 0.8) * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
    translate: interpolate(
      frame,
      [at * fps, (at + 1) * fps],
      ["0px 30px", "0px 0px"],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.bezier(0.16, 1, 0.3, 1),
      },
    ),
  });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 300 }}>
      <div
        style={{
          fontFamily: titleFont,
          fontWeight: 700,
          fontSize: 112,
          letterSpacing: 6,
          color: "#f2cf6a",
          textShadow: "5px 8px 0 rgba(5,8,20,0.6)",
          ...appear(0),
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontFamily: titleFont,
          fontWeight: 700,
          fontSize: 62,
          letterSpacing: 8,
          color: "#efe2c6",
          textShadow: "4px 6px 0 rgba(5,8,20,0.6)",
          marginTop: 10,
          ...appear(0.6),
        }}
      >
        {subtitle}
      </div>
    </AbsoluteFill>
  );
};
