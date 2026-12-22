import { Key, Light, Story } from "../PopUp/world";
import { at, ease, end, has, lerp, Timeline } from "../PopUp/time";
import { Free, Lane, Madinah, Noon, Sunset, Trial, Victory } from "./spreads";
import short from "./timeline-short.json";
import long from "./timeline.json";

const LIGHTS: Record<string, Light> = {
  cover: { sky: "#ffe6c0", earth: "#6a4630", amb: 1.7, key: "#ffe2b0", pow: 2.3, dir: [-10, 18, 6] },
  makkah: { sky: "#fff4dc", earth: "#c99a66", amb: 1.75, key: "#fff0cc", pow: 2.2, dir: [6, 18, 8] },
  padang: { sky: "#fff0cc", earth: "#d69a50", amb: 1.7, key: "#ffe7ae", pow: 2.5, dir: [4, 18, 7] },
  lorong: { sky: "#fbf0e0", earth: "#b98a60", amb: 1.7, key: "#ffecc8", pow: 2.1, dir: [-8, 17, 9] },
  merdeka: { sky: "#f4f0ff", earth: "#c99a80", amb: 1.7, key: "#ffe6bc", pow: 2.05, dir: [-5, 15, 10] },
  madinah: { sky: "#ffeed8", earth: "#a5806a", amb: 1.6, key: "#ffd9a0", pow: 2.0, dir: [-10, 13, 9] },
  fathu: { sky: "#f6fbff", earth: "#cda880", amb: 1.8, key: "#fff6e0", pow: 2.15, dir: [-6, 18, 10] },
  senja: { sky: "#ffcfc0", earth: "#8a5a68", amb: 1.5, key: "#ffb878", pow: 2.0, dir: [7, 12, 9] },
};

/** Part u (0..1) of a beat or a line. */
const P = (id: string, u: number) => lerp(at(id), end(id), u);

const camera = (): Key[] => {
  const T = at;
  return [
    [0, 5.2, 0, 0.6, 33, 74, -14],
    [T("turn_makkah") - 0.4, 5.0, 0, 0.3, 27, 64, -4],
    [T("turn_makkah") + 2.2, 0, 0.6, 0.2, 31, 50, 0],
    [T("look1") + 1.8, 0, 1.4, -0.8, 27.5, 41, -6],
    [T("n1a") + 3.4, -1.8, 1.5, 0.8, 16.5, 35, -9],
    [end("n1a"), -1.7, 1.5, 1.2, 13.5, 34, -4],
    [T("n1b") + 3.6, -1.9, 1.85, 2.0, 8.6, 30, 3],
    [end("n1b") - 0.4, -1.8, 1.85, 2.0, 8.0, 30, 6],
    [T("come") + 0.9, 1.4, 1.4, 1.0, 16.5, 36, 7],
    [T("u1") + 0.6, 0.5, 1.7, 1.9, 11.0, 29, 5],
    [end("u1") - 0.4, 0.1, 1.7, 1.9, 9.8, 29, -3],
    [T("turn_padang") - 0.1, 0, 1.0, 0.6, 24, 42, 0],
    [T("turn_padang") + 0.9, 0, 0.6, 0.2, 29.5, 50, 0],
    [T("turn_padang") + 2.6, 0.2, 2.2, -1.2, 27, 38, 5],
    [T("heat") + 1.6, 0.4, 2.8, -1.6, 24.5, 33, 7],
    [T("n2a") + 2.8, -1.6, 1.0, 1.4, 14.5, 43, -5],
    [end("n2a") - 1.0, -2.6, 0.6, 1.9, 10.2, 50, -3],
    [T("u2") + 0.3, -0.7, 1.5, 1.6, 11.8, 33, 6],
    [end("u2") + 0.1, -0.8, 1.4, 1.6, 11.0, 34, 8],
    [P("face", 0.75), -3.7, 0.75, 2.05, 4.9, 58, 0],
    [end("b2") - 0.2, -3.6, 1.05, 2.0, 5.3, 55, 3],
    [T("n2b") + 2.6, -2.4, 1.9, 1.4, 12.4, 41, -5],
    [end("n2b") - 1.4, -2.2, 2.1, 1.1, 13.6, 38, 4],
    [end("hope") - 0.6, -0.4, 2.8, -1.2, 26.5, 35, 4],
    [T("turn_lorong") + 0.9, 0, 0.6, 0.2, 29.5, 50, 0],
    [T("turn_lorong") + 2.4, -2.6, 1.2, -1.2, 22, 42, -8],
    [T("walk3") + 1.4, -4.6, 1.3, -0.8, 14.5, 36, -11],
    [T("n3a") + 1.4, -1.6, 1.4, 0.0, 14.0, 35, -5],
    [T("n3a") + 5.4, 2.4, 1.3, 1.2, 14.2, 37, 3],
    [T("a3") + 0.4, 3.3, 1.45, 1.6, 11.6, 32, -5],
    [T("u3") + 0.6, 4.0, 1.55, 1.5, 10.2, 30, 5],
    [end("u3"), 3.9, 1.55, 1.5, 9.8, 30, 7],
    [P("gold", 0.45), 3.6, 1.55, 1.5, 8.2, 31, 0],
    [end("gold") - 0.3, 4.1, 1.6, 1.5, 8.2, 31, -4],
    [T("n3b") + 2.4, 3.4, 1.0, 2.0, 12.6, 40, 0],
    [end("n3b") - 0.2, 3.0, 0.8, 2.6, 11.4, 43, -4],
    [T("turn_merdeka") + 0.9, 0, 0.6, 0.2, 29, 49, 0],
    [T("turn_merdeka") + 2.5, 0, 2.0, -0.6, 25, 38, 0],
    [P("chain", 0.30), -1.4, 0.9, 2.2, 9.2, 36, -4],
    [P("chain", 0.85), -1.6, 0.7, 2.5, 7.2, 38, 2],
    [P("rise", 0.8), -0.7, 1.6, 2.0, 11.5, 32, -3],
    [T("b4") + 0.8, -1.4, 1.85, 2.1, 8.0, 29, 5],
    [T("a4") + 0.8, -0.4, 1.8, 2.1, 9.4, 29, -5],
    [end("a4") - 0.4, -0.5, 1.8, 2.1, 9.0, 29, -2],
    [end("doves") - 0.6, 0, 3.2, -0.6, 24, 33, 0],
    [T("turn_madinah") + 0.9, 0, 0.6, 0.2, 29.5, 50, 0],
    [T("turn_madinah") + 2.6, 0, 1.4, -0.6, 27, 41, 0],
    [T("n5a") + 1.8, -2.8, 1.2, -0.8, 18.5, 39, -9],
    [T("n5a") + 7.0, -4.0, 1.1, -0.6, 15.0, 39, -2],
    [T("n5a") + 12.6, -2.6, 1.2, 0.6, 14.4, 35, 5],
    [T("r5") - 0.2, -1.2, 1.25, 1.4, 10.8, 32, 4],
    [end("r5"), -0.9, 1.25, 1.5, 9.6, 32, 0],
    [P("climb", 0.45), 4.2, 1.5, 0.2, 16.5, 36, 7],
    [end("climb") - 0.4, 5.4, 2.7, -0.8, 12.6, 30, 5],
    [end("breath") - 0.2, 5.1, 3.3, -1.3, 8.8, 25, 2],
    [T("azan5") + 2.8, 5.0, 3.3, -1.3, 9.4, 26, -4],
    [T("azan5") + 6.4, 2.6, 1.9, -0.6, 21.5, 39, 4],
    [T("azan5") + 10.0, -0.4, 1.0, 0.8, 19.0, 44, -4],
    [end("azan5"), -1.4, 1.2, 0.4, 21.0, 41, -7],
    ...(has("n5b") ? [[T("n5b") + 3.4, 0.6, 1.6, -0.4, 25, 41, 2] as Key] : []),
    [T("turn_fathu") + 0.9, 0, 0.6, 0.2, 29.5, 50, 0],
    [T("turn_fathu") + 2.6, 0, 2.0, -0.4, 27.5, 40, 0],
    [T("n6a") + 2.4, 0, 1.6, 0.6, 23, 37, -8],
    [T("n6a") + 7.2, -0.8, 1.8, 0.8, 18.5, 34, 6],
    [end("n6a") - 0.4, 0, 3.4, -0.8, 17, 29, 4],
    [P("top", 0.8), 0, 4.9, -1.6, 9.2, 21, -3],
    [T("azan6") + 2.6, 0, 4.8, -1.6, 9.8, 23, 3],
    [T("azan6") + 5.6, 0, 3.0, -0.8, 23.5, 34, -6],
    [end("echo"), 0, 2.6, -0.6, 27, 40, 4],
    [T("n6b") + 3.4, 0, 3.9, -1.0, 15.5, 27, 2],
    [end("n6b"), 0, 4.4, -1.4, 11.5, 24, 0],
    [T("turn_senja") + 0.9, 0, 0.6, 0.2, 29.5, 50, 0],
    [T("turn_senja") + 2.6, 0, 2.2, -0.8, 26.5, 37, 0],
    [T("n7") + 2.6, -1.4, 2.4, 0.4, 16.5, 28, 6],
    [T("n7") + 6.6, -2.2, 1.9, 1.7, 10.0, 28, -3],
    [end("n7") - 0.6, -2.4, 1.85, 1.8, 8.8, 28, 2],
    [T("ayat") + 0.6, 0, 2.5, 0.6, 25.5, 39, 0],
    [end("ayat"), 0, 2.7, 0.8, 23.5, 41, 0],
    [end("close"), 0, 1.6, 0.4, 31, 54, 0],
  ];
};

const cameraTall = (): Key[] => {
  const T = at;
  const open = (id: string): Key => [T("turn_" + id) + 0.9, 0, 0.6, 0.2, 35, 54, 0];
  return [
    [0, 5.2, 0, 0.2, 30, 76, -7],
    [T("turn_makkah") - 0.2, 5.2, 0, 0.2, 27, 70, -3],
    [T("turn_makkah") + 2.2, 0, 0.8, 0, 36, 52, 0],
    [T("n1a") + 1.0, -0.6, 0.6, 0, 28, 45, -5],
    [T("n1a") + 5, -1.9, 0.8, 1.2, 16.5, 38, -6],
    [end("n1a"), -1.9, 0.9, 1.6, 13.5, 36, -2],
    [T("n1b") + 2.6, -1.9, 1.1, 2.0, 11.2, 33, 3],
    [T("come"), -0.8, 0.9, 1.6, 15, 36, 4],
    [T("u1") + 0.6, -0.4, 1.0, 1.9, 13.2, 33, 4],
    [end("u1"), -0.4, 1.0, 1.9, 12.4, 33, -2],
    open("padang"),
    [T("turn_padang") + 2.4, 0, 1.6, -0.8, 31, 44, 3],
    [T("n2a") + 2.6, -2.4, 0.2, 1.6, 16.5, 47, -5],
    [T("u2") - 0.1, -1.95, 0.4, 1.5, 15.6, 40, 0],
    [T("u2") + 0.8, -1.85, 0.5, 1.4, 15.4, 37, 4],
    [end("u2"), -1.85, 0.4, 1.4, 15, 38, 6],
    [P("face", 0.75), -3.25, 0.3, 2.3, 7.6, 58, 0],
    [end("b2"), -3.25, 0.4, 2.2, 7.9, 56, 3],
    [T("n2b") + 2.6, -2.5, 1.2, 1.4, 15, 44, -4],
    [end("n2b") - 0.5, -2.4, 1.4, 1.0, 16.5, 41, 3],
    [end("hope"), -0.8, 1.4, -0.4, 28, 42, 3],
    open("lorong"),
    [T("turn_lorong") + 2.3, -5.4, 0.8, -0.6, 23, 45, -6],
    [T("n3a") + 1.0, -3.6, 0.8, 0.2, 18.5, 40, -6],
    [T("a3") - 0.3, 3.2, 0.0, 2.2, 15.6, 39, -2],
    [T("a3") + 1.0, 3.6, 0.0, 2.2, 14.6, 37, -4],
    [T("u3") + 0.6, 3.7, 0.0, 2.2, 14.4, 36, 4],
    [end("u3"), 3.7, 0.0, 2.2, 14.0, 36, 5],
    [P("gold", 0.45), 3.6, 0.3, 2.0, 12.8, 35, 0],
    [end("gold"), 3.8, 0.3, 2.0, 12.8, 35, -3],
    [T("n3b") + 2.4, 3.2, -0.3, 2.7, 14.8, 43, 0],
    [end("n3b"), 3.0, -0.4, 3.2, 13.8, 46, -3],
    open("merdeka"),
    [T("turn_merdeka") + 2.4, -0.6, 1.2, 0, 25, 42, 0],
    [P("chain", 0.3), -1.7, 0.2, 2.4, 11.5, 39, -3],
    [P("chain", 0.95), -1.7, 0, 2.7, 10.5, 40, 2],
    [P("rise", 0.8), -0.7, 0.7, 2.1, 13.4, 35, -2],
    [T("b4") + 0.6, -0.8, 0.9, 2.1, 12, 33, 3],
    [T("a4") + 0.8, -0.5, 0.9, 2.1, 12, 33, -4],
    [end("a4") - 0.6, -0.5, 1.0, 2.1, 12.4, 33, -2],
    [end("doves"), 0, 2.0, -0.2, 26, 38, 0],
    open("madinah"),
    [T("turn_madinah") + 2.4, -1.6, 1.0, -0.4, 28, 45, 0],
    [T("n5a") + 2, -1.9, 0.5, 0.4, 19.5, 42, -6],
    [T("n5a") + 6.2, -1.4, 0.6, 1.0, 16, 38, 3],
    [T("r5"), -1.3, 0.7, 1.7, 14.2, 35, 3],
    [end("r5"), -1.15, 0.7, 1.7, 13.6, 35, 0],
    [P("climb", 0.18), 3.6, 0.9, 0.6, 19, 40, 4],
    [P("climb", 0.55), 6.2, 1.2, 0, 18, 39, 5],
    [end("climb") - 0.2, 5.4, 2.0, -0.8, 15, 34, 4],
    [end("breath"), 5.1, 2.7, -1.2, 11.5, 28, 2],
    [T("azan5") + 2.8, 5.0, 2.7, -1.2, 12, 29, -3],
    [T("azan5") + 6.6, 2.6, 1.2, -0.2, 25, 42, 3],
    [T("azan5") + 10, -0.6, 0.4, 1.0, 21, 46, -3],
    [end("azan5"), -1.0, 0.6, 0.8, 23, 44, -5],
    open("fathu"),
    [T("turn_fathu") + 2.4, 0, 1.4, -0.2, 32, 45, 0],
    [T("n6a") + 3, 0, 0.9, 0.8, 26, 42, -6],
    [T("n6a") + 8, -0.4, 1.2, 0.9, 22, 38, 4],
    [end("n6a") - 0.3, 0, 2.8, -0.6, 20, 33, 3],
    [T("azan6") + 0.2, 0, 4.3, -1.6, 12, 24, -3],
    [T("azan6") + 2.4, 0, 4.2, -1.6, 12.6, 26, 2],
    [end("azan6"), 0, 2.0, -0.4, 27, 38, -4],
    [T("n6b") + 1.2, 0, 2.0, -0.4, 28, 40, 2],
    [T("n6b") + 4, 0, 3.3, -1.0, 18.5, 31, 2],
    [end("n6b"), 0, 3.9, -1.4, 14.5, 28, 0],
    open("senja"),
    [T("turn_senja") + 2.4, -1.0, 1.6, -0.4, 28, 42, 0],
    [T("n7") + 2.6, -2.0, 1.6, 0.6, 18, 32, 4],
    [T("n7") + 6.6, -2.6, 1.1, 1.8, 12.6, 32, -3],
    [end("n7") - 0.4, -2.6, 1.1, 1.8, 11.6, 32, 2],
    [T("ayat") + 0.5, 0, 2.0, 0.6, 30, 44, 0],
    [end("ayat"), 0, 2.1, 0.8, 28, 46, 0],
    [end("close"), 0, 1.4, 0.4, 36, 58, 0],
  ];
};

/** Both timelines are written by scripts/make_bilal_audio.py. */
export const BILAL: Story = {
  id: "bilal",
  timelines: { panjang: long, short } as unknown as Record<"panjang" | "short", Timeline>,
  speakers: {
    umayyah: { name: "Umayyah", color: "#ffb08a" },
    abubakar: { name: "Abu Bakar", color: "#f3d9a4" },
    rasul: { name: "Rasulullah ﷺ", color: "#ffe28a" },
    bilal: { name: "Bilal", color: "#ffd9a0" },
    ahad: { name: "Bilal", color: "#ffd9a0" },
    adzan: { name: "Adzan Bilal", color: "#ffe28a" },
  },
  coverLight: LIGHTS.cover,
  spreads: [
    { id: "makkah", make: (tall) => new Noon(tall), light: LIGHTS.makkah },
    { id: "padang", make: (tall) => new Trial(tall), light: LIGHTS.padang },
    { id: "lorong", make: () => new Lane(), light: LIGHTS.lorong },
    { id: "merdeka", make: () => new Free(), light: LIGHTS.merdeka },
    { id: "madinah", make: () => new Madinah(), light: LIGHTS.madinah },
    { id: "fathu", make: () => new Victory(), light: LIGHTS.fathu },
    { id: "senja", make: (tall) => new Sunset(tall), light: LIGHTS.senja },
  ],
  camera: (tall) => (tall ? cameraTall() : camera()),
  tint: (t, hemi, key) => {
    // The light of his freedom grows like a dawn.
    const d = at("turn_merdeka") + 0.8;
    if (t > d && t < at("turn_madinah")) {
      const dim = ease(t, d, d + 1.7);
      const u = ease(t, d + 1.2, end("rise"));
      hemi.intensity *= lerp(1, lerp(0.80, 1, u), dim);
      key.intensity *= lerp(1, lerp(0.55, 1, u), dim);
    }
  },
  edge: (t) => 0.42 + 0.22 * ease(t, at("u2"), at("face")) * (1 - ease(t, at("n2b"), end("n2b"))),
  cover: {
    cloth: ["#9a3f2a", "#54190f"],
    leather: "#5a1d12",
    star: "#7a2c1c",
    title: [["Bilal bin Rabah", 0.86, 2.55], ["Suara Ahad", 1.12, 3.85]],
    // A caller on a roof against the sun; his voice goes out in rings.
    window: (g) => {
      const sky = g.createLinearGradient(0, -5, 0, 1.6);
      ["#3f7fae", "#f2b27a", "#ffd98c"].forEach((c, i) => sky.addColorStop(i / 2, c));
      g.fillStyle = sky;
      g.fillRect(-3, -5.2, 6, 7);
      const disc = (r: number, c: string, a: number) => {
        g.globalAlpha = a;
        g.fillStyle = c;
        g.beginPath();
        g.arc(0, -2.1, r, 0, 7);
        g.fill();
        g.globalAlpha = 1;
      };
      disc(2.3, "#fff0bc", 0.28);
      disc(1.55, "#ffe9a0", 1);
      g.strokeStyle = "#fff6d6";
      for (let i = 0; i < 4; i++) {
        g.globalAlpha = 0.75 - i * 0.16;
        g.lineWidth = 0.055;
        g.beginPath();
        g.arc(0, -2.55, 1.0 + i * 0.52, Math.PI * 1.08, Math.PI * 1.92);
        g.stroke();
      }
      g.globalAlpha = 1;
      const shape = (d: string, f: string) => {
        g.fillStyle = f;
        g.fill(new Path2D(d));
      };
      shape("M-3 1.6 L-3 -0.3 L-2.2 -0.9 L-1.3 -0.3 L-0.4 -0.7 L0.8 -0.2 L1.9 -0.9 L3 -0.2 L3 1.6Z", "#c9784e");
      shape("M-3 1.6 V0.3 H-2.2 V-0.1 H-1.5 V0.5 H-1.1 V1.6Z M3 1.6 V0.2 H2.3 V-0.2 H1.6 V0.5 H1.1 V1.6Z", "#8a4530");
      // The roof and the man.
      shape("M-1.25 1.6 V-0.55 H1.25 V1.6Z", "#4a1d16");
      shape("M-1.35 -0.42 V-0.62 H1.35 V-0.42Z", "#6a2c1e");
      shape("M-0.44 -0.6 C-0.42 -1.4 -0.36 -2.0 -0.24 -2.15 L0.24 -2.15 C0.36 -2.0 0.42 -1.4 0.44 -0.6Z", "#fdf4de");
      shape("M-0.22 -2.1 C-0.7 -2.1 -0.78 -2.3 -0.62 -2.45 L-0.30 -2.72 L-0.2 -2.6 L-0.42 -2.34 L-0.2 -2.3Z M0.22 -2.1 C0.7 -2.1 0.78 -2.3 0.62 -2.45 L0.30 -2.72 L0.2 -2.6 L0.42 -2.34 L0.2 -2.3Z", "#efe2c2");
      g.fillStyle = "#5a3320";
      g.beginPath();
      g.arc(0, -2.5, 0.23, 0, 7);
      g.fill();
      shape("M-0.29 -2.56 C-0.34 -2.92 0.34 -2.92 0.29 -2.56 C0.15 -2.68 -0.15 -2.68 -0.29 -2.56Z", "#fffaf0");
      shape("M-3 1.6 L-3 1.1 C-1.5 0.8 1.4 1.3 3 1.0 L3 1.6Z", "#e0a25c");
    },
  },
};
