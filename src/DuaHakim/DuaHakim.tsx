import React from "react";
import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, staticFile } from "remotion";
import { PaperGrain } from "./paper";
import { TRANSITION_FRAMES } from "./plan";
import {
  IstanaScene,
  JudulScene,
  KebunScene,
  KeputusanScene,
  PenutupScene,
  PulihScene,
  PutusanScene,
  SulaimanScene,
} from "./scenes";
import { sceneTiming, TIMELINE } from "./timeline";

export type DuaHakimProps = {
  /** Background music on (true) or off (voices and sound effects only). */
  readonly musik: boolean;
};

const fadeTiming = linearTiming({ durationInFrames: TRANSITION_FRAMES });

/**
 * "Dua Hakim, Satu Kebijaksanaan": the story of Nabi Dawud, Nabi Sulaiman and
 * the ruined garden, told in layered paper cut-outs with Indonesian narration.
 * Scene lengths come from the recorded voices (see plan.ts).
 */
export const DuaHakim: React.FC<DuaHakimProps> = ({ musik }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {musik ? (
        <Audio
          name="Musik"
          src={staticFile("dua-hakim/musik.mp3")}
          volume={0.5}
        />
      ) : null}
      <TransitionSeries name="Adegan">
        <TransitionSeries.Sequence
          name="0 Judul"
          durationInFrames={sceneTiming("judul").durationInFrames}
        >
          <JudulScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          name="1 Kebun di pagi hari"
          durationInFrames={sceneTiming("kebun").durationInFrames}
        >
          <KebunScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          name="2 Pengaduan ke istana"
          durationInFrames={sceneTiming("istana").durationInFrames}
        >
          <IstanaScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          name="3 Putusan Dawud"
          durationInFrames={sceneTiming("putusan").durationInFrames}
        >
          <PutusanScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          name="4 Sulaiman angkat bicara"
          durationInFrames={sceneTiming("sulaiman").durationInFrames}
        >
          <SulaimanScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          name="5 Keputusan bersama"
          durationInFrames={sceneTiming("keputusan").durationInFrames}
        >
          <KeputusanScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          name="6 Kebun yang pulih"
          durationInFrames={sceneTiming("pulih").durationInFrames}
        >
          <PulihScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={fadeTiming}
        />
        <TransitionSeries.Sequence
          name="7 Penutup"
          durationInFrames={sceneTiming("penutup").durationInFrames}
        >
          <PenutupScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      {/* A paper rustle at every change of scene */}
      {TIMELINE.scenes.slice(1).map((s) => (
        <Audio
          key={s.id}
          name={`Kertas ${s.id}`}
          src={staticFile("dua-hakim/sfx_kertas.mp3")}
          from={s.from}
          volume={0.35}
        />
      ))}
      <PaperGrain />
    </AbsoluteFill>
  );
};
