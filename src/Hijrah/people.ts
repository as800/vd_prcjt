import * as THREE from "three";
import { cut, CutOpts, G, halo, layer, line, oval, Paint, pool, vgrad } from "./paper";
import { ramp, smooth } from "./time";

/** Paper puppets. All art shares one drawing space: 200 wide, feet on y = 316, about 300 tall. */

const U = 0.0104;
const FOOT = 316;

type Look = {
  robe: [string, string];
  cloak: [string, string];
  scarf: [string, string];
  sash: string;
  trim: string;
  beard: string;
  skin: string;
  head: "hood" | "turban";
};

export const LOOKS: Record<string, Look> = {
  abuBakar: {
    robe: ["#f0e4c8", "#cdb58a"], cloak: ["#9a6a42", "#6b4427"], scarf: ["#e9e0cc", "#bfae8c"],
    sash: "#7a8c5c", trim: "#e0b45c", beard: "#7a3f22", skin: "#dba67c", head: "hood",
  },
  leader: {
    robe: ["#8c2b2b", "#571719"], cloak: ["#3b2a44", "#231729"], scarf: ["#e2b24a", "#a36f22"],
    sash: "#d9a441", trim: "#e8b954", beard: "#1f1512", skin: "#c48a60", head: "turban",
  },
  scoutA: {
    robe: ["#c27a3a", "#85481d"], cloak: ["#5a3a2a", "#37221a"], scarf: ["#a93e2e", "#702318"],
    sash: "#3e2a20", trim: "#e0a552", beard: "#241813", skin: "#bf8459", head: "turban",
  },
  scoutB: {
    robe: ["#5f7f86", "#34505a"], cloak: ["#3d4a3a", "#242e24"], scarf: ["#d8cfb8", "#9f9479"],
    sash: "#6b3a22", trim: "#c7a86a", beard: "#2c1d16", skin: "#c98f66", head: "turban",
  },
};

const part = (
  box: CutOpts["box"], pivot: [number, number], paint: Paint, z: number, o: Partial<CutOpts> = {},
) => {
  const m = cut({ box, pivot, unit: U, px: 2.4, rim: 2.6, depth: 0.045, ...o }, paint);
  m.position.set((pivot[0] - 100) * U, (FOOT - pivot[1]) * U, z);
  return m;
};

const foldLines = (g: G, ds: string[], color = "#2a150a", a = 0.22, w = 2) =>
  ds.forEach((d) => line(g, d, color, w, a));

const bodyFront = (k: Look): Paint => (g) => {
  layer(g, "M74 104 C62 150 56 230 50 298 Q100 314 150 298 C144 230 138 150 126 104 Q100 92 74 104Z",
    vgrad(g, 100, 310, ...k.robe), 0);
  foldLines(g, ["M86 200 C83 235 80 270 77 304", "M113 200 C117 235 121 270 124 304", "M99 198 L99 308"]);
  line(g, "M52 288 Q100 303 148 288", k.trim, 3.5, 0.9);
  layer(g, "M64 170 Q100 184 136 170 L139 188 Q100 202 61 188Z", k.sash, 3);
  line(g, "M63 179 Q100 192 137 179", "#fff", 1, 0.25);
  const c = vgrad(g, 96, 306, ...k.cloak);
  layer(g, "M80 97 C54 110 44 200 32 294 Q48 306 65 302 C67 240 77 168 94 104Z", c, 5);
  layer(g, "M120 97 C146 110 156 200 168 294 Q152 306 135 302 C133 240 123 168 106 104Z", c, 5);
  line(g, "M92 107 C76 170 66 240 64 299", k.trim, 2.6);
  line(g, "M108 107 C124 170 134 240 136 299", k.trim, 2.6);
  foldLines(g, ["M62 150 C54 200 48 250 46 298", "M138 150 C146 200 152 250 154 298"]);
};

const bodyBack = (k: Look): Paint => (g) => {
  layer(g, "M74 98 C48 112 40 210 30 296 Q100 318 170 296 C160 210 152 112 126 98 Q100 88 74 98Z",
    vgrad(g, 96, 310, ...k.cloak), 0);
  foldLines(g, ["M82 130 C72 190 66 250 62 306", "M100 124 L100 310", "M118 130 C128 190 134 250 138 306",
    "M60 160 C52 210 47 255 44 300", "M140 160 C148 210 153 255 156 300"], "#1d0f06", 0.3, 2.4);
  line(g, "M31 288 Q100 310 169 288", k.trim, 3.5, 0.9);
};

export type Mood = "worry" | "smile" | "calm" | "angry" | "shout" | "look" | "open";

const face = (g: G, k: Look, mood: Mood) => {
  const s = 3; // features sit slightly towards +x, so a mirrored puppet looks the other way
  layer(g, oval(100 + s, 60, 24.5, 31), vgrad(g, 30, 92, k.skin, k.skin), 4);
  g.save();
  g.globalAlpha = 0.18;
  g.fillStyle = "#b4482c";
  g.fill(oval(87 + s, 69, 6, 4));
  g.fill(oval(114 + s, 69, 6, 4));
  g.restore();
  const beard = "M76 58 C74 88 86 109 103 111 C120 109 131 88 129 58 C126 72 118 76 111 74 Q103 71 95 74 C87 76 79 72 76 58Z";
  layer(g, beard, k.beard, 3);
  foldLines(g, ["M88 82 Q92 96 98 104", "M103 88 L103 107", "M118 82 Q114 96 108 104"], "#fff", 0.10, 1.4);
  const L = 91 + s;
  const R = 112 + s;
  const ey = 56;
  const ink = "#2a150d";
  const eye = (x: number, o: number) => {
    g.fillStyle = "#fffaf0";
    g.fill(oval(x, ey, 5.4, o));
    g.fillStyle = ink;
    g.fill(oval(x + (mood === "look" ? 2.2 : 1), ey + (mood === "worry" ? 0.6 : 0), 2.7, Math.min(2.9, o)));
    g.fillStyle = "#fff";
    g.fill(oval(x + 1.9, ey - 1.1, 0.8, 0.8));
    line(g, `M${x - 6} ${ey - o * 0.45} Q${x} ${ey - o * 1.45} ${x + 6} ${ey - o * 0.45}`, ink, 1.6);
  };
  if (mood === "smile") {
    for (const x of [L, R]) line(g, `M${x - 5.5} ${ey + 1.5} Q${x} ${ey - 5} ${x + 5.5} ${ey + 1.5}`, ink, 2.2);
  } else if (mood === "calm") {
    for (const x of [L, R]) line(g, `M${x - 5.5} ${ey - 1} Q${x} ${ey + 3.4} ${x + 5.5} ${ey - 1}`, ink, 2.2);
  } else {
    const o = mood === "worry" || mood === "open" ? 4.8 : 3.8;
    eye(L, o);
    eye(R, o);
  }
  const brow: Record<Mood, [number, number, number]> = {
    // outer height, inner height, arch
    worry: [-9.5, -14, -2], open: [-9.5, -14, -2], smile: [-9, -10.5, -4], calm: [-8, -9.5, -3],
    angry: [-13, -6.5, 0], shout: [-14, -6, 0], look: [-10, -9, -2],
  };
  const [o, i, a] = brow[mood];
  line(g, `M${L - 7} ${ey + o} Q${L} ${ey + (o + i) / 2 + a} ${L + 6} ${ey + i}`, k.beard, 3.2);
  line(g, `M${R + 7} ${ey + o} Q${R} ${ey + (o + i) / 2 + a} ${R - 6} ${ey + i}`, k.beard, 3.2);
  line(g, `M${101 + s} 57 C${103 + s} 63 ${106 + s} 67 ${102 + s} 69.5 Q${99.5 + s} 70.5 ${97.5 + s} 69`, "#8a4d2c", 1.7, 0.8);
  const lip = "#a4503a";
  const m = 80;
  if (mood === "shout") {
    layer(g, oval(103, m + 2, 8, 6.5), "#3a100c", 0);
    g.fillStyle = "#f6ead8";
    g.fillRect(97, m - 3.4, 12, 2.6);
  } else if (mood === "open") {
    layer(g, oval(103, m + 1, 5, 3.6), "#3a100c", 0);
  } else if (mood === "smile") {
    line(g, `M93.5 ${m - 1.4} Q103 ${m + 7} 112.5 ${m - 1.4}`, lip, 2.8);
  } else {
    const c = mood === "calm" ? 2.6 : mood === "worry" ? -3 : -1.4;
    line(g, `M96 ${m} Q103 ${m + c} 110 ${m}`, lip, 2.4);
  }
  // Moustache over the lip.
  layer(g, `M103 73 C97 70 90 74 87 80 C93 78 99 78 103 76 C107 78 113 78 119 80 C116 74 109 70 103 73Z`, k.beard, 1.5);
};

const headFront = (k: Look, mood: Mood): Paint => (g) => {
  const c = vgrad(g, 4, 124, ...k.scarf);
  if (k.head === "hood") {
    layer(g, "M100 5 C64 5 55 38 59 68 C61 90 56 106 50 118 Q100 138 150 118 C144 106 139 90 141 68 C145 38 136 5 100 5Z", c, 0);
    foldLines(g, ["M66 34 C62 62 66 92 60 118", "M134 34 C138 62 134 92 140 118"], "#4b3a1c", 0.25, 2);
    layer(g, oval(102, 62, 30, 37), "#5a4327", 3);
    face(g, k, mood);
    layer(g, "M70 44 C72 20 86 12 101 12 C118 12 132 22 134 44 C122 30 84 30 70 44Z", c, 3);
    line(g, "M72 36 C84 25 120 25 132 36", k.sash, 3.4, 0.85);
    layer(g, "M58 104 C76 118 88 116 100 121 C114 116 126 118 143 104 C146 112 149 115 152 120 Q100 140 48 120 Q54 114 58 104Z", c, 3);
  } else {
    layer(g, "M72 78 C68 98 72 112 66 122 Q100 134 136 122 C130 112 134 98 131 78Z", c, 0);
    face(g, k, mood);
    layer(g, "M69 48 C58 26 80 2 103 2 C128 2 146 26 136 48 C122 36 84 36 69 48Z", c, 4);
    foldLines(g, ["M70 40 C86 20 116 16 134 22", "M74 24 C92 10 118 10 136 36", "M88 38 C100 26 118 26 132 44"], "#2e1405", 0.35, 2.2);
    layer(g, "M132 34 C146 48 150 78 144 104 C138 100 134 90 134 78 C135 62 133 50 128 42Z", c, 3);
  }
};

const headBack = (k: Look): Paint => (g) => {
  const c = vgrad(g, 4, 130, ...k.scarf);
  layer(g, "M100 5 C64 5 55 38 59 68 C61 90 54 110 44 128 Q100 146 156 128 C146 110 139 90 141 68 C145 38 136 5 100 5Z", c, 0);
  foldLines(g, ["M76 24 C68 60 74 100 66 132", "M100 14 C97 60 101 100 99 137", "M124 24 C132 60 126 100 134 132"], "#4b3a1c", 0.28, 2.2);
  line(g, "M63 44 Q100 58 137 44", k.sash, 3.4, 0.85);
};

const armPaint = (k: Look, holds: boolean): Paint => (g) => {
  if (holds) {
    layer(g, oval(56, 199, 8.5, 9.5), k.skin, 0);
    foldLines(g, ["M50 200 L60 202", "M50 196 L60 197"], "#6b3018", 0.4, 1.3);
  } else {
    layer(g, "M49 190 C46 200 48 212 55 214 C62 214 65 203 63 191Z", k.skin, 0);
    foldLines(g, ["M53 203 L54 212", "M58 203 L58 212"], "#6b3018", 0.35, 1.2);
  }
  layer(g, "M86 102 C62 106 50 142 42 186 Q56 199 72 191 C77 160 90 140 94 118Z", vgrad(g, 100, 196, ...k.cloak), 3);
  line(g, "M43 184 Q57 196 71 189", k.trim, 3);
  foldLines(g, ["M76 116 C64 140 58 165 56 190"]);
};

/** Forearm across the body, hand on the heart. */
const armBent = (k: Look): Paint => (g) => {
  layer(g, "M92 137 C98 126 110 124 118 128 C124 131 123 138 117 139 L108 141 C113 143 112 148 106 149 L95 152Z", k.skin, 0);
  foldLines(g, ["M108 134 L119 133", "M107 140 L114 140"], "#6b3018", 0.35, 1.2);
  layer(g, "M86 102 C62 106 46 136 42 158 C42 174 58 180 72 172 L101 155 L93 133 L73 144 C76 132 88 126 94 118Z", vgrad(g, 100, 176, ...k.cloak), 3);
  line(g, "M92 134 L100 155", k.trim, 3);
  foldLines(g, ["M74 116 C62 134 54 150 54 164", "M54 164 L84 150"]);
};

const foot: Paint = (g) => {
  layer(g, "M78 304 C78 298 98 298 99 306 Q100 315 90 315 L74 315 Q72 308 78 304Z", "#7b4a2a", 0);
  line(g, "M74 314 L98 314", "#3e2110", 3);
  line(g, "M82 301 L90 311", "#3e2110", 2);
};

export const flame = (s = 1) => {
  const f = cut({ box: [0, 0, 40, 70], pivot: [20, 66], unit: 0.0115 * s, px: 2, rim: 2, rimColor: "#ff8a2a", depth: 0.03, glow: true }, (g) => {
    layer(g, "M20 2 C26 18 38 28 36 46 C35 60 28 67 20 67 C12 67 5 60 4 46 C3 32 14 22 20 2Z", vgrad(g, 0, 70, "#ff7a1e", "#ffb02e"), 0);
    layer(g, "M21 22 C25 34 31 40 29 51 C28 60 24 64 20 64 C15 64 11 59 11 51 C11 42 18 36 21 22Z", "#ffe27a", 0);
    layer(g, "M20 42 C23 48 25 51 24 57 C23 62 17 62 16 57 C15 52 18 48 20 42Z", "#fffbe0", 0);
  });
  const g = new THREE.Group();
  const h = halo("#ff9a3c", 2.6 * s, 0.6, true);
  h.position.set(0, 0.35 * s, 0.1);
  g.add(f, h);
  return g;
};

export const flicker = (f: THREE.Object3D, t: number, seed: number) => {
  const a = Math.sin(t * 13 + seed * 5) * 0.5 + Math.sin(t * 21.7 + seed * 11) * 0.3 + Math.sin(t * 7.1 + seed) * 0.2;
  f.children[0].scale.set(1 - a * 0.10, 1 + a * 0.16, 1);
  f.children[0].rotation.z = Math.sin(t * 9 + seed * 3) * 0.10;
  f.children[1].scale.setScalar(2.6 * (1 + a * 0.09));
  return 1 + a * 0.14;
};

const torch = () => {
  const g = new THREE.Group();
  const stick = cut({ box: [0, 0, 16, 110], pivot: [8, 70], unit: U, px: 2, rim: 1.6 }, (q) => {
    layer(q, "M5 20 L11 20 L10 108 L6 108Z", vgrad(q, 0, 110, "#8a5a32", "#4e2f18"), 0);
    layer(q, "M2 4 L14 4 L12 26 L4 26Z", "#3a2416", 2);
    line(q, "M3 11 L13 11 M3.5 18 L12.5 18", "#c98a3c", 1.6);
  });
  const f = flame(1);
  f.position.set(0, 0.68, 0.03);
  g.add(stick, f);
  g.userData.flame = f;
  return g;
};

export type Person = {
  root: THREE.Group; // stands on the page; move and turn this
  lean: THREE.Group; // folded and tilted by the spread
  tilt: THREE.Group; // bow and sway from the feet
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  feet: THREE.Mesh[];
  torch?: THREE.Group;
  setMood: (m: Mood) => void;
  /** Hand on the heart (front view only). */
  setBent: (on: boolean) => void;
};

export const person = (
  look: keyof typeof LOOKS,
  o: { back?: boolean; torch?: boolean; moods?: Mood[]; px?: number } = {},
): Person => {
  const k = LOOKS[look];
  const px = o.px ?? 2.4;
  const root = new THREE.Group();
  const lean = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(lean);
  lean.add(tilt);
  const feet = [part([70, 294, 32, 24], [86, 300], foot, 0.02, { px }), part([70, 294, 32, 24], [86, 300], foot, 0.02, { px })];
  feet[1].position.x = -feet[0].position.x + 0.05;
  const body = part([26, 84, 148, 234], [100, FOOT], o.back ? bodyBack(k) : bodyFront(k), 0.08, { px });
  tilt.add(...feet, body);
  const arm = (mirror: boolean, holds: boolean) => {
    const g = new THREE.Group();
    const m = part([38, 98, 60, 120], [80, 114], armPaint(k, holds), 0, { px });
    m.position.set(0, 0, 0);
    g.add(m);
    g.position.set((mirror ? 1 : -1) * 20 * U, (FOOT - 114) * U, o.back ? 0.02 : 0.15);
    g.scale.x = mirror ? -1 : 1;
    tilt.add(g);
    return g;
  };
  const armL = arm(false, false);
  const armR = arm(true, !!o.torch);
  const bent = o.back ? null : part([38, 98, 88, 82], [80, 114], armBent(k), 0, { px });
  if (bent) {
    bent.position.set(0, 0, 0.02);
    bent.visible = false;
    armL.add(bent);
  }
  const setBent = (on: boolean) => {
    if (!bent) return;
    bent.visible = on;
    armL.children[0].visible = !on;
  };
  const head = new THREE.Group();
  head.position.set(0, (FOOT - 104) * U, 0.2);
  const faces = new Map<string, THREE.Mesh>();
  const add = (name: string, p: Paint) => {
    const m = part([40, 0, 120, 146], [100, 104], p, 0, { px });
    m.position.set(0, 0, 0);
    faces.set(name, m);
    head.add(m);
  };
  if (o.back) add("back", headBack(k));
  else (o.moods ?? ["look"]).forEach((m) => add(m, headFront(k, m)));
  tilt.add(head);
  const setMood = (m: string) => {
    if (o.back) return;
    faces.forEach((f, n) => (f.visible = n === m));
  };
  setMood([...faces.keys()][0]);
  let t: THREE.Group | undefined;
  if (o.torch) {
    t = torch();
    t.position.set(-24 * U, -86 * U, 0.05);
    armR.add(t);
  }
  return { root, lean, tilt, head, armL, armR, feet, torch: t, setMood, setBent };
};

/** Walk cycle: k = 0 stands still, 1 full stride. */
export const walk = (p: Person, t: number, k: number, speed = 1.9, seed = 0) => {
  const a = (t * speed + seed) * Math.PI;
  p.tilt.position.y = Math.abs(Math.sin(a)) * 0.10 * k;
  p.tilt.rotation.z = Math.sin(a) * 0.045 * k;
  p.head.rotation.z = -Math.sin(a) * 0.03 * k;
  p.feet[0].position.y = (FOOT - 300) * U + Math.max(0, Math.sin(a)) * 0.12 * k;
  p.feet[1].position.y = (FOOT - 300) * U + Math.max(0, -Math.sin(a)) * 0.12 * k;
  p.armL.rotation.z = Math.sin(a) * 0.12 * k;
  if (!p.torch) p.armR.rotation.z = Math.sin(a) * 0.12 * k;
};

/** Raise the torch arm by `arm` radians; `lean` tips the torch outwards (0 upright, 2 towards the ground). */
export const holdTorch = (p: Person, arm: number, lean: number) => {
  if (!p.torch) return;
  p.armR.rotation.z = arm;
  p.torch.rotation.z = arm + lean;
  // Fire always burns upwards.
  (p.torch.userData.flame as THREE.Group).rotation.z = -lean * 0.92;
};

/** Rasulullah ﷺ: only a silhouette of light seen from behind, turban and cloak. No face, hands or features exist. */
export const lightFigure = (isSeated: boolean) => {
  const root = new THREE.Group();
  const lean = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(lean);
  lean.add(tilt);
  const amber = "rgba(214,140,40,.55)";
  const paint: Paint = (g) => {
    const cx = isSeated ? 112 : 100;
    const cloth = (y0: number, y1: number) => vgrad(g, y0, y1, "#fff6d8", "#ffe7ad", "#fbc86c");
    if (isSeated) {
      layer(g, "M84 96 C54 106 36 132 26 164 C18 188 12 206 10 222 Q112 238 214 222 C212 206 206 188 198 164 C188 132 170 106 140 96 Q112 106 84 96Z", cloth(90, 236), 0);
      foldLines(g, ["M92 124 C78 152 68 190 64 228", "M132 124 C146 152 156 190 160 228", "M62 132 C46 160 38 190 34 222", "M162 132 C178 160 186 190 190 222"], "#d98f2e", 0.4, 2.2);
      line(g, "M12 214 Q112 230 212 214", "#e9a640", 3, 0.7);
    } else {
      layer(g, "M72 92 C46 102 37 130 32 170 C27 220 24 270 22 308 Q100 324 178 308 C176 270 173 220 168 170 C163 130 154 102 128 92 Q100 102 72 92Z", cloth(90, 320), 0);
      foldLines(g, ["M82 126 C72 180 64 250 60 312", "M118 126 C128 180 136 250 140 312", "M54 132 C46 190 42 250 40 306", "M146 132 C154 190 158 250 160 306"], "#d98f2e", 0.4, 2.2);
      line(g, "M23 300 Q100 316 177 300", "#e9a640", 3, 0.7);
    }
    g.save();
    g.translate(cx - 100, isSeated ? 6 : 0);
    layer(g, "M74 48 C75 72 70 86 60 100 Q100 116 140 100 C130 86 125 72 126 48Z", vgrad(g, 46, 110, "#fff3cc", "#ffdf98"), 5, amber);
    layer(g, "M91 52 C87 80 90 116 86 146 L109 146 C108 116 111 80 107 52Z", vgrad(g, 50, 146, "#fffbe8", "#ffe2a0"), 5, amber);
    layer(g, "M64 44 C58 20 78 3 100 3 C122 3 142 20 136 44 C133 57 122 63 100 63 C78 63 67 57 64 44Z", vgrad(g, 2, 62, "#fffdf2", "#ffeab4"), 5, amber);
    foldLines(g, ["M66 38 C82 22 114 16 132 30", "M66 50 C86 32 118 28 135 44", "M78 58 C96 44 120 42 131 52", "M76 18 C88 10 108 8 120 14"], "#d98f2e", 0.5, 2);
    g.restore();
  };
  const m = isSeated
    ? cut({ box: [6, 4, 212, 232], pivot: [112, 226], unit: U * 1.02, rim: 2.2, rimColor: "#fffdf2", glow: true }, paint)
    : cut({ box: [18, 0, 164, 324], pivot: [100, FOOT], unit: U * 1.1, rim: 2.2, rimColor: "#fffdf2", glow: true }, paint);
  // The figure is drawn after its own glow, so the light surrounds it and never washes over it.
  m.renderOrder = 5;
  (m.material as THREE.Material[]).forEach((q) => (q.transparent = true));
  const size = isSeated ? 6.4 : 7.6;
  const h1 = halo("#ffcf7a", size, 0.36, true);
  const h2 = halo("#ffe0a0", size * 0.62, 0.2, true);
  h1.position.set(0, isSeated ? 1.2 : 1.8, 0);
  h2.position.set(0, isSeated ? 1.3 : 2.0, 0);
  tilt.add(m, h1, h2);
  const ground = pool("#ffd27e", isSeated ? 5.4 : 4.4, 0.55);
  root.add(ground);
  /** k dims the glow by day. */
  const light = (t: number, k = 1) => {
    h1.scale.setScalar(size * (1 + 0.05 * Math.sin(t * 1.7) + 0.03 * Math.sin(t * 2.9)));
    h1.material.opacity = 0.36 * k;
    h2.material.opacity = 0.2 * k;
    ground.material.opacity = 0.55 * k;
  };
  return { root, lean, tilt, light };
};

// ---------------------------------------------------------------- Abu Bakar, seated
const hand = (g: G, x: number, y: number, s: number, rot: number, mirror: boolean, skin: string) => {
  g.save();
  g.translate(x, y);
  g.scale(mirror ? -s : s, s);
  g.rotate(rot);
  layer(g, "M-15 -7 C-16 -15 -6 -18 4 -16 C12 -14 15 -7 14 3 C13 10 5 13 -4 11 C-12 9 -15 2 -15 -7Z", skin, 1.6);
  for (let i = 0; i < 4; i++) {
    const p = new Path2D();
    p.roundRect(-1 - i * 0.5, -14 + i * 6.1, 16.5 - Math.abs(i - 1.2) * 1.5, 6.4, 3.1);
    layer(g, p, skin, 2.2);
    line(g, `M${1 - i * 0.4} ${-12.6 + i * 6.1} h${9 - Math.abs(i - 1.2)}`, "#fff", 0.9, 0.22);
    line(g, `M${-1.4 - i * 0.5} ${-8.0 + i * 6.1} h${15 - Math.abs(i - 1.2) * 1.5}`, "#7a3d20", 0.7, 0.55);
  }
  const th = new Path2D("M-9 -13 C-4 -19 5 -20 9 -16.5 C11 -14 8 -11.5 4 -12 C0 -12 -3 -10 -5 -7Z");
  layer(g, th, skin, 1.4);
  line(g, "M5.5 -16.6 Q9 -16 8.6 -14", "#fff", 1, 0.45);
  g.restore();
};

export const seated = () => {
  const k = LOOKS.abuBakar;
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const F = 226;
  const px = 4.6;
  const P = (box: CutOpts["box"], pivot: [number, number], paint: Paint, z: number) => {
    const m = cut({ box, pivot, unit: U * 1.02, px, rim: 1.8, depth: 0.045 }, paint);
    m.position.set((pivot[0] - 112) * U * 1.02, (F - pivot[1]) * U * 1.02, z);
    return m;
  };
  const back = P([8, 80, 210, 150], [112, F], (g) => {
    layer(g, "M60 96 C30 128 14 190 10 222 Q112 236 214 222 C212 188 192 128 164 96 Q112 80 60 96Z", vgrad(g, 90, 230, ...k.cloak), 0);
    line(g, "M12 216 Q112 230 212 216", k.trim, 2.6);
    foldLines(g, ["M46 130 C32 160 26 190 24 220", "M178 130 C192 160 198 190 200 220"]);
  }, 0);
  const torso = new THREE.Group();
  torso.add(P([60, 88, 104, 110], [112, F], (g) => {
    layer(g, "M76 100 C68 130 66 160 68 194 L156 194 C156 160 152 130 146 100 Q112 90 76 100Z", vgrad(g, 96, 194, ...k.robe), 0);
    foldLines(g, ["M98 110 C96 140 96 165 98 190", "M126 110 C128 140 128 165 126 190"]);
  }, 0.07));
  const legs = P([32, 146, 160, 84], [112, F], (g) => {
    const c = vgrad(g, 150, 226, "#f3e8cf", "#bfa678");
    layer(g, "M58 226 C56 214 74 210 82 214 L86 226Z", "#7b4a2a", 0);
    layer(g, "M168 226 C170 214 152 210 144 214 L140 226Z", "#7b4a2a", 0);
    layer(g, "M36 222 C34 184 56 152 84 152 C108 152 116 184 112 222 Q74 230 36 222Z", c, 4);
    layer(g, "M112 222 C108 184 116 152 142 152 C170 152 192 184 190 222 Q152 230 112 222Z", c, 5);
    foldLines(g, ["M58 168 C48 186 46 204 46 220", "M88 158 C84 180 84 200 88 222", "M136 158 C140 180 140 200 136 222", "M168 168 C178 186 180 204 180 220"]);
    line(g, "M38 216 Q74 224 111 217 Q152 224 188 216", k.sash, 2.4, 0.9);
  }, 0.16);
  // The gathered hem he is holding, and both hands: one piece, so it can tremble.
  const hands = P([62, 134, 102, 66], [112, 168], (g) => {
    const c = vgrad(g, 142, 198, "#fff6e0", "#d3bb8c");
    layer(g, "M84 164 C92 152 132 152 140 164 C146 176 138 186 130 197 Q112 190 95 197 C86 186 78 176 84 164Z", c, 0);
    foldLines(g, ["M92 166 C104 172 108 182 104 192", "M132 166 C120 172 116 182 120 192", "M112 158 L112 192", "M100 161 C108 170 110 180 109 191", "M124 161 C116 170 114 180 115 191"], "#6b4a20", 0.32, 1.2);
    line(g, "M95 196 Q112 189 130 196", k.sash, 2, 0.9);
    const s = vgrad(g, 130, 200, "#f0e4c8", "#cdb58a");
    layer(g, "M62 146 C70 140 84 146 92 154 L86 172 C76 172 66 164 62 158Z", s, 3);
    layer(g, "M162 146 C154 140 140 146 132 154 L138 172 C148 172 158 164 162 158Z", s, 3);
    line(g, "M91 154 L86 171", k.trim, 2.2);
    line(g, "M133 154 L138 171", k.trim, 2.2);
    hand(g, 95, 164, 0.92, 0.25, false, k.skin);
    hand(g, 129, 164, 0.92, 0.25, true, k.skin);
  }, 0.30);
  const sleeve = (m: boolean) => P(m ? [122, 98, 56, 74] : [46, 98, 56, 74], [112, F], (g) => {
    if (m) { g.translate(224, 0); g.scale(-1, 1); }
    layer(g, "M80 102 C54 114 46 142 58 160 C66 168 78 168 88 166 L94 150 C84 146 82 134 96 116Z", vgrad(g, 100, 170, ...k.cloak), 0);
    line(g, "M89 165 L94 151", k.trim, 2.4);
    foldLines(g, ["M76 116 C64 130 62 146 70 158"]);
  }, 0.24);
  const head = new THREE.Group();
  head.position.set(0, (F - 104) * U * 1.02, 0.34);
  const faces = new Map<Mood, THREE.Mesh>();
  for (const m of ["worry", "open", "calm", "smile"] as Mood[]) {
    const h = P([40, 0, 120, 146], [100, 104], headFront(k, m), 0);
    h.position.set(0, 0, 0);
    faces.set(m, h);
    head.add(h);
  }
  torso.add(head, sleeve(false), sleeve(true));
  tilt.add(back, torso, legs, hands);
  const setMood = (m: Mood) => faces.forEach((f, n) => (f.visible = n === m));
  setMood("worry");
  return { root, tilt, torso, head, hands, setMood };
};

export const blinkOr = (t: number, m: Mood, seed = 0): Mood =>
  (t + seed) % 3.7 < 0.13 && (m === "worry" || m === "open") ? "calm" : m;

export const nod = (v: number) => smooth(ramp(v, 0.1, 1)) * 0.05;
