/**
 * The scene plan of "Cahaya di Langit Keempat": voice lines and the silent
 * visual beats between them. Scene lengths follow the recorded voices
 * (see computeTimeline in ../DuaHakim/plan.ts).
 *
 * Kept free of value imports so a node script can use it too.
 */
import type { ScenePlan } from "../DuaHakim/plan";

export const SCENES: readonly ScenePlan[] = [
  {
    id: "judul",
    beats: [
      { mark: "buka", hold: 1.6 },
      { line: "n00_judul", gap: 3.2 },
    ],
  },
  {
    // 1. The earth at night: the city sleeps, one window still lit.
    id: "bumi",
    beats: [
      { mark: "kota", hold: 3.0 },
      { line: "n01_zaman", gap: 1.4 },
      { mark: "masuk", hold: 2.2 },
      { mark: "menulis", hold: 2.4 },
      { line: "n02_tekun", gap: 1.4 },
      { mark: "tangan", hold: 1.4 },
      { line: "n03_riwayat", gap: 2.0 },
    ],
  },
  {
    // 2. He looks up; light comes down and takes him up.
    id: "ketekunan",
    beats: [
      { mark: "buka", hold: 2.4 },
      { line: "n04_quran", gap: 0.6 },
      { mark: "cahaya", hold: 3.6 },
      { line: "i01_idris", gap: 1.6 },
      { mark: "naik", hold: 4.6 },
    ],
  },
  {
    // 3. The night journey: a light rises through the clouds and the gates.
    id: "mikraj",
    beats: [
      { mark: "langit", hold: 2.6 },
      { line: "n05_isra", gap: 1.0 },
      { line: "n06_hadis", gap: 1.0 },
      { mark: "gerbang", hold: 9.0 },
    ],
  },
  {
    // 4. The fourth heaven, a garden of light.
    id: "langit",
    beats: [
      { mark: "taman", hold: 3.4 },
      { mark: "dekat", hold: 2.4 },
      { line: "m01_malaikat", gap: 1.2 },
      { line: "n07_sambut", gap: 0.8 },
      { mark: "berpadu", hold: 5.0 },
    ],
  },
  {
    // 5. Back on earth: a child learns by the lamp.
    id: "pelajaran",
    beats: [
      { mark: "buka", hold: 2.4 },
      { line: "n08_pelajaran", gap: 0.8 },
      { mark: "huruf", hold: 5.0 },
    ],
  },
  {
    id: "penutup",
    beats: [
      { mark: "bintang", hold: 2.6 },
      { line: "n09_penutup", gap: 1.0 },
      { mark: "ayat", hold: 11.0 },
      { mark: "gelap", hold: 2.8 },
    ],
  },
];
