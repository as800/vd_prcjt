import React from "react";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { useVideoConfig } from "remotion";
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
    <TransitionSeries name="Scenes">
      <TransitionSeries.Sequence name="Judul" durationInFrames={5 * fps}>
        <TitleScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Nemesis" durationInFrames={8 * fps}>
        <NemesisScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Ajax di Troya" durationInFrames={8 * fps}>
        <AjaxScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Kuil Athena" durationInFrames={9 * fps}>
        <TempleScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Badai" durationInFrames={9 * fps}>
        <StormScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Batu karang" durationInFrames={9 * fps}>
        <RockScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Trisula Poseidon" durationInFrames={8 * fps}>
        <TridentScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 15 })} />
      <TransitionSeries.Sequence name="Pesan moral" durationInFrames={7 * fps}>
        <MoralScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
