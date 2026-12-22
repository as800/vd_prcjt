import short from "./timeline-short.json";
import long from "./timeline.json";

export type Caption = { start: number; end: number; who: string; text: string };

export type Timeline = {
  fps: number;
  duration: number;
  frames: number;
  cues: Record<string, [number, number]>;
  captions: Caption[];
  envelopes: Record<string, number[]>;
};

/** Both cuts are written by scripts/make_hijrah_audio.py. */
export const TIMELINES = { panjang: long, short } as unknown as Record<"panjang" | "short", Timeline>;
export type Cut = keyof typeof TIMELINES;

let TL: Timeline = TIMELINES.panjang;
/** Selects the cut that at(), end() and voice() read. The world calls this before every frame. */
export const activate = (cut: Cut) => {
  TL = TIMELINES[cut];
};

/** Start and end (seconds) of a beat, a spoken line or a page turn, by its id in make_hijrah_audio.py. */
export const at = (id: string) => TL.cues[id][0];
export const end = (id: string) => TL.cues[id][1];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ramp = (t: number, a: number, b: number) =>
  clamp01((t - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const ease = (t: number, a: number, b: number) => smooth(ramp(t, a, b));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const outBack = (x: number, s = 1.35) =>
  1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;

/** Loudness (0..1) of a spoken line at time t: drives nodding and the open mouth. */
export const voice = (t: number, id: string) => {
  const env = TL.envelopes[id];
  const i = Math.floor((t - at(id)) * TL.fps);
  return i >= 0 && i < env.length ? env[i] : 0;
};
