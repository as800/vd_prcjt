import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import {
  arabicFont,
  clamp,
  textFont,
  titleFont,
  useVertical,
  verseFont,
} from "../DuaHakim/paper";

/* ================================================================ title */

/** An oil lamp with a star above it: the film's emblem. */
const Emblem: React.FC = () => {
  const frame = useCurrentFrame();
  const f = 1 + Math.sin(frame / 2.5) * 0.07;
  return (
    <svg
      width={220}
      height={170}
      viewBox="-110 -110 220 170"
      style={{ overflow: "visible" }}
    >
      <defs>
        <radialGradient id="embGlow">
          <stop offset="0" stopColor="#fff2c2" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ffcf6a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={34} cy={-20} r={90 * f} fill="url(#embGlow)" />
      <path
        d="M -80 40 C -84 6 20 -6 56 10 L 92 0 C 94 14 74 34 40 40 Z"
        fill="#c7954f"
      />
      <ellipse cx={-16} cy={14} rx={28} ry={8} fill="#8a5a2e" />
      <g transform={`translate(84 0) scale(${f})`}>
        <path
          d="M 0 0 C -16 -18 -7 -44 0 -62 C 7 -44 16 -18 0 0 Z"
          fill="#ffb347"
        />
        <path
          d="M 0 -3 C -8 -14 -3 -30 0 -40 C 3 -30 8 -14 0 -3 Z"
          fill="#fff2c2"
        />
      </g>
      <path
        d="M 0 -108 Q 5 -90 22 -86 Q 5 -82 0 -64 Q -5 -82 -22 -86 Q -5 -90 0 -108 Z"
        fill="#f6e8c6"
      />
    </svg>
  );
};

export const TitleCard: React.FC<{
  readonly at: number;
  readonly out: number;
}> = ({ at, out }) => {
  const frame = useCurrentFrame();
  const drop = interpolate(frame - at, [0, 26], [-560, 0], {
    ...clamp,
    easing: Easing.bezier(0.2, 1.3, 0.4, 1),
  });
  const leave = interpolate(frame, [out - 14, out], [0, -760], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  // Portrait: below the subtitles, in the sky over the city.
  const vertical = useVertical();
  return (
    <AbsoluteFill
      style={{ alignItems: "center", paddingTop: vertical ? 560 : 150 }}
    >
      <div
        style={{
          translate: `0px ${drop + leave}px`,
          rotate: `${Math.sin(frame / 30) * 0.6}deg`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Emblem />
        <div
          style={{
            marginTop: 6,
            backgroundColor: "#f6e8c6",
            padding: "26px 84px 32px",
            borderRadius: 10,
            boxShadow:
              "0 16px 34px rgba(5,5,20,0.55), inset 0 0 0 3px rgba(199,149,79,0.6)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 86,
              color: "#b07a2a",
              lineHeight: 1.05,
            }}
          >
            Cahaya di
          </div>
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 104,
              color: "#2e2a63",
              lineHeight: 1.1,
            }}
          >
            Langit Keempat
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ where a part of the story comes from */

export type SourceKind = "riwayat" | "quran" | "hadis";

const KINDS: Record<
  SourceKind,
  { readonly label: string; readonly color: string }
> = {
  riwayat: { label: "Riwayat", color: "#8a5a2a" },
  quran: { label: "Al-Qur'an", color: "#2f6f5a" },
  hadis: { label: "Hadis", color: "#4b3a7a" },
};

const SourceIcon: React.FC<{ readonly kind: SourceKind }> = ({ kind }) => (
  <svg width={44} height={44} viewBox="0 0 44 44">
    {kind === "riwayat" ? (
      <g>
        <rect x={6} y={10} width={32} height={24} rx={3} fill="#f6e8c6" />
        <rect x={3} y={8} width={8} height={28} rx={4} fill="#c7954f" />
        <rect x={33} y={8} width={8} height={28} rx={4} fill="#c7954f" />
        <path
          d="M 14 17 L 30 17 M 14 22 L 28 22 M 14 27 L 30 27"
          stroke="#8a5a2a"
          strokeWidth={2}
        />
      </g>
    ) : kind === "quran" ? (
      <g>
        <path d="M 22 12 L 4 8 L 4 34 L 22 38 Z" fill="#f6e8c6" />
        <path d="M 22 12 L 40 8 L 40 34 L 22 38 Z" fill="#e8d6a8" />
        <path d="M 22 12 L 22 38" stroke="#2f6f5a" strokeWidth={2} />
      </g>
    ) : (
      <g>
        <path
          d="M 6 10 L 38 10 L 38 30 L 18 30 L 10 38 L 11 30 L 6 30 Z"
          fill="#f6e8c6"
        />
        <path
          d="M 12 17 L 32 17 M 12 23 L 26 23"
          stroke="#4b3a7a"
          strokeWidth={2}
        />
      </g>
    )}
  </svg>
);

/**
 * A small paper tag in the top-left corner naming where the story being told
 * comes from: the Qur'an, a hadith, or the scholars' accounts (riwayat).
 */
export const SourceTag: React.FC<{
  readonly kind: SourceKind;
  readonly text: string;
  readonly at: number;
  readonly out: number;
}> = ({ kind, text, at, out }) => {
  const frame = useCurrentFrame();
  const vertical = useVertical();
  if (frame < at - 1 || frame > out + 16) {
    return null;
  }
  const inn = interpolate(frame - at, [0, 16], [-520, 0], {
    ...clamp,
    easing: Easing.bezier(0.2, 1.2, 0.4, 1),
  });
  const leave = interpolate(frame, [out, out + 16], [0, -520], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const k = KINDS[kind];
  return (
    <AbsoluteFill
      style={{
        alignItems: vertical ? "center" : "flex-start",
        // Portrait: under the subtitles, which sit at the top.
        paddingTop: vertical ? 590 : 46,
        paddingLeft: vertical ? 0 : 50,
      }}
    >
      <div
        style={{
          translate: `${inn + leave}px 0px`,
          rotate: "-1.2deg",
          display: "flex",
          alignItems: "center",
          gap: 14,
          backgroundColor: "#fbf3df",
          borderRadius: 8,
          padding: "10px 24px 10px 14px",
          boxShadow:
            "0 10px 22px rgba(5,5,20,0.45), inset 0 0 0 2px rgba(255,255,255,0.6)",
          borderLeft: `10px solid ${k.color}`,
        }}
      >
        <SourceIcon kind={kind} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 26,
              color: k.color,
              lineHeight: 1.1,
            }}
          >
            {k.label}
          </div>
          <div
            style={{
              fontFamily: textFont,
              fontWeight: 700,
              fontSize: 24,
              color: "#4a3018",
              lineHeight: 1.2,
            }}
          >
            {text}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ closing verse */

export const Verse: React.FC<{ readonly at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const vertical = useVertical();
  const o = interpolate(frame - at, [0, 24], [0, 1], clamp);
  const y = interpolate(frame - at, [0, 30], [40, 0], {
    ...clamp,
    easing: Easing.out(Easing.cubic),
  });
  const tr = interpolate(frame - at, [30, 54], [0, 1], clamp);
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", opacity: o }}
    >
      <AbsoluteFill style={{ backgroundColor: "rgba(8,8,24,0.35)" }} />
      <div
        style={{
          translate: `0px ${y}px`,
          width: vertical ? 940 : 1240,
          backgroundColor: "#f8ecd0",
          borderRadius: 12,
          padding: vertical ? "50px 56px 46px" : "54px 90px 50px",
          boxShadow:
            "0 20px 44px rgba(5,5,20,0.6), inset 0 0 0 3px rgba(199,149,79,0.55)",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: arabicFont,
            fontSize: 78,
            lineHeight: 1.6,
            color: "#2e2a63",
            direction: "rtl",
          }}
        >
          وَرَفَعْنَاهُ مَكَانًا عَلِيًّا
        </div>
        <div
          style={{
            opacity: tr,
            marginTop: 14,
            fontFamily: verseFont,
            fontStyle: "italic",
            fontWeight: 500,
            fontSize: 50,
            lineHeight: 1.45,
            color: "#3a2616",
          }}
        >
          “Dan Kami angkat dia ke tempat yang tinggi.”
        </div>
        <div
          style={{
            opacity: tr,
            marginTop: 26,
            fontFamily: verseFont,
            fontWeight: 600,
            fontSize: 36,
            color: "#8a5a2a",
            letterSpacing: 1,
          }}
        >
          QS. Maryam [19]: 57
        </div>
      </div>
    </AbsoluteFill>
  );
};
