import type { Speakers } from "../DuaHakim/overlays";
import {
  computeTimeline,
  type AudioData,
  type SceneTiming,
} from "../DuaHakim/plan";
import audioJson from "./audio-data.json";
import { SCENES } from "./plan";

export const FPS = 30;
export const DIR = "langit-keempat";
export const audioData = audioJson as unknown as AudioData;
export const TIMELINE = computeTimeline(audioData, FPS, SCENES);

export const SPEAKERS: Speakers = {
  idris: { name: "Nabi Idris", color: "#4b3a7a" },
  malaikat: { name: "Malaikat penjaga langit", color: "#2f6f73" },
};

export const sceneTiming = (id: string): SceneTiming => {
  const s = TIMELINE.scenes.find((x) => x.id === id);
  if (!s) {
    throw new Error(`Unknown scene ${id}`);
  }
  return s;
};
