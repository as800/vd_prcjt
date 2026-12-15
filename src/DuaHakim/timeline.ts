import audioJson from "./audio-data.json";
import { computeTimeline, type AudioData, type SceneTiming } from "./plan";

export const FPS = 30;
export const audioData = audioJson as unknown as AudioData;
export const TIMELINE = computeTimeline(audioData, FPS);

export const sceneTiming = (id: string): SceneTiming => {
  const s = TIMELINE.scenes.find((x) => x.id === id);
  if (!s) {
    throw new Error(`Unknown scene ${id}`);
  }
  return s;
};
