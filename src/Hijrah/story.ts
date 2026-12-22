import * as THREE from "three";
import { Key, Light, Story } from "../PopUp/world";
import { at, ease, end, lerp, Timeline } from "../PopUp/time";
import { Cave, Dawn, Desert, Makkah, Mouth } from "./spreads";
import short from "./timeline-short.json";
import long from "./timeline.json";

const NIGHT: Light = { sky: "#8fa6ec", earth: "#5a4a6a", amb: 1.55, key: "#c3d2ff", pow: 2.0, dir: [-9, 17, 9] };
const LIGHTS: Record<string, Light> = {
  cover: { sky: "#ffe6c0", earth: "#6a4630", amb: 1.7, key: "#ffe2b0", pow: 2.3, dir: [-10, 18, 6] },
  makkah: { ...NIGHT, amb: 1.6 },
  gurun: { ...NIGHT, amb: 1.7, pow: 2.3 },
  mulut: { ...NIGHT, amb: 1.5, pow: 2.1, dir: [-10, 16, 12] },
  gua: { sky: "#8b9be0", earth: "#4a3a60", amb: 1.35, key: "#b9caff", pow: 1.5, dir: [-8, 15, 14] },
  fajar: { sky: "#e6ecff", earth: "#b98a78", amb: 1.6, key: "#ffe0b4", pow: 1.95, dir: [-5, 14, 11] },
};

const camera = (): Key[] => {
  const T = at;
  return [
    [0, 5.2, 0, 0.6, 33, 74, -14],
    [T("turn_makkah") - 0.4, 5.0, 0, 0.3, 27, 64, -4],
    [T("turn_makkah") + 2.2, 0, 0.6, 0.2, 31, 50, 0],
    [T("makkah_look") + 1.6, 0, 1.0, -0.6, 28, 42, -7],
    [T("n1a") + 5, -1.6, 1.2, -1.2, 21.5, 38, -14],
    [T("n1b") + 1, 1.2, 1.2, 0.2, 19, 37, 4],
    [T("pace") + 1, 3.0, 1.2, 0.8, 15.5, 34, 9],
    [T("q1") - 0.2, 2.6, 1.7, 1.6, 9.6, 27, 6],
    [end("q1") + 0.2, 2.2, 1.6, 1.6, 9.2, 27, 2],
    [T("run") + 2.2, 0, 0.9, 0.8, 24, 44, -4],
    [T("turn_gurun") + 0.6, 0, 0.6, 0.2, 29, 50, 0],
    [T("turn_gurun") + 2.4, -0.4, 0.8, -0.2, 28, 45, -4],
    [T("n2a") - 0.6, -3.4, 1.1, 2.0, 17.5, 36, -15],
    [end("n2a") - 1, -1.6, 1.3, 1.6, 15.5, 34, -12],
    [T("n2b") + 2, 1.0, 1.6, 0.2, 19, 38, 8],
    [end("n2b"), 3.4, 2.2, -1.2, 18, 33, 12],
    [T("turn_mulut") + 0.4, 1.6, 1.0, -0.4, 25, 44, 5],
    [T("turn_mulut") + 2.2, 0, 1.4, -0.4, 27.5, 43, 0],
    [T("a2") - 0.4, 0.3, 1.8, 0.8, 14, 31, -10],
    [T("a2") + 4, 0.7, 2.0, 0.7, 10.4, 31, -8],
    [T("r2") - 0.2, 0.2, 1.8, 1.0, 12.5, 34, 4],
    [end("r2") + 0.4, 0.6, 1.7, 0.2, 13, 32, 6],
    [end("enter") - 0.2, 1.7, 1.7, -1.6, 11.5, 31, 3],
    [T("turn_gua") + 0.9, 0.4, 1.2, -0.2, 27, 45, 0],
    [T("turn_gua") + 2.6, 0, 2.3, -0.8, 27, 38, 0],
    [T("check") + 1.4, -2.2, 1.5, 0.4, 17.5, 33, -10],
    [T("check") + 3.6, -4.2, 1.3, 0.6, 13, 32, -14],
    [T("check") + 7.6, 4.2, 1.3, 0.6, 13, 32, 13],
    [T("check") + 10.6, 1.0, 1.6, 1.2, 12.5, 29, 4],
    [T("relief") + 0.9, 0.9, 2.2, 1.4, 8.4, 30, 0],
    [T("relief") + 2.4, 0.9, 2.2, 1.4, 8.4, 30, -2],
    [T("dusk") + 1.6, 0, 1.7, 0.8, 15, 33, -4],
    [T("n3") + 1.0, 0.9, 1.2, 1.4, 12.0, 35, 6],
    [end("n3") - 1, 1.3, 1.2, 1.6, 9.6, 33, 10],
    [T("steps") + 2.0, 2.6, 4.4, -0.6, 20.5, 27, 8],
    [T("scouts") + 0.8, 2.0, 6.9, -1.6, 11.5, 27, -6],
    [T("scouts") + 3.2, 1.8, 6.7, -1.6, 10.6, 30, -10],
    [T("a3") + 0.4, 1.2, 4.2, 0.0, 21.5, 26, -5],
    [T("a3") + 2.6, 0.9, 1.35, 1.6, 9.6, 31, -3],
    [end("a3") + 0.4, 0.9, 4.2, 0, 21.8, 27, 3],
    [end("silence") - 0.4, 0.9, 4.2, 0, 21, 27, 5],
    [T("hands") + 1.4, 1.9, 0.62, 2.0, 3.3, 40, 3],
    [end("hands") - 0.6, 1.88, 0.66, 2.0, 3.0, 40, -2],
    [T("r4") + 1.4, -0.4, 1.3, 0.8, 13.0, 33, -5],
    [end("r4") + 0.2, 0, 1.3, 0.8, 11.8, 33, 0],
    [T("breath") + 1.6, 1.8, 1.5, 1.8, 7.0, 31, 4],
    [end("breath") - 0.4, 1.8, 1.5, 1.8, 6.6, 31, 0],
    [T("n4a") + 2.6, 0, 1.5, 0.8, 14.5, 37, -7],
    [T("n4b") + 7, 0, 1.3, 0.8, 12.2, 34, 5],
    [T("look") - 0.3, 0.6, 3.6, 0, 20, 28, 7],
    [T("look") + 1.6, 1.9, 6.8, -1.6, 11.8, 28, 4],
    [end("look") - 0.2, 1.9, 6.8, -1.6, 11.2, 29, -4],
    [T("leave") + 4.4, 1.4, 4.0, -0.2, 23.5, 30, -3],
    [T("turn_fajar") + 0.4, 0.4, 1.2, 0, 27, 44, 0],
    [T("turn_fajar") + 2.4, 0, 1.6, -0.4, 28, 42, 0],
    [T("sunrise") + 2.4, -1.8, 2.8, -1.8, 21, 29, -7],
    [T("n5a") + 0.4, -3.0, 1.9, -0.6, 14.5, 31, -10],
    [T("n5a") + 6, -1.6, 1.8, 0.4, 14, 32, -4],
    [T("out") + 1, 0.8, 1.9, 0, 17, 35, 5],
    [T("n5b") + 5, 2.4, 1.9, -0.6, 19, 36, 10],
    [T("ayat") - 0.6, 0.6, 2.0, 0, 26, 40, 3],
    [T("ayat") + 2, 0, 2.6, 0.6, 25.5, 40, 0],
    [end("ayat"), 0, 2.6, 0.6, 24, 42, 0],
    [end("close"), 0, 1.6, 0.4, 31, 54, 0],
  ];
};

const cameraTall = (): Key[] => {
  const T = at;
  return [
    [0, 5.2, 0, 0.2, 30, 76, -7],
    [T("turn_makkah") - 0.2, 5.2, 0, 0.2, 27, 70, -3],
    [T("turn_makkah") + 2.2, 1.4, 0.8, 0.0, 34, 54, 0],
    [T("n1a") + 1.0, 1.0, 0.2, -0.2, 31, 46, -6],
    [T("n1a") + 5, -2.0, 0.2, 0.2, 25, 42, -9],
    [T("n1b") + 1, 3.0, 0.7, 0.6, 25, 41, 3],
    [T("q1") - 0.3, 5.0, 1.15, 1.8, 13, 31, 5],
    [end("q1") + 0.2, 4.9, 1.1, 1.8, 12.2, 31, 1],
    [T("run") + 1.7, 0.7, 0.8, 0.8, 32, 47, -4],
    [T("turn_gurun") + 0.6, 0, 0.6, 0.2, 34, 54, 0],
    [T("turn_gurun") + 2.4, -2.2, 0.9, 0.6, 27, 46, -5],
    [T("n2a") + 0.6, -4.2, 0.4, 1.8, 19.5, 39, -13],
    [end("n2a") - 1, -1.8, 0.6, 1.4, 18.5, 38, -9],
    [T("n2b") + 2, 0.6, 1.0, 0.2, 21, 40, 6],
    [end("n2b"), 3.2, 2.0, -1.2, 21.5, 36, 9],
    [T("turn_mulut") + 0.4, 1.4, 1.0, -0.4, 31, 50, 4],
    [T("turn_mulut") + 2.2, 0.4, 1.6, -0.6, 27, 44, 0],
    [T("a2") + 0.4, 0, 1.6, 0.8, 16.5, 36, -8],
    [T("a2") + 4, 0.3, 1.8, 0.8, 13.6, 33, -10],
    [T("r2") - 0.2, 0, 1.6, 1.0, 16, 37, 3],
    [end("r2") + 0.3, 0.3, 1.6, 0.4, 16, 36, 5],
    [end("enter") - 0.2, 1.4, 1.6, -1.4, 14.5, 35, 3],
    [T("turn_gua") + 0.9, 0.2, 1.0, 0, 32, 50, 0],
    [T("turn_gua") + 2.6, 0, 2.6, -0.6, 26, 38, 0],
    [T("n3") + 1.0, 0.2, 0.9, 1.4, 16, 38, 5],
    [end("n3") - 1, 1.2, 0.7, 1.8, 12.6, 35, 9],
    [T("steps") + 1.8, 1.6, 4.4, -0.6, 21, 30, 6],
    [T("scouts") + 1.2, 1.9, 6.4, -1.4, 15.5, 30, -6],
    [end("scouts") - 0.4, 1.8, 6.2, -1.4, 14.8, 32, -8],
    [T("a3") + 0.6, 0.6, 2.9, 0, 20.5, 28, -4],
    [T("a3") + 2.6, 0.4, 0.8, 1.7, 14.2, 34, -3],
    [end("a3") + 0.2, 0.6, 3.1, 0, 20.5, 28, 3],
    [end("silence") - 0.3, 0.6, 3.6, 0, 20, 29, 4],
    [T("hands") + 1.2, 1.9, 0.85, 2.0, 5.6, 42, 3],
    [end("hands") - 0.5, 1.88, 0.85, 2.0, 5.1, 42, -2],
    [T("r4") + 1.2, -0.1, 0.9, 1.0, 17.5, 36, -5],
    [end("r4") + 0.2, 0.1, 0.9, 1.0, 16, 36, 0],
    [T("breath") + 1.4, 1.7, 1.4, 1.8, 9.2, 34, 4],
    [end("breath") - 0.3, 1.7, 1.4, 1.8, 8.6, 34, 0],
    [T("n4a") + 2.4, 0.1, 0.7, 1.0, 18, 40, -6],
    [T("n4b") + 7, 0.1, 0.6, 1.0, 16, 37, 5],
    [T("look") - 0.3, 0.6, 2.9, 0, 21, 31, 5],
    [T("look") + 1.4, 1.9, 6.4, -1.4, 15.5, 30, 3],
    [end("look") - 0.2, 1.9, 6.4, -1.4, 15, 31, -4],
    [T("leave") + 2.6, 1.0, 3.8, -0.2, 23, 32, -3],
    [T("turn_fajar") + 0.4, 0, 1.2, 0, 33, 50, 0],
    [T("turn_fajar") + 2.4, -1.6, 1.6, -0.8, 31, 42, 0],
    [T("sunrise") + 2.4, -2.6, 2.4, -1.6, 24, 33, -6],
    [T("n5a") + 1.0, -3.0, 1.7, -0.4, 18, 35, -9],
    [T("n5a") + 6, -1.4, 1.7, 0.4, 18.5, 36, -3],
    [T("out"), 0.2, 1.8, 0, 21, 38, 4],
    [T("n5b") + 5, 2.6, 1.8, -0.4, 22, 39, 9],
    [T("ayat") - 0.6, 1.0, 2.0, 0, 27, 42, 3],
    [T("ayat") + 1.6, 0, 3.0, 0.4, 30, 42, 0],
    [end("ayat"), 0, 3.0, 0.4, 29, 43, 0],
    [end("close"), 0, 1.6, 0.4, 35, 56, 0],
  ];
};

/** Both timelines are written by scripts/make_hijrah_audio.py. */
export const HIJRAH: Story = {
  id: "hijrah",
  timelines: { panjang: long, short } as unknown as Record<"panjang" | "short", Timeline>,
  speakers: {
    abubakar: { name: "Abu Bakar", color: "#f3d9a4" },
    rasul: { name: "Rasulullah ﷺ", color: "#ffe28a" },
    quraisy: { name: "Pemimpin Quraisy", color: "#ffb08a" },
  },
  coverLight: LIGHTS.cover,
  spreads: [
    { id: "makkah", make: (tall) => new Makkah(tall), light: LIGHTS.makkah },
    { id: "gurun", make: () => new Desert(), light: LIGHTS.gurun },
    { id: "mulut", make: () => new Mouth(), light: LIGHTS.mulut },
    { id: "gua", make: () => new Cave(), light: LIGHTS.gua },
    { id: "fajar", make: (tall) => new Dawn(tall), light: LIGHTS.fajar },
  ],
  camera: (tall) => (tall ? cameraTall() : camera()),
  tint: (t, hemi, key, spreads) => {
    // Dawn brightens with the sun; the cave warms with the light on its wall.
    const d = at("turn_fajar") + 2.4;
    if (t > d) {
      const u = ease(t, d, at("n5a") + 1.5);
      hemi.intensity *= lerp(0.72, 1, u);
      key.intensity *= lerp(0.45, 1, u);
    }
    if (t > at("hands") && t < d) {
      const u = (spreads[3] as Cave).glow(t) * (1 - ease(t, at("turn_fajar"), d));
      hemi.color.lerp(new THREE.Color("#ffdcae"), u * 0.4);
      hemi.intensity += u * 0.2;
    }
  },
  // Night presses in at the edges while the searchers stand over the cave.
  edge: (t) => 0.5 + 0.32 * ease(t, at("steps"), at("a3")) * (1 - ease(t, at("r4"), end("r4") + 1)),
  cover: {
    cloth: ["#23605c", "#0f3436"],
    leather: "#143f40",
    star: "#174a49",
    title: [["Hijrah", 1.5, 2.55], ["di Gua Tsur", 1.16, 3.95]],
    // The mountain, the cave and a crescent.
    window: (g, r) => {
    const sky = g.createLinearGradient(0, -5, 0, 1.6);
    sky.addColorStop(0, "#0d2247");
    sky.addColorStop(1, "#3f5f9c");
    g.fillStyle = sky;
    g.fillRect(-3, -5.2, 6, 7);
    g.fillStyle = "#ffe9ac";
    for (let i = 0; i < 46; i++) {
      g.beginPath();
      g.arc((r() - 0.5) * 5.8, -4.9 + r() * 4.4, 0.018 + r() * 0.035, 0, 7);
      g.fill();
    }
    g.beginPath();
    g.arc(1.35, -3.0, 0.52, 0, 7);
    g.fill();
    g.fillStyle = "#152f5c";
    g.beginPath();
    g.arc(1.58, -3.12, 0.46, 0, 7);
    g.fill();
    const hill = (d: string, f: string) => {
      g.fillStyle = f;
      g.fill(new Path2D(d));
    };
    hill("M-3 1.6 L-3 -0.4 L-1.9 -1.2 L-1 -0.5 L0.2 -1.3 L1.4 -0.4 L3 -1 L3 1.6Z", "#2c3f74");
    hill("M-2.6 1.6 L-1.2 -0.6 L-0.5 -1.5 L0.1 -2.3 L0.8 -1.4 L1.5 -0.7 L2.8 1.6Z", "#8a5636");
    hill("M0.1 -2.3 L0.8 -1.4 L1.5 -0.7 L2.8 1.6 L0.9 1.6 L0.5 -0.2Z", "#5d3524");
    hill("M-0.62 0.75 C-0.62 -0.15 -0.25 -0.45 0.05 -0.45 C0.4 -0.45 0.66 -0.1 0.66 0.75Z", "#1b0f12");
    hill("M-0.34 0.75 C-0.34 0.2 -0.14 0 0.04 0 C0.24 0 0.4 0.25 0.4 0.75Z", "#ffd98a");
    hill("M-3 1.6 L-3 0.9 C-1.5 0.5 1.4 1.1 3 0.7 L3 1.6Z", "#c08a4e");
    },
  },
};
