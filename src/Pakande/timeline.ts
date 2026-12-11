import { Easing } from "remotion";
import data from "./audio-data.json";

export const FPS = 30;

const durations = data.durations as Record<string, number>;
export const envelopes = data.envelopes as Record<string, number[]>;

/** Length of an audio file in frames. */
export const len = (id: string) => Math.ceil((durations[id] ?? 0) * FPS);

/*
 * Every cue of the story, in frames. Voice lines follow each other with small gaps,
 * so the whole film retimes itself when the audio is regenerated.
 */
const n00 = 18;
const n01 = n00 + len("n00_judul") + 4;
const d01 = n01 + len("n01_kampung") + 8;
const d02 = d01 + len("d01_ibu") + 4;
const d03 = d02 + len("d02_becce") + 6;
const n02 = d03 + len("d03_baco") + 8;
const d04a = n02 + len("n02_tidak") + 18;
const wind = d04a + 50;
const n03 = d04a + len("d04a_hitung") + 10;
const d04b = n03 + len("n03_angin") + 12;
const eyes = d04b + 30;
const emerge = d04b + len("d04b_hitung") - 12;
const d05 = emerge + 70;
const turn = d05 + len("d05_nenek") + 4;
const d06 = turn + 14;
const run = d06 + len("d06_baco") + 2;
const door = run + 112;
const d08 = door + 36;
const vanish = d08 + len("d08_nenek") - 6;
const n04 = vanish + 64;
const end = n04 + len("n04_pesan") + 10;

export const CUE = {
  n00,
  n01,
  d01,
  d02,
  d03,
  /** kids run off to hide */
  hide: d03 + len("d03_baco") - 4,
  n02,
  d04a,
  wind,
  n03,
  /** clouds cover the moon */
  cloud: n03 + 40,
  owl: n03 + len("n03_angin") - 20,
  d04b,
  eyes,
  emerge,
  d05,
  turn,
  d06,
  run,
  door,
  shutter: door + 18,
  d08,
  vanish,
  n04,
  end,
  total: end + 120,
};

/** Every line that is spoken, with who says it and the subtitle. */
export const LINES: {
  id: string;
  at: number;
  who: "narator" | "ibu" | "becce" | "baco" | "ancu" | "nenek";
  text: string;
}[] = [
  { id: "n00_judul", at: CUE.n00, who: "narator", text: "" },
  { id: "n01_kampung", at: CUE.n01, who: "narator", text: "Di sebuah kampung Bugis, saat matahari terbenam, para orang tua selalu berpesan..." },
  { id: "d01_ibu", at: CUE.d01, who: "ibu", text: "Baco! Becce! Pulang, Nak! Sudah malam! Nanti Nenek Pakande datang!" },
  { id: "d02_becce", at: CUE.d02, who: "becce", text: "Sebentar lagi, Mak!" },
  { id: "d03_baco", at: CUE.d03, who: "baco", text: "Ayo main petak umpet! Aku yang jaga!" },
  { id: "n02_tidak", at: CUE.n02, who: "narator", text: "Tapi anak-anak tak mau mendengar." },
  { id: "d04a_hitung", at: CUE.d04a, who: "baco", text: "Satu... dua... tiga..." },
  { id: "n03_angin", at: CUE.n03, who: "narator", text: "Tiba-tiba, angin dingin berhembus. Bulan bersembunyi di balik awan..." },
  { id: "d04b_hitung", at: CUE.d04b, who: "baco", text: "Em... pat... li... ma..." },
  { id: "d05_nenek", at: CUE.d05, who: "nenek", text: "Hihihihi... sedang main apa, cucuku?" },
  { id: "d06_baco", at: CUE.d06, who: "baco", text: "Ne... Nenek... PAKANDEEE!" },
  { id: "d07_lari", at: CUE.run + 4, who: "becce", text: "LARIII!" },
  { id: "d07_jerit", at: CUE.run + 10, who: "ancu", text: "" },
  { id: "d08_nenek", at: CUE.d08, who: "nenek", text: "Hihihihi... besok malam... Nenek datang lagi..." },
  { id: "n04_pesan", at: CUE.n04, who: "narator", text: "Sejak malam itu, anak-anak di kampung itu selalu pulang sebelum magrib." },
];

/** Mouth openness for a speaker at this frame (0 when not speaking). */
export const mouth = (frame: number, ids: readonly string[]) => {
  for (const l of LINES) {
    if (!ids.includes(l.id)) continue;
    const e = envelopes[l.id];
    const i = frame - l.at;
    if (e && i >= 0 && i < e.length) return e[i];
  }
  return 0;
};

/* ------------------------------------------------------------------ motion helpers */

export const inOut = Easing.bezier(0.45, 0, 0.55, 1);
export const outQuint = Easing.bezier(0.22, 1, 0.36, 1);
export const inQuad = Easing.bezier(0.55, 0, 1, 0.45);
export const linear = (t: number) => t;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** 0 → 1 between two frames, eased. */
export const ramp = (frame: number, from: number, to: number, ease: (t: number) => number = inOut) =>
  ease(clamp01((frame - from) / Math.max(1, to - from)));

export type Key = readonly [number, ...number[]];

/** Piecewise interpolation through keyframes [frame, v0, v1, ...]. */
export const track = (frame: number, keys: readonly Key[], ease: (t: number) => number = inOut): number[] => {
  if (frame <= keys[0][0]) return keys[0].slice(1) as number[];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (frame < b[0]) {
      const t = ease((frame - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((v, k) => v + ((b[k + 1] as number) - v) * t);
    }
  }
  return keys[keys.length - 1].slice(1) as number[];
};

/** Puppets move "on twos" (15 poses a second), like stop-motion felt dolls. */
export const onTwos = (frame: number) => Math.floor(frame / 2) * 2;
