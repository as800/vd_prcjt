import { defineBook } from "../buku/timeline";
import type { Page, TextBox } from "../buku/types";
import envelopes from "./envelopes.json";
import timings from "./timings.json";
import {
  CoverScene,
  EndScene,
  FlyScene,
  HillScene,
  JourneyScene,
  LakeScene,
  NightScene,
  SunsetScene,
  WindScene,
} from "./scenes";

const TOP_LEFT: TextBox = { x: 54, y: 44, w: 440 };

export const PAGES: readonly Page[] = [
  {
    id: "cover",
    focus: { x: 470, y: 430 },
    text: "Kuku dan\nLayang-Layang Daun.",
    boxes: [{ x: 40, y: 36, w: 720, size: 60, align: "center", title: true }],
    Scene: null,
    sounds: [{ src: "sfx_kilau", at: 0, offset: -8, volume: 0.5 }],
  },
  {
    id: "s1",
    focus: { x: 700, y: 400 },
    text:
      "Di tepi Danau Teduh, tinggallah seekor kura-kura kecil bernama Kuku. " +
      "Setiap sore, Kuku memandangi layang-layang yang menari di atas Bukit Angin.",
    boxes: [TOP_LEFT],
    Scene: LakeScene,
    ambience: { src: "sfx_burung", volume: 0.5 },
  },
  {
    id: "s2",
    focus: { x: 1180, y: 300 },
    text:
      "Teman-temannya, Lala si Kelinci dan Pipit si Burung, selalu tiba di bukit lebih dulu. " +
      "\u201cAyo, Kuku!\u201d seru mereka. Tapi langkah Kuku sangat pelan.",
    boxes: [TOP_LEFT],
    Scene: HillScene,
    ambience: { src: "sfx_burung", volume: 0.45 },
    sounds: [{ src: "sfx_ting", at: 14, volume: 0.45 }],
  },
  {
    id: "s3",
    focus: { x: 1100, y: 460 },
    text:
      "Malam itu, Kuku punya ide. \u201cAku memang lambat, tapi aku bisa sabar,\u201d bisiknya. " +
      "Ia merangkai daun pisang, bambu, dan benang. Jahitan demi jahitan, pelan tapi rapi.",
    boxes: [{ ...TOP_LEFT, light: true }],
    Scene: NightScene,
    ambience: { src: "sfx_jangkrik", volume: 0.7 },
  },
  {
    id: "s4",
    focus: { x: 1050, y: 380 },
    text:
      "Pagi-pagi sekali, Kuku berangkat membawa layang-layang barunya. " +
      "Pelan... pelan... tapi ia tidak pernah berhenti. Akhirnya, Kuku sampai juga di puncak bukit.",
    boxes: [TOP_LEFT],
    Scene: JourneyScene,
    ambience: { src: "sfx_burung", volume: 0.5 },
    sounds: [{ src: "sfx_ting", at: 20, offset: 30, volume: 0.4 }],
  },
  {
    id: "s5",
    focus: { x: 1100, y: 330 },
    text:
      "Tiba-tiba, angin bertiup sangat kencang! " +
      "Layang-layang kertas Lala dan Pipit berputar-putar, lalu robek dan jatuh.",
    boxes: [{ ...TOP_LEFT, w: 420 }],
    Scene: WindScene,
    sounds: [
      { src: "sfx_angin", at: 0, offset: -14, volume: 0.8 },
      { src: "sfx_angin", at: 8, volume: 0.55 },
      { src: "sfx_robek", at: 12, volume: 0.9 },
    ],
  },
  {
    id: "s6",
    focus: { x: 860, y: 330 },
    text:
      "Tapi layang-layang daun milik Kuku tetap kuat. Ia terbang tinggi, tenang, dan gagah di langit biru. " +
      "\u201cHebat, Kuku!\u201d sorak teman-temannya.",
    boxes: [{ ...TOP_LEFT, w: 420 }],
    Scene: FlyScene,
    ambience: { src: "sfx_burung", volume: 0.3 },
    sounds: [
      { src: "sfx_kilau", at: "page", offset: 6, volume: 0.45 },
      { src: "sfx_ting", at: 16, volume: 0.55 },
    ],
  },
  {
    id: "s7",
    focus: { x: 800, y: 360 },
    text:
      "Sore itu, Kuku mengajari teman-temannya membuat layang-layang daun. " +
      "Kini langit penuh layang-layang hijau yang menari bersama.",
    boxes: [{ ...TOP_LEFT, light: true }],
    Scene: SunsetScene,
    ambience: { src: "sfx_jangkrik", volume: 0.3 },
    sounds: [{ src: "sfx_kilau", at: 9, volume: 0.4 }],
  },
  {
    id: "end",
    focus: { x: 1200, y: 340 },
    text: "Pelan tidak apa-apa, asal tidak pernah berhenti. Tamat.",
    boxes: [{ x: 110, y: 250, w: 580, from: 0, to: 7, size: 40, align: "center" }],
    Scene: EndScene,
    sounds: [{ src: "sfx_kilau", at: 7, volume: 0.55 }],
  },
];

/** "Kuku dan Layang-Layang Daun". Audio: scripts/make_buku_audio.py. */
export const KUKU = defineBook({
  pages: PAGES,
  timings,
  envelopes,
  Cover: CoverScene,
  audioDir: "buku/audio",
  music: { src: "musik_kalimba", name: "Musik kalimba", volume: 0.17 },
  boardColor: "#2c6a6e",
  coverLabel: "Cerita bergambar",
});
