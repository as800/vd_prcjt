import { defineBook } from "../buku/timeline";
import type { Page, SpreadShot, TextBox } from "../buku/types";
import envelopes from "./envelopes.json";
import timings from "./timings.json";
import {
  BeachScene,
  CoverScene,
  DesertScene,
  EndScene,
  FarewellScene,
  IceScene,
  NightScene,
  OasisScene,
  SeaScene,
} from "./scenes";

const TOP_LEFT: TextBox = { x: 54, y: 44, w: 440 };
const TOP_RIGHT: TextBox = { x: 1106, y: 44, w: 440 };

/** A shot of the portrait version: from word `at` on, look at (fx, fy) of the spread. */
const shot = (at: SpreadShot["at"], fx: number, zoom: number, more: Partial<SpreadShot> = {}): SpreadShot => ({
  at,
  fx,
  fy: 330,
  zoom,
  sy: 1130,
  ...more,
});
/** Pulled back while a page turns. */
const TURNING = shot("turn", 800, 0.88);

export const PAGES: readonly Page[] = [
  {
    id: "cover",
    focus: { x: 400, y: 430 },
    text: "Penguin di\nPadang Pasir.",
    boxes: [{ x: 40, y: 36, w: 720, size: 60, align: "center", title: true }],
    Scene: null,
    shots: [shot("turn", 1207, 1.2, { fy: 310, sy: 980 })],
    captions: [],
    sounds: [{ src: "sfx_kilau", at: 0, offset: -8, volume: 0.5 }],
  },
  {
    id: "s1",
    focus: { x: 640, y: 440 },
    text:
      "Ini Piko, penguin kecil dari negeri es. Piko suka sekali meluncur. Syuuut! " +
      "Piko juga ingin melihat dunia yang luas.",
    boxes: [TOP_LEFT],
    Scene: IceScene,
    shots: [
      // stay on the cover until it has swung open, then show both pages
      shot("turn", 1130, 0.92, { sy: 1040 }),
      { ...TURNING, offset: 22 },
      shot("page", 330, 1.75),
      shot(10, 470, 1.7, { offset: 6 }),
      shot(11, 800, 1.7),
      shot(12, 1000, 1.75, { offset: -8 }),
      shot(16, 1150, 1.4),
    ],
    captions: [0, 7, 11, 12],
    ambience: { src: "sfx_angin_es", volume: 0.45 },
    sounds: [
      { src: "sfx_luncur", at: 10, offset: 2, volume: 0.8 },
      { src: "sfx_kilau", at: 16, volume: 0.35 },
    ],
  },
  {
    id: "s2",
    focus: { x: 820, y: 420 },
    text:
      "Suatu hari, Piko tertidur di atas es kecil. Saat bangun, Piko sudah di tengah laut! " +
      "Esnya meleleh, makin kecil, makin kecil.",
    boxes: [TOP_LEFT],
    Scene: SeaScene,
    shots: [
      TURNING,
      shot("page", 820, 1.65),
      shot(8, 830, 1.95, { fy: 380 }),
      shot(11, 860, 1.12),
      shot(15, 830, 1.85, { fy: 390 }),
      shot(17, 820, 2.1, { fy: 410 }),
      shot(19, 820, 2.35, { fy: 430 }),
    ],
    captions: [0, 8, 15],
    ambience: { src: "sfx_ombak", volume: 0.55 },
    sounds: [
      { src: "sfx_ting", at: 9, offset: -3, volume: 0.4 },
      { src: "sfx_retak", at: 15, volume: 0.45 },
      { src: "sfx_retak", at: 17, offset: 2, volume: 0.75 },
      { src: "sfx_retak", at: 19, offset: 2, volume: 0.85 },
    ],
  },
  {
    id: "s3",
    focus: { x: 720, y: 420 },
    text:
      "Ombak membawa Piko ke pantai. \u201cAduh, panas, panas!\u201d seru Piko sambil melompat-lompat. " +
      "Tiba-tiba, ada bayangan besar. \u201cHalo, aku Bara si unta,\u201d katanya ramah.",
    boxes: [TOP_LEFT],
    Scene: BeachScene,
    shots: [
      TURNING,
      shot("page", 470, 1.7),
      shot(5, 560, 2, { fy: 400 }),
      shot(12, 800, 1.35),
      shot(14, 780, 1.6),
      shot(16, 770, 1.75),
    ],
    captions: [0, 5, 12, 16],
    ambience: { src: "sfx_pantai", volume: 0.5 },
    sounds: [
      { src: "sfx_byur", at: 0, offset: 38, volume: 0.3 },
      { src: "sfx_desis", at: 5, offset: -6, volume: 0.45 },
      { src: "sfx_kilau", at: 16, offset: -2, volume: 0.35 },
    ],
  },
  {
    id: "s4",
    focus: { x: 900, y: 380 },
    text:
      "Bara menggendong Piko di punggungnya. \u201cPunukmu isinya air, ya?\u201d tanya Piko. " +
      "\u201cBukan, isinya lemak, bekal tenagaku,\u201d jawab Bara. Mereka berjalan melewati bukit pasir.",
    boxes: [TOP_LEFT],
    Scene: DesertScene,
    shots: [
      TURNING,
      shot("page", 930, 1.55),
      shot(5, 985, 1.75, { fy: 305 }),
      shot(11, 1090, 1.5, { fy: 320 }),
      shot(18, 920, 1.25),
    ],
    captions: [0, 5, 11, 18],
    ambience: { src: "sfx_angin_gurun", volume: 0.45 },
    sounds: [
      { src: "sfx_ting", at: 5, offset: -2, volume: 0.35 },
      { src: "sfx_ting", at: 12, offset: -3, volume: 0.35 },
      { src: "sfx_kilau", at: 15, volume: 0.4 },
    ],
  },
  {
    id: "s5",
    focus: { x: 820, y: 440 },
    text:
      "Lalu, mereka tiba di oasis, kolam di tengah gurun. Byur! Piko berenang dengan gembira. " +
      "Bara minum air yang segar. Glek, glek, glek!",
    boxes: [{ x: 54, y: 40, w: 600 }],
    Scene: OasisScene,
    shots: [
      TURNING,
      shot("page", 330, 1.6),
      shot(3, 460, 1.55),
      shot(5, 700, 1.02),
      shot(8, 600, 1.6, { offset: 6 }),
      shot(9, 740, 1.75, { offset: 8 }),
      shot(10, 930, 1.85, { fy: 380 }),
      shot(14, 560, 1.7),
      shot(19, 640, 1.95, { fy: 400 }),
    ],
    captions: [0, 9, 14, 19],
    ambience: { src: "sfx_burung", volume: 0.45 },
    sounds: [
      { src: "sfx_byur", at: 9, offset: -1, volume: 0.9 },
      { src: "sfx_byur", at: 13, offset: 14, volume: 0.3 },
      { src: "sfx_glek", at: 19, volume: 0.5 },
      { src: "sfx_glek", at: 20, volume: 0.5 },
      { src: "sfx_glek", at: 21, volume: 0.5 },
    ],
  },
  {
    id: "s6",
    focus: { x: 660, y: 400 },
    text:
      "Malam pun tiba, dan gurun menjadi dingin. Piko senang sekali! " +
      "Ia mengajari Bara meluncur di bukit pasir. Syuuut! Mereka tertawa bersama.",
    boxes: [{ ...TOP_RIGHT, light: true }],
    Scene: NightScene,
    shots: [
      TURNING,
      shot("page", 430, 1.6),
      shot(7, 470, 1.85, { fy: 310 }),
      shot(10, 640, 1.3),
      shot(12, 900, 1.35),
      shot(14, 1120, 1.35),
      // Piko has stood up; back to Bara on the top, and down the dune along with Bara
      shot(16, 560, 1.35, { offset: 22 }),
      shot(17, 760, 1.35, { offset: 19 }),
      shot(17, 1000, 1.4, { offset: 33 }),
      shot(18, 1260, 1.6),
    ],
    captions: [0, 7, 10, 17, 18],
    ambience: { src: "sfx_jangkrik", volume: 0.55 },
    sounds: [
      { src: "sfx_angin_gurun", at: 4, volume: 0.3 },
      { src: "sfx_kilau", at: 9, volume: 0.35 },
      { src: "sfx_luncur_pasir", at: 11, offset: -2, volume: 0.6 },
      { src: "sfx_luncur_pasir", at: 17, offset: -6, volume: 0.85 },
    ],
  },
  {
    id: "s7",
    focus: { x: 680, y: 420 },
    text:
      "Pagi harinya, seekor paus baik hati mau mengantar Piko pulang. " +
      "\u201cKalau rindu, lihatlah bulan,\u201d kata Bara. \u201cTerima kasih, Bara!\u201d seru Piko sambil melambai.",
    boxes: [TOP_LEFT],
    Scene: FarewellScene,
    shots: [
      TURNING,
      shot("page", 660, 1.35),
      shot(6, 780, 1.7),
      shot(10, 640, 1.35),
      shot(16, 910, 1.95, { fy: 360 }),
      shot(20, 800, 1.3),
      // along with the whale as it swims away
      shot(22, 960, 1.2),
      shot(22, 1090, 1.15, { offset: 22 }),
      shot(22, 1160, 1.15, { offset: 38 }),
    ],
    captions: [0, 10, 16],
    ambience: { src: "sfx_pantai", volume: 0.45 },
    sounds: [
      { src: "sfx_paus", at: 2, offset: -14, volume: 0.6 },
      { src: "sfx_semprot", at: 3, offset: -4, volume: 0.7 },
      { src: "sfx_kilau", at: 12, volume: 0.4 },
      { src: "sfx_semprot", at: 20, offset: -4, volume: 0.6 },
    ],
  },
  {
    id: "end",
    focus: { x: 1200, y: 340 },
    text: "Walau berbeda, kita bisa bersahabat. Tamat.",
    boxes: [{ x: 110, y: 250, w: 580, from: 0, to: 5, size: 40, align: "center" }],
    Scene: EndScene,
    shots: [
      TURNING,
      shot("page", 1200, 1.85, { fy: 350, sy: 1070 }),
      shot(5, 1200, 1.7, { fy: 370, sy: 1070 }),
    ],
    captions: [[0, 5]],
    sounds: [{ src: "sfx_kilau", at: 5, volume: 0.55 }],
  },
];

/** "Penguin di Padang Pasir". Audio: scripts/make_penguin_audio.py. */
export const PENGUIN = defineBook({
  pages: PAGES,
  timings,
  envelopes,
  Cover: CoverScene,
  audioDir: "buku/penguin",
  music: { src: "musik_gurun", name: "Musik gurun", volume: 0.17 },
  boardColor: "#2b4f7a",
  coverLabel: "Cerita bergambar",
  titleColor: "#2f5d9a",
  titleAccent: "#e07a2e",
});
