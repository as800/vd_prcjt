import * as THREE from "three";
import { G, halo, line, oval, pool, vgrad } from "../PopUp/paper";
import { extra, Extra, lightFigure, LOOKS, Mood, person, Person, seated, stride, walk } from "../PopUp/people";
import { cloud, hanging, house, kaaba, mountain, palm, paperSun, ridge, rock, skyPanel } from "../PopUp/places";
import { curve, dashedPath, facing, Lamp, pebbles, place, speckle, Spread } from "../PopUp/spread";
import { at, clamp01, ease, end, has, lerp, outBack, ramp, smooth, voice } from "../PopUp/time";
import { Verse } from "../PopUp/verse";
import { lyingBilal } from "./people";
import { awning, banner, chain, cuff, dove, masjid, pouch, Rings, shimmer, stairs, thorn, word } from "./props";

type V2 = [number, number];
/** Stands a puppet on the page at size s, looking right (1) or left (-1). */
const stand = (o: { root: THREE.Group }, x: number, z: number, s: number, dir = 1) => {
  place(o.root, x, z);
  o.root.scale.set(s * facing(dir), s, s);
};

/** Someone in a crowd: look, mood, place, size, direction. */
type Folk = [keyof typeof LOOKS, Mood | "back", number, number, number, number, ("heart" | "down")?];

abstract class Day extends Spread {
  private drift: THREE.Group[] = [];
  protected folk: Extra[] = [];

  protected clouds(list: [number, number, number, number][], c0: string, c1: string) {
    list.forEach(([x, y, z, s]) => {
      const c = hanging(cloud(s, c0, c1));
      this.put(c, x, z, { kind: "hang", y, delay: 0.2 });
      this.drift.push(c);
    });
  }

  protected crowd(list: Folk[]) {
    list.forEach(([look, mood, x, z, s, dir, hands]) => {
      const e = extra(look, mood, hands);
      this.walkOn(e, 0.16, 0.55 + ((z + 6) / 12) * 0.6);
      stand(e, x, z, s, dir);
      this.folk.push(e);
    });
  }

  protected idle(t: number, k = 0) {
    this.drift.forEach((c, i) => {
      c.position.x = Math.sin(t * 0.16 + i * 2) * 0.7;
      c.rotation.y = Math.sin(t * 0.4 + i) * 0.16;
    });
    this.folk.forEach((e, i) => stride(e, t, k, 1.6, i * 0.37));
  }

  lamps(): Lamp[] {
    return [];
  }
}

const sand = (g: G, a: string, b: string, c: string, seed: number, dots = ["#fff3cf", "#c98d4c", "#e2ab66"]) => {
  g.fillStyle = vgrad(g, -6.6, 6.6, a, b, c);
  g.fillRect(-10.4, -6.6, 20.8, 13.2);
  speckle(g, seed, 150, dots);
};

const dunes = (g: G, dark: string, light: string) => {
  for (let i = 0; i < 14; i++) {
    const y = -5.6 + i * 0.95;
    line(g, `M-10.4 ${y} C-6 ${y + 0.6} -2 ${y - 0.5} 2 ${y + 0.1} S8 ${y + 0.5} 10.4 ${y - 0.2}`, i % 2 ? light : dark, 0.05, 0.3);
  }
};

/** Head and body answer the voice. */
const speak = (p: Person, v: number, k = 1) => {
  p.head.rotation.z += v * 0.05 * k;
  p.tilt.rotation.z += v * 0.02 * k;
};

const DAYSKY = ["#4fa6d6", "#9fd3e0", "#f6ecc4", "#ffe09a"];

// ---------------------------------------------------------------- 1. Makkah at noon
export class Noon extends Day {
  title = "Makkah di Siang Hari";
  private bilal!: Person;
  private boss!: Person;
  private air = shimmer(17, 4);
  private sun = paperSun();

  /** tall: the two men stand closer, to fit an upright picture. */
  constructor(private tall = false) {
    super();
  }

  ground(g: G) {
    sand(g, "#dda765", "#efca86", "#f6dba0", 2);
    dashedPath(g, "M-4.6 -1.4 C-4 0.6 -2 1.6 0 2.2 S6 1.8 9.9 1.0 M0 2.2 C-3 3.4 -7 3.2 -10 4.2 M0 2.2 C0.8 4 2 5.4 2.6 6.6", 1.2, "#fae3b2", "#b27a3e");
    g.fillStyle = "#fae3b2";
    g.fill(oval(0, 2.3, 3.4, 1.9));
    // The mirage: water that is not there.
    g.save();
    g.globalAlpha = 0.5;
    g.fillStyle = "#a9d6dd";
    for (const [x, y, w] of [[1.6, -4.6, 2.6], [4.4, -4.9, 1.8], [-0.6, -4.9, 1.4]]) g.fill(oval(x, y, w, 0.16));
    g.restore();
    pebbles(g, 5, 90, "#9a6a3c");
  }

  build() {
    this.put(skyPanel(19.6, 8.8, DAYSKY, 5, undefined, 0, 0.04), 0, -6.15, { tilt: 0.1, delay: 0 });
    const sun = new THREE.Group();
    sun.add(...this.sun.parts);
    sun.scale.setScalar(0.8);
    this.put(sun, 5.2, -5.9, { delay: 0.1 });
    sun.position.y = 5.2;
    this.put(ridge(19.4, 3.5, [0.5, 0.75, 0.55, 0.95, 0.7, 0.85, 0.5, 0.9, 0.65, 0.8, 0.45], ["#d39a68", "#a96d44"], 3, { jag: true }), 0, -5.6, { tilt: 0.06, delay: 0.1 });
    this.put(ridge(19.2, 2.2, [0.8, 0.5, 0.7, 0.4, 0.6, 0.45, 0.75, 0.5, 0.9, 0.6, 0.8], ["#eebb7c", "#cd9156"], 8, { jag: true }), 0, -5.1, { tilt: 0.05, delay: 0.18 });
    this.put(this.air.g, 1.5, -4.75, { delay: 0.3, y: 0.25 });
    const H = (x: number, z: number, w: number, h: number, d: number, seed: number, c: string, ry = 0) =>
      this.put(house(w, h, d, seed, c, false), x, z, { kind: "box", ry });
    H(-9.1, -3.6, 1.7, 2.6, 1.6, 3, "#e6b678", 0.25);
    H(-7.3, -4.2, 1.8, 1.8, 1.5, 7, "#f0c98e", 0.1);
    H(-9.3, -1.3, 1.5, 1.7, 1.7, 11, "#dba86a", 0.35);
    H(-9.2, 1.0, 1.4, 1.4, 1.4, 18, "#ecc286", 0.45);
    H(5.8, -3.9, 1.9, 2.0, 1.4, 25, "#efc78a", -0.08);
    H(7.8, -3.3, 1.7, 2.9, 1.6, 33, "#e3b274", -0.25);
    H(9.4, -1.1, 1.5, 2.0, 1.8, 37, "#f1cc92", -0.4);
    this.put(kaaba(), -4.6, -2.9, { kind: "box", ry: 0.22 });
    this.put(palm(3, 1.0), -6.7, -1.9);
    this.put(palm(5, 0.8), 4.0, -3.4);
    this.put(palm(8, 1.0), 9.5, 2.0);
    this.put(palm(12, 0.8), -9.6, 3.2);
    this.put(rock(0.4, 5, ["#a87444", "#d9a468", "#f6d39a"]), 7.2, 4.6, { kind: "box" });
    this.put(rock(0.3, 9, ["#a87444", "#d9a468", "#f6d39a"]), -6.4, 5.2, { kind: "box" });

    this.crowd([
      ["manB", "look", -4.9, 0.6, 0.86, 1], ["elder", "worry", -3.6, -0.3, 0.86, 1], ["womanA", "worry", -5.9, 1.9, 0.82, 1, "heart"],
      ["manA", "angry", 0.2, -0.7, 0.86, -1], ["manC", "look", 1.9, -0.9, 0.86, -1], ["scoutA", "angry", 3.6, -0.2, 0.88, -1],
      ["womanB", "worry", -2.0, -1.0, 0.80, 1], ["boy", "worry", -4.6, 2.3, 0.58, 1], ["scoutB", "angry", 5.6, 0.6, 0.88, -1],
    ]);
    this.bilal = person("bilal", { moods: ["look", "calm", "smile", "up"], px: 3 });
    this.walkOn(this.bilal, 0.18, 0.9);
    this.boss = person("umayyah", { moods: ["angry", "shout"], px: 3 });
    this.walkOn(this.boss, 0.18, 0.2);
  }

  move(t: number) {
    this.idle(t);
    this.air.move(t);
    this.sun.rays.rotation.z = t * 0.08;
    const b = this.bilal;
    stand(b, -1.9, 2.2, 0.92, 1);
    walk(b, t, 0.1, 0.5);
    const faith = has("n1b") ? ease(t, at("n1b") + (at("n1b") - at("g1") > 0.5 ? 2.6 : 0.3), at("n1b") + 3.4) : 0;
    const come = at("come");
    b.setBent(faith > 0.5 && t < at("u1") + 1);
    b.setMood(t > at("u1") ? (voice(t, "u1") > 0.2 || t < end("u1") ? "look" : "calm") : faith > 0.5 && t < come ? "smile" : "look");
    const u = this.boss;
    // He pushes through the crowd and stops an arm's length away.
    const T0 = come - 1.8;
    const T1 = at("u1") - 0.1;
    const k = smooth(ramp(t, T0, T1));
    u.root.visible = t > T0 - 0.9;
    const x = lerp(8.4, this.tall ? 0.9 : 1.7, k);
    stand(u, x, lerp(1.6, 2.4, k), 0.98 * ease(t, T0 - 0.9, T0 - 0.2) + 0.001, -1);
    walk(u, t, k > 0 && k < 1 ? 1 : 0.1, 1.9);
    const v = voice(t, "u1");
    u.setMood(v > 0.3 ? "shout" : "angry");
    const point = ease(t, at("u1") - 0.2, at("u1") + 0.4) * (1 - ease(t, end("u1") + 0.2, end("u1") + 1));
    u.armL.rotation.z = lerp(u.armL.rotation.z, -0.25, point);
    u.armR.rotation.z = lerp(u.armR.rotation.z, 1.55 + v * 0.35, point);
    u.tilt.rotation.z = lerp(u.tilt.rotation.z, 0.07 + v * 0.05, point);
    speak(u, v);
    // Bilal leans back a little, and stays.
    b.tilt.rotation.z += 0.05 * ease(t, at("u1"), at("u1") + 0.6) - 0.05 * ease(t, end("u1") - 1.2, end("u1") + 0.2);
  }
}

// ---------------------------------------------------------------- 2. Under the stone
export class Trial extends Day {
  title = "Ujian di Padang Pasir";
  private b = lyingBilal(1.0, 0.2);
  private boss!: Person;
  private air = shimmer(18, 5, "#fff7d6");
  private sun = paperSun({ rays: "#ffb52e", glow: "#ffcf6a", disc: ["#fffbe0", "#ffd04a"], core: ["#ffffff", "#ffe88a"] });
  private words = [word("أحد", 1.05), word("أحد", 1.05), word("أحد", 2.9)];
  private warm = halo("#ffd98a", 5, 0, true);
  private glow = pool("#ffd27e", 6, 0);

  constructor(private tall = false) {
    super();
  }

  ground(g: G) {
    sand(g, "#eab75f", "#f7d68a", "#fde6ae", 12, ["#fffbe0", "#d99c4c", "#f0bd66"]);
    dunes(g, "#c98a3c", "#fffdea");
    pebbles(g, 15, 70, "#b67c40");
    g.save();
    g.globalAlpha = 0.45;
    g.fillStyle = "#fff8dc";
    g.fill(oval(-2.8, 2.2, 3.4, 1.5));
    g.restore();
  }

  build() {
    this.put(skyPanel(19.6, 9.6, ["#e79a3a", "#f7bd55", "#ffe08a", "#fff3c0"], 15, undefined, 0, 0.04), 0, -6.2, { tilt: 0.08, delay: 0 });
    const s = new THREE.Group();
    s.add(...this.sun.parts);
    s.scale.setScalar(1.22);
    s.position.y = 6.0;
    this.put(s, 0.6, -5.85, { delay: 0.05 });
    this.put(ridge(19.4, 2.9, [0.35, 0.6, 0.9, 0.6, 0.3, 0.45, 0.8, 0.95, 0.6, 0.4], ["#f0b45c", "#d08a3c"], 23, { stripes: true }), 0, -5.3, { tilt: 0.05, delay: 0.12 });
    this.put(ridge(12, 1.7, [0.05, 0.5, 0.85, 0.5, 0.7, 0.3, 0.05], ["#fbd084", "#e2a452"], 27, { stripes: true }), -4.2, -4.5, { tilt: 0.07, delay: 0.25 });
    this.put(ridge(9, 1.3, [0.05, 0.6, 0.9, 0.45, 0.1], ["#fddc98", "#eab25e"], 29, { stripes: true }), 5.8, -4.1, { tilt: 0.07, delay: 0.3 });
    this.put(this.air.g, 0, -4.0, { delay: 0.35, y: 0.3 });
    [[-8.6, -1.6, 0.8, 3], [-9.4, 0.4, 0.5, 5], [8.9, -2.0, 0.9, 7], [9.5, 0.6, 0.5, 9], [-7.4, 4.9, 0.45, 13], [7.6, 5.0, 0.4, 14]].forEach(([x, z, k, n]) =>
      this.put(rock(k, n, ["#a8683a", "#dc9c58", "#ffdc98"]), x, z, { kind: "box" }));
    this.put(thorn(1.1, 3), -6.6, -1.9);
    this.put(thorn(0.8, 6), 7.4, 2.9);
    this.crowd([
      ["scoutA", "look", 4.4, -0.4, 0.92, -1], ["scoutB", "angry", 6.1, 0.4, 0.92, -1],
      ["womanA", "worry", -7.4, 0.2, 0.80, 1, "heart"], ["elder", "worry", -6.1, -0.7, 0.84, 1],
    ]);
    this.put(this.b.root, -2.9, 2.2, { kind: "box", delay: 0.75 });
    this.boss = person("umayyah", { moods: ["angry", "shout", "laugh"], px: 3 });
    this.walkOn(this.boss, 0.18, 0.95);
    this.words.forEach((w) => this.group.add(w.g));
    this.group.add(this.warm);
    this.glow.position.set(-2.8, 0.1, 2.2);
    this.group.add(this.glow);
  }

  private mouth() {
    return this.b.mouth.clone().add(new THREE.Vector3(-2.9, 0, 2.2));
  }

  move(t: number) {
    this.idle(t);
    this.air.move(t);
    this.sun.rays.rotation.z = t * 0.10;
    this.sun.glow.scale.setScalar(13 + Math.sin(t * 1.6) * 0.8);
    const hope = ease(t, at("n2b"), end("n2b"));
    this.b.breathe(t, 1 - hope * 0.5);
    const v = voice(t, "b2");
    this.b.setMood(v > 0.16 ? "ahad" : t < at("n2a") + 3 ? "tired" : t < at("face") && (t + 1) % 3.1 < 0.9 ? "tired" : (t % 4.1) < 0.14 ? "tired" : "up");
    this.b.p.head.rotation.z = Math.sin(t * 0.9) * 0.03 - 0.04;
    const u = this.boss;
    // Umayyah bends over him, then turns away when the word does not change.
    const away = ease(t, at("n2b") + 0.6, at("n2b") + 1.4);
    const go = ramp(t, at("n2b") + 1.2, at("n2b") + 5.2);
    stand(u, lerp(this.tall ? 0.15 : 1.7, 7.8, smooth(go)), lerp(this.tall ? 0.7 : 1.4, 1.0, go), 1.0, lerp(-1, 1, away));
    walk(u, t, go > 0 && go < 1 ? 0.9 : 0.08, 1.7);
    const s = voice(t, "u2");
    const jeer = ease(t, at("u2") - 0.4, at("u2") + 0.2) * (1 - ease(t, end("u2") + 0.3, end("u2") + 1.2));
    u.setMood(s > 0.3 ? "shout" : jeer > 0.4 ? "laugh" : "angry");
    u.tilt.rotation.z = lerp(u.tilt.rotation.z, 0.16, jeer);
    u.armR.rotation.z = lerp(u.armR.rotation.z, 0.95 + s * 0.3, jeer);
    speak(u, s);

    // Each "Ahad" rises from his lips as a word of gold; then one great word stays over him.
    const m = this.mouth();
    const q = at("b2");
    const gap = end("b2") - q - 0.55;
    [q, q + gap].forEach((s0, i) => {
      const k = ramp(t, s0 + 0.05, s0 + 3.0);
      const w = this.words[i];
      w.show(smooth(clamp01(k / 0.15)) * (1 - ease(k, 0.72, 1)));
      // Upright there is room above him, in the wide picture beside his head.
      const [ox, oz, rise] = this.tall ? [-0.15 - i * 0.55, -0.75, 1] : [-1.15 - i * 0.3, -0.35, 0.45];
      w.g.position.set(m.x + ox + Math.sin(k * 4 + i * 2) * 0.12, m.y + 0.35 + k * 0.75 * rise, m.z + oz - k * 0.65 * rise);
      w.g.scale.setScalar(lerp(0.35, 1, outBack(clamp01(k / 0.3))));
    });
    const big = ease(t, at("n2b") + 1.2, at("n2b") + 2.6);
    this.words[2].show(big);
    this.words[2].g.position.set(-2.7, 3.7 + Math.sin(t * 1.1) * 0.08, 0.9);
    this.words[2].g.scale.setScalar(lerp(0.6, 1, big) * (1 + 0.02 * Math.sin(t * 1.7)));
    this.warm.position.set(-2.9, 1.1, 2.2);
    this.warm.material.opacity = 0.30 * hope;
    this.warm.scale.setScalar(5.5 + Math.sin(t * 1.4) * 0.3);
    (this.glow.material as THREE.MeshBasicMaterial).opacity = 0.5 * hope;
  }

  face(cam: THREE.Camera) {
    this.words.forEach((w) => w.g.quaternion.copy(cam.quaternion));
  }
}

// ---------------------------------------------------------------- 3. Abu Bakar comes
const LANE: V2[] = [[-9.3, -1.0], [-6.8, -0.5], [-4.2, -0.9], [-2.0, 0.2], [0.2, 0.9], [1.9, 0.9]];

export class Lane extends Day {
  title = "Abu Bakar Datang";
  private b = lyingBilal(0.88, 0.16);
  private a!: Person;
  private boss!: Person;
  private purse = pouch();
  private path = curve(LANE);

  ground(g: G) {
    sand(g, "#d8a468", "#e8c08a", "#f2d6a4", 31);
    const p = this.path.getPoints(40).map((v, i) => `${i ? "L" : "M"}${v.x} ${v.z}`).join(" ");
    dashedPath(g, p, 1.5, "#f8e2b8", "#a9723e");
    g.fillStyle = "#f8e2b8";
    g.fill(oval(4.0, 1.9, 4.4, 2.6));
    g.strokeStyle = "rgba(169,114,62,.4)";
    g.lineWidth = 0.05;
    for (const k of [0.8, 1]) g.stroke(oval(4.0, 1.9, 4.4 * k, 2.6 * k));
    pebbles(g, 33, 90, "#94643a");
  }

  build() {
    this.put(skyPanel(19.6, 8.6, ["#5fa9d2", "#a8d3da", "#f9e5b8", "#ffd796"], 35, undefined, 0, 0.04), 0, -6.15, { tilt: 0.09, delay: 0 });
    this.put(ridge(19.4, 3.2, [0.6, 0.8, 0.5, 0.9, 0.7, 0.8, 0.6, 0.95, 0.7, 0.85, 0.5], ["#cf9a70", "#a06c4a"], 37, { jag: true }), 0, -5.6, { tilt: 0.05, delay: 0.1 });
    const H = (x: number, z: number, w: number, h: number, d: number, seed: number, c: string, ry = 0) =>
      this.put(house(w, h, d, seed, c, false), x, z, { kind: "box", ry });
    // The lane: tall walls behind it, low roofs in front.
    H(-9.1, -3.6, 1.9, 3.3, 1.7, 3, "#e2b074", 0.08);
    H(-7.1, -3.9, 1.9, 2.6, 1.6, 7, "#efc78c", 0);
    H(-5.0, -3.8, 2.0, 3.6, 1.7, 11, "#d9a568", 0);
    H(-2.8, -4.0, 1.9, 2.8, 1.5, 14, "#ecc084", -0.03);
    H(-0.7, -4.4, 1.8, 2.2, 1.4, 18, "#e0ad70", 0);
    H(-9.0, 2.6, 2.0, 1.1, 1.5, 21, "#edc78e", 0.05);
    H(-6.7, 3.2, 1.9, 0.9, 1.4, 25, "#dca970", 0.05);
    H(1.6, -4.3, 1.8, 2.7, 1.4, 28, "#eec68a", -0.03);
    H(3.7, -4.4, 1.9, 2.0, 1.3, 31, "#dfac6e", -0.06);
    H(5.8, -4.1, 1.8, 3.0, 1.5, 33, "#ebc188", -0.1);
    H(7.8, -3.6, 1.8, 2.3, 1.6, 37, "#dba768", -0.2);
    H(9.4, -1.8, 1.5, 2.6, 1.8, 41, "#efca90", -0.35);
    this.put(awning(1.9, 1.5, "#c8523a", "#f4e3bf"), -7.1, -3.05, { y: 1.95, delay: 0.75 });
    this.put(awning(1.9, 1.4, "#3f8a86", "#f4e3bf"), -2.8, -3.2, { y: 2.1, delay: 0.8 });
    this.put(awning(1.7, 1.2, "#d99a34", "#f4e3bf"), 3.7, -3.7, { y: 1.5, delay: 0.85 });
    this.put(palm(53, 0.95), -3.9, -2.5);
    this.put(palm(55, 0.9), 9.4, 3.6);
    this.put(rock(0.35, 15, ["#a87444", "#d9a468", "#f6d39a"]), -3.6, 4.6, { kind: "box" });
    this.crowd([
      ["manB", "look", 7.1, 0.1, 0.84, -1], ["scoutA", "look", 5.7, -0.9, 0.84, -1], ["manC", "worry", 3.6, -1.3, 0.82, 1],
      ["womanB", "worry", 1.6, -1.5, 0.78, 1, "heart"], ["elder", "worry", 8.6, 1.6, 0.84, -1], ["boy", "worry", 0.4, -0.9, 0.56, 1],
      ["womanA", "look", -6.0, -1.9, 0.78, 1],
    ]);
    this.put(this.b.root, 3.4, 3.5, { kind: "box", delay: 0.85 });
    this.a = person("abuBakar", { moods: ["worry", "look", "open", "smile", "calm"], px: 3 });
    this.walkOn(this.a, 0.18, 0.4);
    this.boss = person("umayyah", { moods: ["angry", "laugh", "look", "shout"], px: 3 });
    this.walkOn(this.boss, 0.18, 0.95);
    this.group.add(this.purse);
  }

  move(t: number) {
    this.idle(t);
    const { a, boss: u } = this;
    // Quick steps through the lane; a halt when he sees Bilal; then up to Umayyah.
    const T0 = at("turn_lorong") + 2.2;
    const T2 = at("a3") - 0.5;
    const see = lerp(T0, T2, 0.62);
    const f = (q: number) => 0.62 * smooth(ramp(q, T0, see)) + 0.38 * smooth(ramp(q, see + Math.min(0.9, (T2 - see) * 0.3), T2));
    const s = f(t);
    const pos = this.path.getPointAt(clamp01(s));
    const going = clamp01((s - f(t - 0.1)) * 90);
    stand(a, pos.x, pos.z, 0.92, 1);
    walk(a, t, going, 2.6);
    a.tilt.rotation.z -= 0.05 * going;
    const v = voice(t, "a3");
    const freed = at("n3b");
    a.setMood(v > 0.15 ? "open" : t > freed + 1 ? "smile" : t > at("gold") ? "calm" : s > 0.3 ? "worry" : "look");
    speak(a, v);

    const g0 = at("gold");
    const L = end("gold") - g0;
    const give = ease(t, g0 + 0.05 * L, g0 + 0.28 * L);
    const pass = ease(t, g0 + 0.32 * L, g0 + 0.5 * L);
    const done = ease(t, g0 + 0.5 * L, g0 + 0.66 * L);
    a.armR.rotation.z = lerp(a.armR.rotation.z, 1.25, Math.max(give * (1 - done), v > 0 ? 0.35 * ease(t, at("a3"), at("a3") + 0.4) * (1 - ease(t, end("a3") - 0.3, end("a3"))) : 0));

    const leave = ramp(t, freed + 0.5, freed + Math.min(4.2, end("n3b") - freed));
    const turn = ease(t, freed + 0.1, freed + 0.6);
    stand(u, lerp(5.2, 10.2, smooth(leave)), lerp(1.3, 0.8, leave), 0.98 * (1 - ease(leave, 0.86, 1)) + 0.001, lerp(-1, 1, turn));
    u.root.visible = leave < 0.995;
    walk(u, t, leave > 0 && leave < 1 ? 1 : 0.08, 1.9);
    const w = voice(t, "u3");
    const laugh = t > at("u3") - 0.1 && t < end("u3") + 0.4;
    u.setMood(laugh ? (t < at("u3") + 1.1 || w < 0.25 ? "laugh" : "shout") : t > g0 && t < freed + 0.6 ? "look" : "angry");
    if (laugh) {
      const ha = t < at("u3") + 1.0 ? Math.sin(t * 24) * 0.02 : 0;
      u.tilt.rotation.z -= 0.05;
      u.tilt.position.y += Math.abs(ha) * 2;
      u.head.rotation.z -= 0.06;
    }
    speak(u, w);
    // He weighs the gold, looks, and nods.
    const hold = pass * (1 - ease(leave, 0.8, 1));
    u.armR.rotation.z = lerp(u.armR.rotation.z, 1.15 + 0.08 * Math.sin(t * 5) * done, Math.max(pass, 0));
    u.head.rotation.z += 0.10 * done * (1 - turn) + 0.06 * Math.sin(ramp(t, g0 + 0.76 * L, g0 + 0.98 * L) * Math.PI * 2) ** 2;

    const hand = (p: Person, sx: number) => {
      const r = p.armR.rotation.z;
      const q = new THREE.Vector3(0.25, -0.98, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), r);
      return new THREE.Vector3(p.root.position.x + sx * (0.21 + q.x) * p.root.scale.y, p.root.position.y + (2.1 + q.y) * p.root.scale.y - 0.12, p.root.position.z + 0.45);
    };
    const from = hand(a, 1);
    const to = hand(u, Math.sign(u.root.scale.x) || 1);
    this.purse.visible = give > 0.05 && hold > -1 && u.root.visible && leave < 0.9;
    this.purse.position.lerpVectors(from, to, pass);
    this.purse.position.y += Math.sin(pass * Math.PI) * 0.5;
    this.purse.scale.setScalar(outBack(clamp01(give * 1.2)));
    this.purse.rotation.z = Math.sin(t * 5) * 0.06 * (pass > 0 && pass < 1 ? 2 : 1);

    // Bought, and set free: the stone rolls away.
    const b = this.b;
    b.breathe(t);
    const off = ramp(t, freed + 0.55 * (end("n3b") - freed), freed + 0.55 * (end("n3b") - freed) + 1.1);
    const e = smooth(off);
    b.stone.position.x = b.rest.x + e * 0.2;
    b.stone.position.z = b.rest.z + e * 1.5;
    b.stone.position.y = lerp(b.stone.position.y, 0.34, off ** 1.6) + Math.sin(e * Math.PI) * 0.35;
    b.stone.rotation.x = e * 3.4;
    b.setMood(off > 0.5 ? "up" : (t + 1) % 3 < 1.2 ? "tired" : "up");
  }
}

// ---------------------------------------------------------------- 4. Free
export class Free extends Day {
  title = "Merdeka";
  private sit = seated("bilal", ["tired", "up", "tears"]);
  private sitHinge = new THREE.Group();
  private b!: Person;
  private a!: Person;
  private sun = paperSun();
  private sunG = new THREE.Group();
  private cuffs = [cuff(), cuff()];
  private link = chain(9);
  private doves: THREE.Group[] = [];

  ground(g: G) {
    sand(g, "#e6b88c", "#f2d2a6", "#fae6c4", 42, ["#fffaf0", "#dba070", "#f0c290"]);
    dunes(g, "#cf9660", "#fffdf4");
    g.save();
    g.globalAlpha = 0.6;
    g.fillStyle = "#fff6dc";
    g.fill(oval(0, 2.0, 4.6, 2.2));
    g.restore();
    pebbles(g, 45, 80, "#b07c50");
    // First green at the edge of the page.
    for (const [x, y] of [[-8.6, 4.4], [8.2, 4.8], [-9.4, 1.6], [9.3, 1.0]]) {
      g.fillStyle = "rgba(143,170,92,.55)";
      g.fill(oval(x, y, 1.1, 0.5));
    }
  }

  build() {
    this.put(skyPanel(19.6, 9.2, ["#6fb1de", "#b9d6e4", "#fbd0b4", "#ffdf9c", "#fff0c0"], 47, undefined, 0, 0.04), 0, -6.2, { tilt: 0.08, delay: 0 });
    this.sunG.add(...this.sun.parts);
    this.put(this.sunG, 0.2, -5.8, { delay: 0 });
    this.put(ridge(19.4, 2.9, [0.7, 0.9, 0.6, 0.7, 0.4, 0.35, 0.3, 0.6, 0.75, 0.9, 0.6], ["#cda1a6", "#a97f8c"], 49, { jag: true }), 0, -5.35, { tilt: 0.05, delay: 0.1 });
    this.put(ridge(19.2, 1.7, [0.9, 0.6, 0.75, 0.35, 0.2, 0.2, 0.25, 0.5, 0.8, 0.6, 0.9], ["#f3c795", "#dca068"], 51, { stripes: true }), 0, -4.7, { tilt: 0.06, delay: 0.2 });
    const H = (x: number, z: number, w: number, h: number, d: number, s: number, c: string, ry: number) =>
      this.put(house(w, h, d, s, c, false), x, z, { kind: "box", ry });
    H(-9.0, -3.2, 1.6, 2.1, 1.5, 61, "#f0cb98", 0.3);
    H(-7.3, -3.9, 1.5, 1.5, 1.3, 64, "#e6b985", 0.15);
    H(9.1, -3.2, 1.6, 1.9, 1.5, 67, "#eec48e", -0.3);
    H(7.4, -3.9, 1.5, 1.3, 1.3, 69, "#f3d2a2", -0.15);
    this.put(palm(71, 1.05), -6.6, -1.9);
    this.put(palm(73, 0.9), -9.4, 0.6);
    this.put(palm(75, 1.0), 6.9, -1.8);
    this.put(palm(77, 0.85), 9.5, 0.2);
    this.put(rock(0.5, 21, ["#6d5a50", "#a08a78", "#d6c2a8"], 0.8), -4.9, 3.6, { kind: "box" });
    this.clouds([[-6.4, 7.7, -4.4, 3.2], [5.8, 7.9, -4.8, 3.0]], "#fffdf6", "#fbd8c0");
    this.sitHinge.add(this.sit.root);
    this.put(this.sitHinge, -1.8, 2.3, { delay: 0.7, tilt: 0.2 });
    this.cuffs.forEach((c) => c.scale.setScalar(1.15));
    this.group.add(this.link.g, ...this.cuffs);
    this.b = person("bilal", { moods: ["tears", "smile", "calm", "open"], px: 3.2 });
    this.group.add(this.b.root);
    this.b.lean.rotation.x = -0.18;
    this.a = person("abuBakar", { moods: ["worry", "smile", "open", "calm"], px: 3.2 });
    this.walkOn(this.a, 0.18, 0.9);
    for (let i = 0; i < 6; i++) {
      const d = dove(0.9);
      this.group.add(d);
      this.doves.push(d);
    }
  }

  move(t: number) {
    this.idle(t);
    const c0 = at("chain");
    const C = end("chain") - c0;
    const rise = smooth(ramp(t, at("turn_merdeka") + 2.0, end("rise") + 3));
    this.sunG.position.set(0, lerp(1.6, 5.2, rise), 0);
    this.sun.rays.rotation.z = t * 0.09;
    this.sun.glow.scale.setScalar(9 + rise * 4);

    // The irons shake, open, and fall into the sand.
    const drop = ramp(t, c0 + 0.56 * C, c0 + 0.56 * C + 0.42);
    const shake = Math.sin(t * 34) * 0.03 * ease(t, c0 + 0.22 * C, c0 + 0.32 * C) * (1 - ease(t, c0 + 0.42 * C, c0 + 0.5 * C));
    const up = ramp(t, at("rise") + 0.1, at("rise") + 0.9);
    this.sit.tilt.rotation.z = Math.sin(t * 0.9) * 0.01;
    this.sit.head.rotation.z = lerp(0.07, -0.02, ease(t, c0 + 0.6 * C, c0 + C)) + Math.sin(t * 1.1) * 0.02;
    this.sit.setMood(t < c0 + 0.6 * C ? "tired" : "tears");
    this.sit.hands.rotation.z = shake * 0.5;
    this.sitHinge.rotation.x = -1.5 * up * up;
    this.sitHinge.visible = up < 0.98;
    this.cuffs.forEach((c, i) => {
      const s = i ? 1 : -1;
      c.position.set(-1.8 + s * (0.33 + drop * 0.35), lerp(0.73 + shake, 0.08, drop * drop), 2.58 + drop * 0.65);
      c.rotation.set(0.5 + drop * 1.1, s * 0.8 * (1 - drop), drop * s);
    });
    const base = new THREE.Vector3(-1.8, 0.62, 2.3 + 0.42);
    const open = smooth(drop);
    const A = new THREE.Vector3(-0.30 - open * 0.30, lerp(0.05 + shake, -0.55, drop * drop), 0.12 + open * 0.55);
    const B = new THREE.Vector3(0.30 + open * 0.35, lerp(0.05 - shake, -0.55, drop * drop), 0.12 + open * 0.50);
    const M = new THREE.Vector3(shake, lerp(-0.42, -0.56, drop), 0.25 + open * 0.75);
    this.link.lay(new THREE.QuadraticBezierCurve3(A.add(base), M.add(base), B.add(base)));
    const shown = ease(t, at("turn_merdeka") + 2.5, at("turn_merdeka") + 2.9) * (1 - ease(t, at("turn_madinah"), at("turn_madinah") + 0.3));
    for (const o of [this.link.g, ...this.cuffs]) o.visible = shown > 0.4;

    const b = this.b;
    const s = outBack(ramp(t, at("rise") + 0.55, at("rise") + 1.5));
    const gone = ramp(t, at("turn_madinah") + 0.1, at("turn_madinah") + 0.55);
    b.root.visible = t > at("rise") + 0.55 && gone < 1;
    place(b.root, -1.8, 2.2);
    b.root.scale.setScalar(0.95);
    b.lean.rotation.x = -(1 - s) * 1.4 - 0.18 - gone * 1.4;
    walk(b, t, 0.08, 0.5);
    const v = voice(t, "b4");
    b.setMood(t > at("a4") + 1.5 ? "smile" : "tears");
    b.setBent(t > at("b4") - 0.2);
    speak(b, v);
    b.head.rotation.z += 0.05 * ease(t, at("b4"), at("b4") + 0.6);

    const a = this.a;
    // Abu Bakar comes near and gives him a hand.
    const near = ease(t, c0 + 0.5 * C, at("rise") + 0.3);
    stand(a, lerp(2.4, 0.75, near), 2.1, 0.95, -1);
    walk(a, t, near > 0 && near < 1 ? 0.9 : 0.08, 1.7);
    const w = voice(t, "a4");
    a.setMood(w > 0.18 ? "open" : t > at("rise") + 0.8 ? "smile" : "worry");
    speak(a, w);
    const help = ease(t, at("rise") - 0.3, at("rise") + 0.4);
    a.armR.rotation.z = lerp(a.armR.rotation.z, 1.05 + w * 0.12, help);

    const D = at("doves") - 0.6;
    this.doves.forEach((d, i) => {
      const u = ramp(t, D + i * 0.22, D + i * 0.22 + 4.4);
      d.visible = u > 0 && u < 1;
      const side = i % 2 ? 1 : -1;
      d.position.set(lerp(side * (0.6 + i * 0.25), side * (3.5 + i * 1.3), u), lerp(0.4, 9.2, u ** 0.9), lerp(2.6, -2.4 - i * 0.4, u));
      d.rotation.set(0.75, -side * 0.55, side * 0.15);
      const f = Math.sin(t * 19 + i * 1.7) * 0.75 + 0.15;
      d.children[0].rotation.z = -f;
      d.children[1].rotation.z = f;
      d.scale.setScalar(smooth(clamp01(u * 8)));
    });
  }
}

// ---------------------------------------------------------------- 5. The first call
const ROOF = { x: 5.0, z: -1.5, h: 2.15, w: 2.5, d: 2.0 };
const STEPS = { x: ROOF.x + ROOF.w / 2, w: 2.1 };

export class Madinah extends Day {
  title = "Adzan di Madinah";
  private r!: ReturnType<typeof lightFigure>;
  private front!: Person;
  private back!: Person;
  private rings = new Rings(5, 9.5);
  private aura = halo("#ffe2a0", 4, 0, true);
  private flock: { e: Extra; a: V2; b: V2; s: number }[] = [];

  ground(g: G) {
    sand(g, "#d9b27c", "#e9c993", "#f3dcae", 52, ["#fff6d8", "#c08e54", "#e0b272"]);
    dashedPath(g, "M-2.8 0.6 C-2.6 2.2 -1 3.2 1.4 3.2 S7 3.6 9.9 2.6 M1.4 3.2 C0.2 4.6 -0.8 5.4 -1.2 6.6 M-1.4 3 C-4.4 3.8 -7.6 3 -10 4.0 M6.6 3.3 C7.6 1.8 8.2 0.6 7.6 -1.0", 1.15, "#f9e6bd", "#a97f48");
    g.save();
    g.fillStyle = "#93aa5e";
    for (const [x, y, a, b] of [[-8.6, -4.4, 2.4, 1.2], [8.8, -4.6, 2.4, 1.2], [-9.2, 5.4, 1.8, 0.9], [9.0, 5.6, 1.9, 0.9], [2.0, -4.8, 2.2, 0.8]]) {
      g.globalAlpha = 0.55;
      g.fill(oval(x, y, a, b));
    }
    g.restore();
    pebbles(g, 55, 70, "#a07444");
  }

  build() {
    this.put(skyPanel(19.6, 9.0, ["#5c86c4", "#a9b4d0", "#f4b48e", "#ffcf8a", "#ffe9b4"], 57, undefined, 0, 0.04), 0, -6.2, { tilt: 0.08, delay: 0 });
    this.put(ridge(19.4, 2.6, [0.5, 0.8, 0.6, 0.9, 0.7, 0.5, 0.6, 0.85, 0.7, 0.9, 0.5], ["#a88ba0", "#83687f"], 59, { jag: true }), 0, -5.6, { tilt: 0.05, delay: 0.1 });
    const P = (x: number, z: number, s: number, n: number) => this.put(palm(n, s), x, z);
    P(-9.3, -4.4, 1.15, 71); P(-7.6, -5.0, 1.0, 73); P(-0.2, -4.7, 1.1, 75); P(1.5, -4.9, 0.95, 77); P(3.2, -4.7, 1.05, 79);
    P(9.5, -4.6, 1.15, 81); P(-9.6, 0.9, 1.0, 83); P(9.6, 0.9, 0.95, 85); P(-9.4, 5.2, 0.8, 87); P(9.5, 5.2, 0.8, 89);
    this.put(masjid(7.6, 3.6, 1.3), -4.0, -2.0, { kind: "box", delay: 0.35 });
    const H = (x: number, z: number, w: number, h: number, d: number, s: number, c: string, ry = 0) =>
      this.put(house(w, h, d, s, c, true), x, z, { kind: "box", ry });
    // Simple houses in a neat row.
    H(4.6, -4.1, 1.5, 1.25, 1.2, 61, "#ecc58c");
    H(6.4, -4.2, 1.5, 1.45, 1.2, 64, "#dfb277");
    H(8.2, -4.1, 1.5, 1.25, 1.2, 67, "#f0cd98");
    H(ROOF.x, ROOF.z, ROOF.w, ROOF.h - 0.12, ROOF.d, 69, "#e9c086");
    this.put(stairs(7, STEPS.w, ROOF.h, 1.0, 5), STEPS.x, ROOF.z + 0.1, { kind: "box", delay: 0.6 });
    this.clouds([[-5.4, 7.8, -4.6, 3.2], [2.6, 8.2, -5.0, 2.6], [7.8, 7.4, -4.0, 2.8]], "#fff4e0", "#f2b99a");

    this.crowd([
      ["abuBakar", "smile", -5.4, 0.9, 0.74, 1], ["manC", "calm", -6.7, 1.5, 0.74, 1], ["elder", "smile", -4.3, 0.5, 0.74, 1, "heart"],
      ["manA", "look", -0.6, 0.7, 0.74, -1],
    ]);
    this.r = lightFigure(false);
    this.walkOn(this.r, 0.18, 0.8);
    this.front = person("bilalFree", { moods: ["look", "smile", "calm"], px: 2.8 });
    this.back = person("bilalFree", { back: true, ears: true, px: 2.8 });
    this.walkOn(this.front, 0.18, 0.9);
    this.group.add(this.back.root);
    this.back.lean.rotation.x = -0.14;
    this.rings.group.position.set(ROOF.x, ROOF.h + 1.9, ROOF.z);
    this.aura.position.set(ROOF.x, ROOF.h + 1.5, ROOF.z - 0.2);
    this.group.add(this.rings.group, this.aura);

    // They leave their houses and walk to the mosque.
    const F: [keyof typeof LOOKS, Mood, V2, V2, number][] = [
      ["womanB", "smile", [8.4, -2.6], [1.0, 2.3], 0.70], ["boy", "smile", [7.6, -2.5], [0.2, 2.9], 0.50],
      ["manB", "calm", [9.6, 3.0], [0.0, 1.6], 0.74], ["manC", "smile", [9.9, 3.7], [1.8, 3.6], 0.74],
      ["elder", "calm", [-9.8, 4.2], [-5.4, 2.3], 0.74], ["womanA", "smile", [-9.9, 3.3], [-6.6, 2.7], 0.70],
      ["manA", "smile", [-1.3, 6.4], [-1.6, 3.5], 0.76], ["boy", "smile", [-9.9, 5.0], [-4.4, 3.3], 0.50],
      ["scoutB", "calm", [3.4, 6.3], [1.0, 4.4], 0.76],
    ];
    F.forEach(([look, mood, a, b, s]) => {
      const e = extra(look, mood);
      this.group.add(e.root);
      e.lean.rotation.x = -0.16;
      this.flock.push({ e, a, b, s });
    });
  }

  move(t: number) {
    this.idle(t);
    const { front: f, back: b } = this;
    const call = at("azan5");
    const c0 = at("climb");
    const C = end("climb") - c0;
    // The figure of light is seen from behind; it only glows with the words.
    const v5 = voice(t, "r5");
    place(this.r.root, -2.7, 2.2);
    this.r.root.scale.setScalar(0.80);
    this.r.tilt.rotation.z = Math.sin(t * 0.7) * 0.008;
    this.r.light(t, 0.62 + 0.45 * v5);

    // Bilal listens, bows his head, goes to the steps, up, and turns to the open sky.
    const w = ramp(t, c0 + 0.02 * C - (C < 4 ? 0.7 : 0), c0 + 0.50 * C);
    const st = ramp(t, c0 + 0.50 * C, c0 + 0.90 * C);
    const onRoof = ramp(t, c0 + 0.90 * C, end("climb") + 0.2);
    const way = curve([[0.7, 1.9], [3.4, 2.0], [6.4, 1.3], [8.6, -0.3], [STEPS.x + STEPS.w + 0.2, ROOF.z + 0.4]]);
    const S = 0.78;
    let x: number, y = 0, z: number, dir: number;
    if (st <= 0) {
      const p = way.getPointAt(smooth(w));
      [x, z] = [p.x, p.z];
      dir = w > 0 ? lerp(-1, 1, clamp01(w * 9)) : -1;
    } else {
      const k = onRoof > 0 ? 1 : st;
      x = lerp(STEPS.x + STEPS.w + 0.2, STEPS.x - 0.2, k) - onRoof * (ROOF.w / 2 - 0.2);
      z = lerp(ROOF.z + 0.4, ROOF.z + 0.15, k);
      y = Math.min(ROOF.h, Math.ceil(k * 7) / 7 * ROOF.h);
      dir = lerp(1, -1, clamp01(st * 8));
    }
    // On the roof he turns his back to us: the front folds to an edge, the back opens from it.
    const spin = ramp(t, end("climb") - 0.25, end("climb") + 0.45);
    f.root.visible = spin < 0.5;
    b.root.visible = spin >= 0.5 && t < at("turn_fathu") + 0.55;
    const moving = (w > 0 && w < 1) || (st > 0 && st < 1) || (onRoof > 0 && onRoof < 1);
    for (const p of [f, b]) {
      stand(p, x, z, S, dir * Math.max(0.05, Math.abs(1 - spin * 2)));
      p.root.position.y += y;
      walk(p, t, moving ? 1 : 0.06, C < 4 ? 2.8 : 2.1);
    }
    const heart = t > at("r5") + 0.4 && w <= 0;
    f.setBent(heart);
    f.setMood(t < at("r5") ? "look" : t < c0 ? "calm" : "smile");
    f.head.rotation.z += 0.10 * ease(t, end("r5") - 0.8, end("r5")) * (1 - clamp01(w * 6));
    const breath = ease(t, at("breath") + 0.3, call - 0.1) * (1 - ease(t, call, call + 0.5));
    const lift = ease(t, call - 0.9, call - 0.35) * (1 - ease(t, end("azan5") + 0.2, end("azan5") + 0.9));
    b.setEars(lift > 0.5);
    b.tilt.scale.y = 1 + 0.035 * breath;
    b.head.position.y = (316 - 104) * 0.0104 + 0.04 * breath;
    const fold = 1 - ramp(t, at("turn_fathu") + 0.1, at("turn_fathu") + 0.5);
    b.lean.scale.y = Math.max(0.01, fold);
    b.lean.rotation.x = -0.14 - (1 - fold) * 1.3;
    const v = voice(t, "azan5");
    const on = ease(t, call, call + 0.6) * (1 - ease(t, end("azan5"), end("azan5") + 1.6));
    this.rings.move(Math.max(0, t - call), on * (0.65 + 0.35 * v));
    this.aura.material.opacity = 0.34 * on * (0.8 + 0.3 * v);
    this.aura.scale.setScalar(4.4 + v * 0.8);

    this.flock.forEach(({ e, a, b: q, s }, i) => {
      const T = call + 1.6 + i * 0.55;
      const k = ramp(t, T, T + 7.5 + (i % 3));
      const born = ease(t, T - 0.3, T + 0.2) * (1 - ramp(t, at("turn_fathu") + 0.05, at("turn_fathu") + 0.45));
      e.root.visible = born > 0.01;
      const p = curve([a, [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2 + (i % 2 ? 0.5 : -0.3)], q]).getPointAt(smooth(k));
      stand(e, p.x, p.z, s, q[0] > a[0] ? 1 : -1);
      e.root.scale.y = s * Math.max(0.01, born);
      stride(e, t, k > 0 && k < 1 ? 1 : 0, 1.9 + (i % 3) * 0.2, i * 0.4);
    });
  }

  lamps(): Lamp[] {
    const p = this.r.root.position;
    return [{ pos: new THREE.Vector3(p.x, 1.9, p.z + 0.9), color: "#ffe2a0", power: 5 }];
  }
}

// ---------------------------------------------------------------- 6. The day Makkah opened
const KAABA = 1.34;
const TOP = 2.6 * KAABA;

export class Victory extends Day {
  title = "Hari Kemenangan";
  private r!: ReturnType<typeof lightFigure>;
  private b!: Person;
  private rings = new Rings(6, 11);
  private aura = halo("#ffe2a0", 5, 0, true);
  private come: { e: Extra; a: V2; b: V2; s: number }[] = [];
  private flags: { o: THREE.Group; a: V2; b: V2 }[] = [];

  ground(g: G) {
    sand(g, "#e2b782", "#f0d09e", "#f8e2b8", 62, ["#fffaf0", "#c9955c", "#e8ba7e"]);
    g.fillStyle = "#fbecca";
    g.fill(oval(0, -0.6, 6.2, 3.9));
    g.strokeStyle = "rgba(170,120,66,.45)";
    g.lineWidth = 0.05;
    for (const k of [0.62, 0.74, 0.86, 1]) g.stroke(oval(0, -0.6, 6.2 * k, 3.9 * k));
    dashedPath(g, "M-10 5.6 C-6.6 5.4 -4.6 4.2 -3.0 2.8 M10 5.6 C6.6 5.4 4.6 4.2 3.0 2.8", 1.2, "#fbecca", "#b5834a");
    pebbles(g, 65, 70, "#a87a48");
  }

  build() {
    this.put(skyPanel(19.6, 9.4, ["#3f97d8", "#8fcdee", "#e2f1ea", "#fff0c2"], 67, undefined, 0, 0.04), 0, -6.25, { tilt: 0.08, delay: 0 });
    const rock4 = ["#9a6a4c", "#c8936a", "#eec394", "#ffe9c4"];
    this.put(mountain(8.4, 4.6, 2.4, 6, rock4), -6.4, -4.9, { kind: "box", delay: 0.1 });
    this.put(mountain(8.8, 5.0, 2.4, 9, rock4), 6.2, -4.9, { kind: "box", delay: 0.15 });
    this.put(mountain(6.4, 3.2, 1.8, 14, rock4), 0.2, -5.3, { kind: "box", delay: 0.05 });
    const H = (x: number, z: number, w: number, h: number, d: number, s: number, c: string, ry = 0) =>
      this.put(house(w, h, d, s, c, false), x, z, { kind: "box", ry });
    H(-9.3, -2.2, 1.6, 1.9, 1.5, 3, "#f0ca92", 0.35);
    H(-9.4, 0.0, 1.4, 1.4, 1.5, 7, "#e4b57a", 0.4);
    H(-7.6, -3.3, 1.5, 1.4, 1.2, 11, "#f3d29e", 0.2);
    H(9.3, -2.2, 1.6, 2.1, 1.5, 14, "#ebc288", -0.35);
    H(9.4, 0.1, 1.4, 1.5, 1.5, 18, "#f2cf9a", -0.4);
    H(7.6, -3.3, 1.5, 1.5, 1.2, 21, "#dfb076", -0.2);
    const k = kaaba();
    k.scale.setScalar(KAABA);
    this.put(k, 0, -1.7, { kind: "box", ry: 0.12, y: -0.05, delay: 0.5 });
    this.clouds([[-7.2, 7.6, -4.2, 3.4], [6.9, 7.9, -4.4, 3.2], [2.4, 8.8, -5.2, 2.4]], "#ffffff", "#dcecf2");

    // Some of them once stood around the stone in the desert.
    this.crowd([
      ["scoutA", "worry", 4.1, -0.7, 0.72, -1], ["scoutB", "open", 5.3, 0.1, 0.72, -1], ["manB", "open", -3.9, -0.9, 0.72, 1],
      ["womanA", "smile", -5.2, -0.1, 0.68, 1, "heart"], ["elder", "smile", -6.6, 0.8, 0.72, 1], ["womanB", "smile", 6.6, 1.0, 0.68, -1, "heart"],
      ["boy", "smile", -4.3, 0.8, 0.46, 1], ["boy", "open", 4.4, 1.0, 0.46, -1],
    ]);
    const F: [keyof typeof LOOKS, Mood | "back", V2, V2, number][] = [
      ["manA", "smile", [-10, 5.6], [-6.4, 2.6], 0.76], ["manC", "back", [-9.4, 6.2], [-4.6, 3.5], 0.78],
      ["bilalFree", "back", [0, 0], [0, 0], 0], ["elder", "back", [10, 5.4], [5.4, 3.0], 0.78],
      ["manC", "smile", [10, 6.0], [7.4, 2.9], 0.76], ["manB", "back", [9.6, 6.4], [3.6, 4.0], 0.8],
      ["womanB", "back", [-10, 6.4], [-6.4, 4.5], 0.74], ["manA", "back", [10, 6.4], [6.4, 4.6], 0.8],
    ];
    F.filter((f) => f[4] > 0).forEach(([look, mood, a, b, s]) => {
      const e = extra(look, mood);
      this.group.add(e.root);
      e.lean.rotation.x = -0.16;
      this.come.push({ e, a, b, s });
    });
    const abu = extra("abuBakar", "back");
    this.walkOn(abu, 0.16, 0.95);
    stand(abu, -0.2, 3.7, 0.78, 1);
    this.folk.push(abu);
    ([["#fbf6e6", "#dccfa6", [-10, 5.0], [-7.6, 2.0]], ["#3f8f6c", "#256048", [10, 5.0], [8.4, 2.2]]] as [string, string, V2, V2][]).forEach(([c, d, a, b]) => {
      const o = banner(c, d, 3.1);
      this.group.add(o);
      this.flags.push({ o, a, b });
    });
    this.r = lightFigure(false);
    this.walkOn(this.r, 0.18, 0.85);
    this.b = person("bilalFree", { moods: ["calm", "sing", "smile"], ears: true, px: 3.2 });
    this.group.add(this.b.root);
    this.rings.group.position.set(0, TOP + 1.9, -1.6);
    this.aura.position.set(0, TOP + 1.5, -1.8);
    this.group.add(this.rings.group, this.aura);
  }

  move(t: number) {
    const T = at("enter");
    this.idle(t);
    this.folk.forEach((e, i) => {
      // Gladness: small hops while they cheer, stillness during the call.
      const joy = (1 - ease(t, at("top"), at("azan6"))) * 0.9;
      e.tilt.position.y += Math.abs(Math.sin(t * 3.1 + i * 1.3)) * 0.07 * joy;
    });
    place(this.r.root, -2.0, 3.2);
    this.r.root.scale.setScalar(0.84);
    this.r.light(t, 0.6);
    const gone = 1 - ramp(t, at("turn_senja") + 0.05, at("turn_senja") + 0.45);
    this.come.forEach(({ e, a, b, s }, i) => {
      const t0 = T - 1.0 + i * 0.25;
      const k = ramp(t, t0, t0 + 6.5);
      const born = ease(t, t0 - 0.4, t0) * gone;
      e.root.visible = born > 0.01;
      const q = smooth(k);
      stand(e, lerp(a[0], b[0], q), lerp(a[1], b[1], q), s, b[0] > 0 ? -1 : 1);
      e.root.scale.y = s * Math.max(0.01, born);
      stride(e, t, k < 1 ? 0.9 : 0, 1.7, i * 0.4);
    });
    this.flags.forEach(({ o, a, b }, i) => {
      const k = smooth(ramp(t, T - 0.8, T + 5));
      const born = ease(t, T - 1.2, T - 0.8) * gone;
      o.visible = born > 0.01;
      place(o, lerp(a[0], b[0], k), lerp(a[1], b[1], k));
      o.scale.set(i ? -1 : 1, Math.max(0.01, born), 1);
      o.rotation.z = Math.sin(t * 1.7 + i) * 0.04;
      (o.userData.flag as THREE.Mesh).rotation.y = Math.sin(t * 2.3 + i) * 0.28;
    });

    // Up from behind the Ka'bah, then his hands go to his ears.
    const b = this.b;
    const t0 = Math.max(at("top") - 2.6, at("n6a") + 0.62 * (end("n6a") - at("n6a")));
    const up = ramp(t, t0, Math.min(t0 + 2.4, at("azan6") - 0.7));
    const call = at("azan6");
    b.root.visible = up > 0 && gone > 0.02;
    b.root.position.set(0, lerp(TOP - 2.6, TOP - 0.05, smooth(clamp01(up / 0.7))), lerp(-3.6, -1.75, smooth(clamp01((up - 0.55) / 0.45))));
    b.root.scale.set(0.86, 0.86 * gone, 0.86);
    b.lean.rotation.x = -0.14 - (1 - gone) * 1.2;
    walk(b, t, up > 0 && up < 1 ? 0.8 : 0.05, 1.9);
    const v = voice(t, "azan6");
    const lift = t > call - 0.45 && t < end("azan6") + 0.6;
    b.setEars(lift);
    b.setBent(t > at("n6b") + 0.4);
    b.setMood(v > 0.12 && lift ? "sing" : t > at("n6b") ? "smile" : "calm");
    b.head.rotation.z += Math.sin(t * 0.9) * 0.02 * (lift ? 1 : 0);
    const on = ease(t, call, call + 0.6) * (1 - ease(t, end("azan6") + 1.0, end("azan6") + 3.4));
    this.rings.move(Math.max(0, t - call), on * (0.7 + 0.3 * v));
    this.aura.material.opacity = 0.36 * on * (0.8 + 0.3 * v) + 0.12 * ease(t, at("n6b"), at("n6b") + 1) * gone;
    this.aura.scale.setScalar(5 + v);
  }

  lamps(): Lamp[] {
    const p = this.r.root.position;
    return [{ pos: new THREE.Vector3(p.x, 2, p.z + 1), color: "#ffe2a0", power: 3 }];
  }
}

// ---------------------------------------------------------------- 7. Sunset
export class Sunset extends Day {
  title = "Suara Ahad";
  private back!: Person;
  private front!: Person;
  private sun = paperSun({ rays: "#ff9a4a", disc: ["#ffe9a8", "#ff8a3c"], core: ["#fff2c0", "#ffb054"], glow: "#ff8a4a" });
  private sunG = new THREE.Group();
  private birds: THREE.Group[] = [];
  private verse: Verse;

  constructor(tall = false) {
    super();
    this.verse = new Verse(
      tall
        ? { w: 84, h: 90, size: 7.0, lines: ["“Sesungguhnya yang", "paling mulia di", "antara kamu di sisi", "Allah ialah yang", "paling bertakwa.”"], top: -31.5, step: 12, foot: 32.5, tail: 34 }
        : { w: 152, h: 58, size: 7.4, lines: ["“Sesungguhnya yang paling mulia", "di antara kamu di sisi Allah", "ialah yang paling bertakwa.”"], top: -15.2, step: 11.2, foot: 19.6, tail: 54 },
      "QS. Al-Hujurat: 13", tall ? 0.6 : 0, 28,
    );
  }

  ground(g: G) {
    sand(g, "#c9835c", "#e2a672", "#f2c890", 72, ["#ffe9c0", "#a8623c", "#d98f5c"]);
    dunes(g, "#a8623c", "#ffe6b8");
    // The light of the sun on the sand.
    const q = g.createRadialGradient(0.4, -5.4, 0.4, 0.4, -5.4, 9);
    q.addColorStop(0, "rgba(255,226,150,.75)");
    q.addColorStop(1, "rgba(255,190,110,0)");
    g.fillStyle = q;
    g.fillRect(-10.4, -6.6, 20.8, 13.2);
    dashedPath(g, "M-1.6 6.6 C-2.4 4.6 -2.8 3.4 -2.6 2.2", 1.1, "#fbdca8", "#a8623c");
    pebbles(g, 75, 80, "#94552f");
  }

  build() {
    this.put(skyPanel(19.6, 9.6, ["#4c4a90", "#9a5c94", "#e87a6a", "#ffab5e", "#ffd98a"], 77, undefined, 26, 0.04), 0, -6.25, { tilt: 0.08, delay: 0 });
    this.sunG.add(...this.sun.parts);
    this.put(this.sunG, 0.4, -5.85, { delay: 0 });
    this.put(ridge(19.4, 3.0, [0.6, 0.85, 0.6, 0.8, 0.45, 0.3, 0.35, 0.55, 0.85, 0.65, 0.9], ["#8a5a86", "#643f68"], 79, { jag: true }), 0, -5.4, { tilt: 0.05, delay: 0.1 });
    this.put(ridge(19.2, 1.7, [0.9, 0.55, 0.7, 0.3, 0.15, 0.12, 0.2, 0.4, 0.7, 0.6, 0.85], ["#d98a62", "#a85e48"], 81, { stripes: true }), 0, -4.8, { tilt: 0.06, delay: 0.2 });
    const H = (x: number, z: number, w: number, h: number, d: number, s: number, c: string, ry: number) =>
      this.put(house(w, h, d, s, c, true), x, z, { kind: "box", ry });
    H(8.9, -2.9, 1.5, 1.7, 1.4, 3, "#dba06c", -0.35);
    H(7.2, -3.7, 1.4, 1.2, 1.2, 7, "#cf9160", -0.2);
    H(9.4, -0.8, 1.3, 1.2, 1.3, 11, "#e2ab78", -0.45);
    H(4.0, -4.0, 1.3, 1.0, 1.1, 14, "#d59a66", -0.1);
    const k = kaaba();
    k.scale.setScalar(0.72);
    this.put(k, 5.6, -3.0, { kind: "box", ry: -0.15 });
    this.put(palm(85, 1.0), 7.9, -1.6);
    this.put(palm(87, 1.1), -8.6, -3.0);
    this.put(palm(89, 0.9), -9.6, -0.4);
    [[-7.0, -1.6, 0.7, 3], [-8.4, 3.2, 0.5, 5], [8.2, 3.6, 0.55, 7]].forEach(([x, z, s, n]) =>
      this.put(rock(s, n, ["#7a4636", "#b8744e", "#eeb074"]), x, z, { kind: "box" }));
    this.clouds([[-6.6, 7.4, -4.4, 3.6], [6.6, 7.8, -4.6, 3.2]], "#ffd9b0", "#d9788a");
    this.back = person("bilalFree", { back: true, px: 3 });
    this.walkOn(this.back, 0.16, 0.8);
    this.front = person("bilalFree", { moods: ["smile", "calm"], px: 3.2 });
    this.group.add(this.front.root);
    this.front.lean.rotation.x = -0.16;
    for (let i = 0; i < 5; i++) {
      const b = dove(0.7);
      this.group.add(b);
      this.birds.push(b);
    }
    this.group.add(this.verse.group);
  }

  move(t: number) {
    this.idle(t);
    const sink = smooth(ramp(t, at("turn_senja") + 1.8, end("ayat")));
    this.sunG.position.set(0, lerp(5.4, 3.1, sink), 0);
    this.sun.rays.rotation.z = t * 0.06;
    this.sun.glow.scale.setScalar(13 + Math.sin(t) * 0.4);
    // He looks at the light, then turns to us.
    const mid = at("n7") + 0.42 * (end("n7") - at("n7"));
    const spin = ramp(t, mid, mid + 0.9);
    this.back.root.visible = spin < 0.5;
    this.front.root.visible = spin >= 0.5;
    const w = Math.max(0.05, Math.abs(1 - spin * 2));
    for (const p of [this.back, this.front]) {
      stand(p, -2.6, 1.9, 1.0, w);
      walk(p, t, 0.07, 0.5);
    }
    this.front.setMood(t % 4.3 < 0.16 ? "calm" : "smile");
    this.front.setBent(t > mid + 1.6);
    const show = ease(t, at("turn_senja") + 2.6, at("turn_senja") + 3.4);
    this.birds.forEach((b, i) => {
      const k = ((t - at("turn_senja")) * 0.03 + i * 0.05 + (i % 2) * 0.02) % 1;
      b.visible = show > 0;
      b.position.set(lerp(11, -13, k), 6.4 + Math.sin(k * 9 + i) * 0.6 + (i % 3) * 0.5, lerp(0.6, -4.6, k) + (i % 2) * 0.7);
      b.rotation.set(0.2, 1.1, 0.1);
      const f = Math.sin(t * 8 + i * 1.7) * 0.55;
      b.children[0].rotation.z = -f;
      b.children[1].rotation.z = f;
      b.scale.setScalar(show);
    });
    this.verse.move(t);
  }

  face(cam: THREE.Camera) {
    this.verse.face(cam);
  }
}
