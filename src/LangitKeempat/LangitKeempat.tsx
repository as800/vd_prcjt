import React from "react";
import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, staticFile } from "remotion";
import { PaperGrain } from "../DuaHakim/paper";
import { TRANSITION_FRAMES } from "../DuaHakim/plan";
import {
  BumiScene,
  JudulScene,
  KetekunanScene,
  LangitScene,
  MikrajScene,
  PelajaranScene,
  PenutupScene,
} from "./scenes";
import { DIR, sceneTiming, TIMELINE } from "./timeline";

export type LangitKeempatProps = {
  /** Background music on (true) or off (voices and sound effects only). */
  readonly musik: boolean;
};

const fadeTiming = linearTiming({ durationInFrames: TRANSITION_FRAMES });

const SCENES: readonly (readonly [string, string, React.FC])[] = [
  ["judul", "0 Judul", JudulScene],
  ["bumi", "1 Bumi di waktu malam", BumiScene],
  ["ketekunan", "2 Ketekunan yang diingat Allah", KetekunanScene],
  ["mikraj", "3 Malam Isra' Mi'raj", MikrajScene],
  ["langit", "4 Pertemuan di langit keempat", LangitScene],
  ["pelajaran", "5 Pelajaran dari kesabaran", PelajaranScene],
  ["penutup", "6 Penutup", PenutupScene],
];

/**
 * "Cahaya di Langit Keempat": Nabi Idris, the patient scribe, raised to a
 * high place, and met by Nabi Muhammad ﷺ in the fourth heaven on the night of
 * Isra' Mi'raj. Layered paper cut-outs, Indonesian narration. The prophets
 * are never given a face: Idris is a silhouette edged with light, and Nabi
 * Muhammad ﷺ is shown only as light.
 */
export const LangitKeempat: React.FC<LangitKeempatProps> = ({ musik }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {musik ? (
        <Audio name="Musik" src={staticFile(`${DIR}/musik.mp3`)} volume={0.5} />
      ) : null}
      <TransitionSeries name="Adegan">
        {SCENES.flatMap(([id, name, Scene], i) => {
          const seq = (
            <TransitionSeries.Sequence
              key={id}
              name={name}
              durationInFrames={sceneTiming(id).durationInFrames}
            >
              <Scene />
            </TransitionSeries.Sequence>
          );
          return i === 0
            ? [seq]
            : [
                <TransitionSeries.Transition
                  key={`${id}-fade`}
                  presentation={fade()}
                  timing={fadeTiming}
                />,
                seq,
              ];
        })}
      </TransitionSeries>
      {/* A paper rustle at every change of scene */}
      {TIMELINE.scenes.slice(1).map((s) => (
        <Audio
          key={s.id}
          name={`Kertas ${s.id}`}
          src={staticFile("dua-hakim/sfx_kertas.mp3")}
          from={s.from}
          volume={0.3}
        />
      ))}
      <PaperGrain />
    </AbsoluteFill>
  );
};
