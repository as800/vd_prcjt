import React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Audio } from "@remotion/media";
import { staticFile, useVideoConfig } from "remotion";
import {
  AjaxScene,
  MoralScene,
  NemesisScene,
  RockScene,
  StormScene,
  TempleScene,
  TitleScene,
  TridentScene,
} from "./scenes";

export const NemesisAjax: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <>
      <Audio
        name="Musik lira"
        src={staticFile("audio/music_lyre.mp3")}
        volume={0.22}
      />
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Judul" durationInFrames={5 * fps}>
          <TitleScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Nemesis" durationInFrames={10 * fps}>
          <NemesisScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Ajax di Troya"
          durationInFrames={11 * fps}
        >
          <AjaxScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Kuil Athena"
          durationInFrames={12.5 * fps}
        >
          <TempleScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence name="Badai" durationInFrames={10 * fps}>
          <StormScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Batu karang"
          durationInFrames={10.5 * fps}
        >
          <RockScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Trisula Poseidon"
          durationInFrames={12 * fps}
        >
          <TridentScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition
          presentation={fade()}
          timing={linearTiming({ durationInFrames: 15 })}
        />
        <TransitionSeries.Sequence
          name="Pesan moral"
          durationInFrames={7 * fps}
        >
          <MoralScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </>
  );
};
