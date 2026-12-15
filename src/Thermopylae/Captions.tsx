import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { CaptionTrack, type Phrase } from "../Prometheus/Captions";
import data from "./audio-data.json";

export { EndTitle, TitleBanner, ToBeContinued } from "../Prometheus/Captions";

export type LineId = keyof typeof data.lines;

/** Duration of a generated audio file in seconds. */
export const audioSeconds = (name: keyof typeof data.durations) => data.durations[name];

/** When a word of a line starts (seconds into the line), to time the picture to the voice. */
export const wordAt = (line: LineId, word: string) => {
  const words = (data.lines[line] as Phrase[]).flatMap((p) => p.words);
  const w = words.find((x) => x.t.replace(/[^\p{L}\p{N}-]/gu, "") === word);
  if (!w) throw new Error(`"${word}" is not in ${line}`);
  return w.s;
};

/** One narration line: the voice and its word-by-word captions. */
export const Narration: React.FC<{
  readonly line: LineId;
  readonly from: number;
  readonly captions?: boolean;
}> = ({ line, from, captions = true }) => (
  <Sequence from={from} name={`Narasi ${line}`} layout="none">
    <Audio name={`Suara ${line}`} src={staticFile(`audio/thermopylae/${line}.mp3`)} />
    {captions ? (
      <AbsoluteFill>
        <CaptionTrack phrases={data.lines[line] as Phrase[]} />
      </AbsoluteFill>
    ) : null}
  </Sequence>
);

export const Sfx: React.FC<{
  readonly name: string;
  readonly from?: number;
  readonly volume?: number;
  readonly loop?: boolean;
  /** Start this many frames into the file. */
  readonly startAt?: number;
}> = ({ name, from = 0, volume = 1, loop = false, startAt }) => (
  <Audio
    name={name}
    src={staticFile(`audio/thermopylae/${name}.mp3`)}
    from={from}
    volume={volume}
    loop={loop}
    trimBefore={startAt}
  />
);
