import { definePopupBook, type PopupPage, type Pose, type Room } from "../buku/PopupBook";
import type { TextBox, Timing } from "../buku/types";
import envelopes from "./envelopes.json";
import {
  Cover,
  EndGround,
  EndPops,
  S1Ground,
  S1Pops,
  S2Ground,
  S2Pops,
  S3Ground,
  S3Pops,
  S4Ground,
  S4Pops,
  S5Ground,
  S5Pops,
  S6Ground,
  S6Pops,
  S7Ground,
  S7Pops,
} from "./scenes";
import timings from "./timings.json";

/*
 * "Gigo Sakit Gigi": a pop-up book for small children. Timo the monkey and Nila the hippo are
 * frightened by a big crocodile, but he only has a toothache, and they help him.
 *
 * The page texts are read aloud word for word: keep them in sync with scripts/make_gigo_audio.py.
 */

const DAY: Room = { wall: ["#f9e2b8", "#eab183"], table: "#fff4e4" };
const EVENING: Room = { wall: ["#8f86c4", "#d59a9a"], table: "#c9b3d6", dim: "#eae4fb" };

/** The usual view: low over the table, so whatever stands on the page rises towards you. */
const view = (yaw: number, zoom: number, more: Partial<Pose> = {}): Pose => ({
  pitch: 58,
  yaw,
  zoom,
  fx: 800,
  fy: 470,
  sy: 646,
  ...more,
});

/** The two text labels at the front edge of a spread, split at word `k`. */
const labels = (k: number): (TextBox & { readonly h: number })[] => [
  { x: 76, y: 730, w: 664, h: 100, from: 0, to: k, size: 32 },
  { x: 868, y: 730, w: 664, h: 100, from: k, size: 32 },
];

const pages: readonly PopupPage[] = [
  {
    id: "cover",
    text: "Gigo Sakit\nGigi",
    boxes: [{ x: 40, y: 50, w: 700, title: true, size: 112, align: "center" }],
    Ground: null,
    Pops: null,
    from: { pitch: 44, yaw: -7, zoom: 1.12, fx: 1200, fy: 450, sy: 560 },
    to: { pitch: 50, yaw: -3, zoom: 1.2, fx: 1200, fy: 450, sy: 560 },
    room: DAY,
  },
  {
    id: "s1",
    text: "Di tepi sungai, tinggallah Timo, monyet kecil yang lincah. Hap! Hap! Hap! Timo melompat dari pohon ke pohon.",
    boxes: labels(9),
    Ground: S1Ground,
    Pops: S1Pops,
    from: view(-5, 0.95),
    to: view(4, 1),
    room: DAY,
    ambience: { src: "sfx_hutan", volume: 0.5 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_hap", at: 9, volume: 0.6 },
      { src: "sfx_hap", at: 10, volume: 0.6 },
      { src: "sfx_hap", at: 11, volume: 0.6 },
      { src: "sfx_hap", at: 13, volume: 0.45 },
      { src: "sfx_hap", at: 15, volume: 0.45 },
    ],
  },
  {
    id: "s2",
    text: "Di sungai, ada Nila, kuda nil yang suka berendam. Blubuk, blubuk, blubuk! “Ayo main air, Timo!” ajak Nila.",
    boxes: labels(9),
    Ground: S2Ground,
    Pops: S2Pops,
    from: view(5, 0.96),
    to: view(-4, 1.01, { fx: 830 }),
    room: DAY,
    ambience: { src: "sfx_hutan", volume: 0.5 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_blubuk", at: 9, volume: 0.8 },
      { src: "sfx_blubuk", at: 10, volume: 0.8 },
      { src: "sfx_blubuk", at: 11, volume: 0.8 },
    ],
  },
  {
    id: "s3",
    text: "Tiba-tiba, air sungai bergoyang. Muncullah seekor buaya besar! “Aaaaa!” Mulutnya terbuka lebar sekali. Timo kaget dan bersembunyi.",
    boxes: labels(8),
    Ground: S3Ground,
    Pops: S3Pops,
    from: view(-5, 0.96),
    to: view(3, 1.02, { fx: 830, pitch: 60 }),
    room: DAY,
    ambience: { src: "sfx_hutan", volume: 0.4 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_blubuk", at: 1, volume: 0.5 },
      { src: "sfx_blubuk", at: 2, offset: 8, volume: 0.55 },
      { src: "sfx_blubuk", at: 3, offset: 6, volume: 0.6 },
      { src: "sfx_muncul", at: 4, offset: -6, volume: 0.8 },
      { src: "sfx_hap", at: 13, volume: 0.45 },
    ],
    shake: (f, cue) => {
      const u = f - cue(8);
      const rise = f - cue(4);
      return (u > 0 && u < 40 ? 6 * (1 - u / 40) : 0) + (rise > 0 && rise < 40 ? 3 * Math.sin((Math.PI * rise) / 40) : 0);
    },
  },
  {
    id: "s4",
    text: "Tetapi, buaya itu malah menangis. “Huhuhu, gigiku sakit,” kata Gigo si buaya. Ternyata, ada tulang ikan tersangkut di giginya!",
    boxes: labels(8),
    Ground: S4Ground,
    Pops: S4Pops,
    from: view(4, 0.98, { fx: 820 }),
    to: view(-4, 1.06, { fx: 850, fy: 480, pitch: 60 }),
    room: DAY,
    ambience: { src: "sfx_hutan", volume: 0.35 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_tetes", at: 3, volume: 0.6 },
      { src: "sfx_tetes", at: 4, offset: 10, volume: 0.6 },
      { src: "sfx_tetes", at: 6, volume: 0.5 },
      { src: "sfx_tetes", at: 8, volume: 0.5 },
      { src: "sfx_tetes", at: 11, volume: 0.45 },
      { src: "sfx_ting", at: 14, volume: 0.7 },
    ],
  },
  {
    id: "s5",
    text: "“Tenang, aku bantu!” kata Timo dengan berani. Nila menahan mulut Gigo. Timo menarik tulang itu. Satu, dua, tiga... Plop!",
    boxes: labels(11),
    Ground: S5Ground,
    Pops: S5Pops,
    from: view(-4, 1, { fx: 820 }),
    to: view(4, 1.04, { fx: 840, pitch: 60 }),
    room: DAY,
    ambience: { src: "sfx_hutan", volume: 0.35 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_hap", at: 10, offset: -4, volume: 0.5 },
      { src: "sfx_tarik", at: 15, volume: 0.6 },
      { src: "sfx_tarik", at: 17, volume: 0.6 },
      { src: "sfx_plop", at: 18, offset: -2, volume: 1 },
      { src: "sfx_kilau", at: 18, offset: 24, volume: 0.6 },
    ],
  },
  {
    id: "s6",
    text: "“Hore, sudah tidak sakit!” seru Gigo. Lalu, Timo mengajarinya menyikat gigi. Sikat, sikat, sikat! Gigi Gigo jadi putih berkilau.",
    boxes: labels(11),
    Ground: S6Ground,
    Pops: S6Pops,
    from: view(5, 0.99, { fx: 830 }),
    to: view(-3, 1.05, { fx: 850, pitch: 60 }),
    room: DAY,
    ambience: { src: "sfx_hutan", volume: 0.4 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_sikat", at: 11, volume: 0.7 },
      { src: "sfx_sikat", at: 12, volume: 0.7 },
      { src: "sfx_sikat", at: 13, volume: 0.7 },
      { src: "sfx_kilau", at: 17, volume: 0.8 },
    ],
  },
  {
    id: "s7",
    text: "Sejak hari itu, mereka selalu bermain bersama. Punggung Gigo jadi perosotan, dan Nila jadi perahu. “Wiii!” teriak Timo gembira.",
    boxes: labels(7),
    Ground: S7Ground,
    Pops: S7Pops,
    from: view(-5, 0.95),
    to: view(4, 1.01, { fx: 830 }),
    room: DAY,
    ambience: { src: "sfx_hutan", volume: 0.5 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_hap", at: 7, volume: 0.5 },
      { src: "sfx_seluncur", at: 9, volume: 0.6 },
      { src: "sfx_byur", at: 12, volume: 0.7 },
    ],
  },
  {
    id: "end",
    text: "Jangan takut menolong teman. Dan jangan lupa sikat gigi, ya! Tamat.",
    boxes: [
      { x: 84, y: 742, w: 640, h: 58, from: 0, to: 4, size: 36, align: "center" },
      { x: 876, y: 742, w: 640, h: 58, from: 4, to: 10, size: 36, align: "center" },
      { x: 500, y: 596, w: 600, from: 10, title: true, size: 74, align: "center" },
    ],
    Ground: EndGround,
    Pops: EndPops,
    from: view(-4, 0.98),
    to: view(3, 1.02, { pitch: 60 }),
    room: EVENING,
    ambience: { src: "sfx_malam", volume: 0.6 },
    sounds: [
      { src: "sfx_popup", at: "page", offset: -8, volume: 0.6 },
      { src: "sfx_sikat", at: 7, volume: 0.6 },
      { src: "sfx_sikat", at: 8, volume: 0.6 },
      { src: "sfx_kilau", at: 10, volume: 0.8 },
    ],
  },
];

export const GIGO_BOOK = definePopupBook({
  pages,
  timings: timings as Record<string, Timing>,
  envelopes,
  Cover,
  audioDir: "buku/gigo",
  music: { src: "musik_hutan", name: "Musik hutan", volume: 0.2 },
  boardColor: "#e0763a",
  coverLabel: "Buku pop-up",
  titleColor: "#2e7a3c",
  titleAccent: "#e0533a",
  pace: { lead: 20, tail: 46, endHold: 116 },
});
