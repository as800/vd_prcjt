import React from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ExercisePanel } from "./ExercisePanel";
import { bodyFont, headFont } from "./fonts";

const MUSCLES: readonly { label: string; color: string }[] = [
  { label: "DADA", color: "#FF5A5F" },
  { label: "TRISEP", color: "#FFB020" },
  { label: "BISEP", color: "#3DDC97" },
  { label: "LENGAN BAWAH", color: "#4DA3FF" },
];

const IntroTitleInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      <Interactive.Div
        name="Judul"
        style={{
          fontFamily: headFont,
          fontWeight: 800,
          fontSize: 190,
          lineHeight: 0.9,
          letterSpacing: 6,
          color: "#FFFFFF",
          opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [0, 0.8 * fps], [0.86, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        PUSH-UP
      </Interactive.Div>
      <Interactive.Div
        name="Subjudul"
        style={{
          fontFamily: bodyFont,
          fontWeight: 600,
          fontSize: 46,
          color: "#CBD5E1",
          marginTop: 18,
          opacity: interpolate(frame, [0.25 * fps, 0.7 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        4 variasi untuk 4 target otot
      </Interactive.Div>
      <div style={{ display: "flex", gap: 22, marginTop: 44 }}>
        {MUSCLES.map((m, i) => (
          <div
            key={m.label}
            style={{
              fontFamily: headFont,
              fontWeight: 800,
              fontSize: 40,
              letterSpacing: 2,
              color: "#0B0F17",
              backgroundColor: m.color,
              padding: "10px 28px",
              borderRadius: 999,
              opacity: interpolate(
                frame,
                [(0.45 + i * 0.12) * fps, (0.75 + i * 0.12) * fps],
                [0, 1],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                },
              ),
              translate: interpolate(
                frame,
                [(0.45 + i * 0.12) * fps, (0.85 + i * 0.12) * fps],
                ["0px 30px", "0px 0px"],
                {
                  easing: Easing.bezier(0.16, 1, 0.3, 1),
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                },
              ),
            }}
          >
            {m.label}
          </div>
        ))}
      </div>
    </>
  );
};

const IntroTitle = Interactive.create({
  Component: IntroTitleInner,
  layout: "absolute-fill",
  schema: { ...Interactive.backgroundSchema },
});

const OutroInner: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "56px 90px",
          borderRadius: 36,
          backgroundColor: "#121826",
          border: "2px solid rgba(255,255,255,0.14)",
          scale: interpolate(frame, [0, 0.6 * fps], [0.9, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <Interactive.Div
          name="Judul saran"
          style={{
            fontFamily: bodyFont,
            fontWeight: 700,
            fontSize: 30,
            letterSpacing: 5,
            color: "#94A3B8",
          }}
        >
          SARAN LATIHAN
        </Interactive.Div>
        <Interactive.Div
          name="Set dan repetisi"
          style={{
            fontFamily: headFont,
            fontWeight: 800,
            fontSize: 120,
            lineHeight: 1,
            color: "#FFFFFF",
            marginTop: 12,
          }}
        >
          3 SET × 8–12 REP
        </Interactive.Div>
        <Interactive.Div
          name="Istirahat"
          style={{
            fontFamily: bodyFont,
            fontWeight: 600,
            fontSize: 44,
            color: "#E2E8F0",
            marginTop: 18,
          }}
        >
          Istirahat 60–90 detik antar set
        </Interactive.Div>
        <Interactive.Div
          name="Catatan pemula"
          style={{
            fontFamily: bodyFont,
            fontWeight: 500,
            fontSize: 34,
            color: "#94A3B8",
            marginTop: 14,
          }}
        >
          Terlalu berat? Lakukan dengan lutut di lantai.
        </Interactive.Div>
      </div>
    </>
  );
};

const Outro = Interactive.create({
  Component: OutroInner,
  layout: "absolute-fill",
  schema: { ...Interactive.backgroundSchema },
});

export const PushupVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#090D14" }}>
      <ExercisePanel
        name="Panel dada"
        variant="chest"
        number="01"
        muscle="DADA"
        exercise="Wide Push-Up · tangan lebar"
        handLabel="LEBAR"
        cue1="Tangan ±1,5× lebar bahu, jari sedikit menghadap keluar"
        cue2="Siku membuka ±45°, turunkan dada hingga hampir menyentuh lantai"
        accent="#FF5A5F"
        repStart={90}
        reps={9}
        style={{
          left: 10,
          top: 10,
          opacity: interpolate(frame, [1.6 * fps, 2.2 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [1.6 * fps, 2.4 * fps], [0.92, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <ExercisePanel
        name="Panel trisep"
        variant="triceps"
        number="02"
        muscle="TRISEP"
        exercise="Diamond Push-Up · tangan berlian"
        handLabel="RAPAT · BERLIAN"
        cue1="Ibu jari & telunjuk membentuk berlian di bawah dada"
        cue2="Siku tetap rapat ke badan dan mengarah ke belakang"
        accent="#FFB020"
        repStart={90}
        reps={9}
        style={{
          left: 970,
          top: 10,
          opacity: interpolate(frame, [1.7 * fps, 2.3 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [1.7 * fps, 2.5 * fps], [0.92, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <ExercisePanel
        name="Panel bisep"
        variant="biceps"
        number="03"
        muscle="BISEP"
        exercise="Reverse-Grip Push-Up · tangan terbalik"
        handLabel="TERBALIK"
        cue1="Putar telapak sehingga jari menghadap ke arah kaki"
        cue2="Tangan sejajar pinggang, siku menempel ke badan"
        accent="#3DDC97"
        repStart={90}
        reps={9}
        style={{
          left: 10,
          top: 550,
          opacity: interpolate(frame, [1.8 * fps, 2.4 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [1.8 * fps, 2.6 * fps], [0.92, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <ExercisePanel
        name="Panel lengan bawah"
        variant="forearm"
        number="04"
        muscle="LENGAN BAWAH"
        exercise="Fingertip Push-Up · ujung jari"
        handLabel="UJUNG JARI"
        cue1="Bertumpu pada kelima ujung jari, telapak terangkat"
        cue2="Jari tetap kokoh; pemula mulai dari posisi lutut"
        accent="#4DA3FF"
        repStart={90}
        reps={9}
        style={{
          left: 970,
          top: 550,
          opacity: interpolate(frame, [1.9 * fps, 2.5 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [1.9 * fps, 2.7 * fps], [0.92, 1], {
            easing: Easing.bezier(0.16, 1, 0.3, 1),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <IntroTitle
        name="Intro"
        durationInFrames={2.6 * fps}
        style={{
          backgroundColor: "#090D14",
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "column",
          opacity: interpolate(frame, [1.7 * fps, 2.6 * fps], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
      <Outro
        name="Saran latihan"
        from={30 * fps}
        durationInFrames={3 * fps}
        style={{
          backgroundColor: "rgba(9,13,20,0.84)",
          justifyContent: "center",
          alignItems: "center",
          opacity: interpolate(frame, [30 * fps, 30.5 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
    </AbsoluteFill>
  );
};
