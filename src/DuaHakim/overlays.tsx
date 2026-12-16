import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Goat, GOAT_COLORS, Grapes, HAMID, Person, YUSUF } from "./characters";
import {
  PaperDefs,
  arabicFont,
  clamp,
  textFont,
  titleFont,
  useVertical,
  verseFont,
} from "./paper";
import type { AudioData, SceneTiming } from "./plan";
import { audioData } from "./timeline";
import { LUSH, VineRow } from "./scenery";

/* ================================================================ voices + subtitles */

const SPEAKERS: Speakers = {
  dawud: { name: "Nabi Dawud", color: "#4b3a7a" },
  sulaiman: { name: "Nabi Sulaiman", color: "#2f6f73" },
  hamid: { name: "Pak Hamid", color: "#8a6232" },
  yusuf: { name: "Pak Yusuf", color: "#36668f" },
};

export type Speakers = Record<
  string,
  { readonly name: string; readonly color: string }
>;

/** The scene's voice lines on the timeline, with their subtitles. */
export const Voices: React.FC<{
  readonly scene: SceneTiming;
  readonly noSubtitles?: readonly string[];
  /** Another film's recorded lines, their folder in public/, and its cast. */
  readonly audio?: AudioData;
  readonly dir?: string;
  readonly speakers?: Speakers;
}> = ({
  scene,
  noSubtitles = [],
  audio = audioData,
  dir = "dua-hakim",
  speakers = SPEAKERS,
}) => (
  <>
    {scene.lines.map((l) => (
      <Audio
        key={l.id}
        name={l.id}
        from={l.from}
        durationInFrames={l.dur + 6}
        src={staticFile(`${dir}/${l.id}.mp3`)}
      />
    ))}
    <Subtitles
      scene={scene}
      skip={noSubtitles}
      audio={audio}
      speakers={speakers}
    />
  </>
);

const Subtitles: React.FC<{
  readonly scene: SceneTiming;
  readonly skip: readonly string[];
  readonly audio: AudioData;
  readonly speakers: Speakers;
}> = ({ scene, skip, audio, speakers }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  const line = scene.lines.find(
    (l) =>
      !skip.includes(l.id) &&
      frame >= l.from &&
      frame < l.from + audio[l.id].speech * fps + 8,
  );
  if (!line) {
    return null;
  }
  const data = audio[line.id];
  const t = (frame - line.from) / fps;
  const seg =
    [...data.segs].reverse().find((s) => s.t0 <= t + 0.05) ?? data.segs[0];
  const end = line.from + data.speech * fps + 8;
  const opacity = interpolate(
    frame,
    [line.from, line.from + 5, end - 5, end],
    [0, 1, 1, 0],
    clamp,
  );
  const speaker = speakers[data.who];
  return (
    <AbsoluteFill
      style={{
        justifyContent: vertical ? "flex-start" : "flex-end",
        alignItems: "center",
        paddingBottom: 46,
        paddingTop: vertical ? 330 : 0,
        opacity,
      }}
    >
      <div
        style={{
          position: "relative",
          maxWidth: vertical ? 960 : 1480,
          backgroundColor: "#fbf3df",
          padding: speaker ? "26px 46px 20px" : "20px 46px",
          borderRadius: 8,
          boxShadow:
            "0 10px 22px rgba(40,20,0,0.35), inset 0 0 0 2px rgba(255,255,255,0.6)",
          rotate: "-0.4deg",
          translate: interpolate(
            frame,
            [line.from, line.from + 8],
            ["0px 18px", "0px 0px"],
            {
              ...clamp,
              easing: Easing.out(Easing.cubic),
            },
          ),
        }}
      >
        {speaker ? (
          <div
            style={{
              position: "absolute",
              top: -24,
              left: 30,
              backgroundColor: speaker.color,
              color: "#fff8e8",
              fontFamily: titleFont,
              fontWeight: 600,
              fontSize: 28,
              padding: "3px 18px 5px",
              borderRadius: 6,
              rotate: "-2deg",
              boxShadow: "0 5px 10px rgba(30,15,0,0.35)",
            }}
          >
            {speaker.name}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: `${textFont}, ${arabicFont}`,
            fontWeight: 800,
            fontSize: vertical ? 46 : 42,
            lineHeight: 1.28,
            color: "#3a2616",
            textAlign: "center",
            fontStyle: speaker ? "normal" : "normal",
          }}
        >
          {seg.text}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ title card */

const Scales: React.FC = () => (
  <svg
    width={200}
    height={150}
    viewBox="-100 -20 200 150"
    style={{ overflow: "visible" }}
  >
    <defs>
      <filter id="scaleShadow" x="-20%" y="-20%" width="140%" height="160%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4" />
        <feOffset dx="3" dy="6" result="o" />
        <feColorMatrix
          in="o"
          type="matrix"
          values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.02  0 0 0 0.4 0"
          result="s"
        />
        <feMerge>
          <feMergeNode in="s" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <g filter="url(#scaleShadow)" fill="#c7954f">
      <rect x={-5} y={0} width={10} height={110} rx={4} />
      <rect x={-40} y={108} width={80} height={14} rx={6} />
      <rect x={-86} y={10} width={172} height={9} rx={4} />
      <circle cx={0} cy={6} r={11} />
      <path
        d="M -78 18 L -98 70 M -78 18 L -58 70 M 78 18 L 58 70 M 78 18 L 98 70"
        stroke="#a67a3c"
        strokeWidth={3}
      />
      <path d="M -104 70 Q -78 98 -52 70 Z" />
      <path d="M 52 70 Q 78 98 104 70 Z" />
    </g>
  </svg>
);

export const TitleCard: React.FC<{
  readonly at: number;
  readonly out: number;
}> = ({ at, out }) => {
  const frame = useCurrentFrame();
  const vertical = useVertical();
  const drop = interpolate(frame - at, [0, 26], [-520, 0], {
    ...clamp,
    easing: Easing.bezier(0.2, 1.3, 0.4, 1),
  });
  const leave = interpolate(frame, [out - 14, out], [0, -700], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  return (
    <AbsoluteFill
      style={{ alignItems: "center", paddingTop: vertical ? 470 : 120 }}
    >
      <div
        style={{
          translate: `0px ${drop + leave}px`,
          scale: vertical ? "0.86" : undefined,
          rotate: `${Math.sin(frame / 30) * 0.6}deg`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <Scales />
        <div
          style={{
            marginTop: 10,
            backgroundColor: "#f6e8c6",
            padding: "26px 80px 32px",
            borderRadius: 10,
            boxShadow:
              "0 16px 30px rgba(40,20,0,0.4), inset 0 0 0 3px rgba(199,149,79,0.6)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 104,
              color: "#7a4a22",
              lineHeight: 1.05,
            }}
          >
            Dua Hakim,
          </div>
          <div
            style={{
              fontFamily: titleFont,
              fontWeight: 700,
              fontSize: 84,
              color: "#3f6f5a",
              lineHeight: 1.1,
            }}
          >
            Satu Kebijaksanaan
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ================================================================ Sulaiman's idea, as four paper cards */

const Card: React.FC<{
  readonly at: number;
  readonly index: number;
  readonly label: string;
  readonly children: React.ReactNode;
}> = ({ at, index, label, children }) => {
  const frame = useCurrentFrame();
  const pop = interpolate(frame - at, [0, 16], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.3, 1.5, 0.5, 1),
  });
  const tilt = [-2.5, 1.5, -1.2, 2.2][index];
  return (
    <div
      style={{
        width: 380,
        opacity: frame < at ? 0 : 1,
        scale: `${pop}`,
        rotate: `${tilt + Math.sin(frame / 40 + index) * 0.5}deg`,
        backgroundColor: "#fbf3df",
        borderRadius: 10,
        padding: 12,
        boxShadow: "0 14px 26px rgba(30,15,0,0.45)",
      }}
    >
      <div
        style={{
          position: "relative",
          width: 356,
          height: 250,
          borderRadius: 6,
          overflow: "hidden",
          backgroundColor: "#cfe4dc",
        }}
      >
        <svg
          width={356}
          height={250}
          viewBox="0 0 356 250"
          style={{ position: "absolute" }}
        >
          <PaperDefs />
          <rect x={0} y={0} width={356} height={250} fill="#cfe4dc" />
          <path
            d="M 0 190 Q 178 170 356 186 L 356 250 L 0 250 Z"
            fill="#a9bd78"
            filter="url(#lift1)"
          />
          {children}
        </svg>
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: "#c7954f",
            color: "#fff8e8",
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: 26,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            boxShadow: "0 3px 6px rgba(0,0,0,0.3)",
          }}
        >
          {index + 1}
        </div>
      </div>
      <div
        style={{
          fontFamily: textFont,
          fontWeight: 800,
          fontSize: 27,
          lineHeight: 1.2,
          color: "#4a3018",
          textAlign: "center",
          padding: "10px 4px 4px",
          height: 72,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {label}
      </div>
    </div>
  );
};

const Arrow: React.FC<{ readonly at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame - at, [0, 10], [0, 1], clamp);
  return (
    <svg
      width={44}
      height={60}
      viewBox="0 0 44 60"
      style={{ opacity: o, marginTop: -84 }}
    >
      <path
        d="M 2 22 L 24 22 L 24 8 L 42 30 L 24 52 L 24 38 L 2 38 Z"
        fill="#f6e8c6"
        stroke="#c7954f"
        strokeWidth={3}
      />
    </svg>
  );
};

/** Four cards, one for each sentence of Sulaiman's proposal. */
export const IdeaCards: React.FC<{
  readonly starts: readonly number[];
  readonly out: number;
}> = ({ starts, out }) => {
  const frame = useCurrentFrame();
  const leave = interpolate(frame, [out, out + 16], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const dim = interpolate(
    frame,
    [starts[0] - 10, starts[0] + 6, out, out + 16],
    [0, 0.42, 0.42, 0],
    clamp,
  );
  const walk = frame / 7;
  const vertical = useVertical();
  const arrow = (at: number) => (vertical ? null : <Arrow at={at} />);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: `rgba(25,16,30,${dim})` }} />
      <AbsoluteFill
        style={{ alignItems: "center", paddingTop: vertical ? 700 : 130 }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            flexWrap: vertical ? "wrap" : "nowrap",
            justifyContent: "center",
            width: vertical ? 860 : undefined,
            rowGap: 34,
            alignItems: "center",
            gap: vertical ? 34 : 14,
            opacity: 1 - leave,
            translate: `0px ${leave * -80}px`,
            scale: vertical ? "1.12" : undefined,
          }}
        >
          <Card at={starts[0]} index={0} label="Kambing dititipkan sementara">
            <Goat x={70} y={205} s={0.42} walk={walk} seed={1} />
            <Goat
              x={150}
              y={212}
              s={0.38}
              walk={walk + 0.5}
              color={GOAT_COLORS[1][0]}
              patch={GOAT_COLORS[1][1]}
              seed={2}
            />
            <Person
              x={280}
              y={225}
              scale={0.5}
              pal={HAMID}
              flip
              mood="happy"
              seed={3}
            />
          </Card>
          {arrow(starts[1])}
          <Card
            at={starts[1]}
            index={1}
            label="Susu & anak kambing untuk Pak Hamid"
          >
            <Person
              x={110}
              y={225}
              scale={0.5}
              pal={HAMID}
              mood="happy"
              holding="pail"
              armFront={40}
              seed={4}
            />
            <Goat
              x={250}
              y={212}
              s={0.4}
              graze={0.8}
              color={GOAT_COLORS[2][0]}
              patch={GOAT_COLORS[2][1]}
              seed={5}
              flip
            />
            <Goat x={190} y={222} s={0.24} kid seed={6} />
            <Goat x={305} y={226} s={0.22} kid color="#c69a6a" seed={7} flip />
          </Card>
          {arrow(starts[2])}
          <Card at={starts[2]} index={2} label="Pak Yusuf merawat kebun">
            <VineRow
              x0={140}
              x1={600}
              y={200}
              s={0.5}
              st={{ ...LUSH, fruit: 0.4 }}
              seed={21}
            />
            <Person
              x={110}
              y={225}
              scale={0.5}
              pal={YUSUF}
              headwear="keffiyeh"
              beard="short"
              holding="can"
              armFront={55}
              seed={8}
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <circle
                key={i}
                cx={150 + i * 6}
                cy={178 + ((frame * 3 + i * 9) % 40)}
                r={3}
                fill="#6fb6e0"
              />
            ))}
          </Card>
          {arrow(starts[3])}
          <Card at={starts[3]} index={3} label="Kambing kembali ke pemiliknya">
            <Grapes x={330} y={40} s={0.9} />
            <Goat
              x={80}
              y={208}
              s={0.4}
              walk={walk}
              color={GOAT_COLORS[4][0]}
              patch={GOAT_COLORS[4][1]}
              seed={9}
            />
            <Goat x={160} y={214} s={0.38} walk={walk + 0.5} seed={10} />
            <Person
              x={280}
              y={225}
              scale={0.5}
              pal={YUSUF}
              headwear="keffiyeh"
              beard="short"
              flip
              mood="happy"
              armFront={35}
              seed={11}
            />
          </Card>
        </div>
      </AbsoluteFill>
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
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", opacity: o }}
    >
      <AbsoluteFill style={{ backgroundColor: "rgba(30,18,30,0.35)" }} />
      <div
        style={{
          translate: `0px ${y}px`,
          width: vertical ? 940 : 1320,
          backgroundColor: "#f8ecd0",
          borderRadius: 12,
          padding: vertical ? "56px 60px 50px" : "60px 90px 54px",
          boxShadow:
            "0 20px 40px rgba(20,10,0,0.5), inset 0 0 0 3px rgba(199,149,79,0.55)",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontFamily: verseFont,
            fontStyle: "italic",
            fontWeight: 500,
            fontSize: 50,
            lineHeight: 1.45,
            color: "#3a2616",
          }}
        >
          “Dan Kami telah memberikan pemahaman kepada Sulaiman tentang hukum
          itu; dan kepada masing-masing Kami berikan hikmah dan ilmu.”
        </div>
        <div
          style={{
            marginTop: 30,
            fontFamily: verseFont,
            fontWeight: 600,
            fontSize: 36,
            color: "#8a5a2a",
            letterSpacing: 1,
          }}
        >
          QS. Al-Anbiya&apos; [21]: 79
        </div>
      </div>
    </AbsoluteFill>
  );
};
