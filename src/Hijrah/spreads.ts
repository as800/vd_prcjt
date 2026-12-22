import * as THREE from "three";
import { pageY } from "./book";
import { CREAM, cut, G, halo, layer, line, oval, rnd, vgrad } from "./paper";
import {
  blinkOr, flame, flicker, holdTorch, lightFigure, nod, person, Person, seated, walk,
} from "./people";
import {
  cloud, hanging, house, kaaba, moon, mountain, palm, ridge, rock, skyPanel, star3d, starPath,
} from "./places";
import { at, clamp01, ease, end, lerp, outBack, ramp, smooth, voice } from "./time";

type Kind = "stand" | "box" | "hang";
type Pop = { hinge: THREE.Group; kind: Kind; delay: number; y: number; tilt: number };

export type Lamp = { pos: THREE.Vector3; color: string; power: number };

/** One double page: its printed ground, the pieces that stand up from it, and how they move. */
export abstract class Spread {
  group = new THREE.Group();
  private pops: Pop[] = [];
  abstract title: string;
  abstract ground(g: G): void;
  abstract build(): void;
  abstract move(t: number): void;
  /** Lamps lit on this spread now (at most five). */
  abstract lamps(t: number): Lamp[];

  protected put<T extends THREE.Object3D>(
    o: T, x: number, z: number,
    p: { kind?: Kind; delay?: number; y?: number; ry?: number; tilt?: number } = {},
  ): T {
    const hinge = new THREE.Group();
    const y = p.y ?? pageY(x);
    hinge.position.set(x, y, z);
    hinge.rotation.order = "YXZ";
    hinge.rotation.y = p.ry ?? 0;
    hinge.add(o);
    this.group.add(hinge);
    this.pops.push({
      hinge, kind: p.kind ?? "stand", y, tilt: p.tilt ?? 0,
      delay: p.delay ?? 0.1 + ((z + 6.5) / 13) * 0.7 + Math.abs(x) * 0.018,
    });
    return o;
  }

  /** A puppet that walks: it folds and leans about its own feet, not about a fixed hinge. */
  protected walkOn(p: { root: THREE.Group; lean: THREE.Group }, tilt: number, delay: number) {
    this.group.add(p.root);
    this.pops.push({ hinge: p.lean, kind: "stand", y: 0, tilt, delay });
  }

  /** Pieces unfold after t0 and fold flat again after t1. */
  fold(t: number, t0: number, t1: number) {
    for (const p of this.pops) {
      const up = ramp(t, t0 + p.delay, t0 + p.delay + 0.95);
      const down = ramp(t, t1 + (0.9 - p.delay) * 0.25, t1 + 0.42 + (0.9 - p.delay) * 0.25);
      const f = down > 0 ? 1 - down * down : up > 0 ? outBack(up) : 0;
      p.hinge.visible = f > 0.004;
      if (p.kind === "hang") {
        p.hinge.position.y = p.y + (1 - (down > 0 ? 1 - down : smooth(up))) * 13;
      } else if (p.kind === "box") {
        p.hinge.scale.set(lerp(0.8, 1, clamp01(f)), Math.max(0.002, f), lerp(0.8, 1, clamp01(f)));
      } else {
        p.hinge.rotation.x = -(1 - f) * 1.45 - p.tilt * f;
        p.hinge.scale.y = lerp(0.3, 1, clamp01(f * 1.5));
      }
    }
  }
}

// ---------------------------------------------------------------- shared bits
const speckle = (g: G, seed: number, n: number, colors: string[], a = 0.12, s = 0.9) => {
  const r = rnd(seed);
  g.save();
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.fill(oval((r() - 0.5) * 21, (r() - 0.5) * 13.4, s * (0.3 + r()), s * (0.12 + r() * 0.35), (r() - 0.5) * 0.6));
  }
  g.restore();
};

const pebbles = (g: G, seed: number, n: number, c = "#7a5130") => {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) {
    const x = (r() - 0.5) * 20;
    const y = (r() - 0.5) * 12.6;
    const s = 0.04 + r() * 0.09;
    g.fillStyle = "rgba(50,25,8,.25)";
    g.fill(oval(x + 0.03, y + 0.04, s, s * 0.6));
    g.fillStyle = c;
    g.fill(oval(x, y, s, s * 0.6));
  }
};

const dashedPath = (g: G, d: string, w: number, c: string, edge: string) => {
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  g.strokeStyle = edge;
  g.lineWidth = w + 0.16;
  g.globalAlpha = 0.5;
  g.stroke(new Path2D(d));
  g.globalAlpha = 1;
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke(new Path2D(d));
  g.strokeStyle = "rgba(255,245,220,.4)";
  g.lineWidth = 0.05;
  g.setLineDash([0.22, 0.3]);
  g.stroke(new Path2D(d));
  g.restore();
};

const curve = (pts: [number, number][]) =>
  new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));

const place = (o: THREE.Object3D, x: number, z: number) => {
  o.position.set(x, pageY(x), z);
};

/** Paper puppets turn by squashing through zero width. */
const facing = (dir: number) => (Math.abs(dir) < 0.06 ? 0.06 * (Math.sign(dir) || 1) : dir);

const nightSky = ["#0b1a44", "#1d3a78", "#4a6bab"];
const nightStars = (s: Spread & { hangStar: (x: number, y: number, z: number, k: number) => void }, l: number[][]) =>
  l.forEach(([x, y, z, k]) => s.hangStar(x, y, z, k));

abstract class NightSpread extends Spread {
  protected swing: { o: THREE.Object3D; seed: number }[] = [];
  hangStar(x: number, y: number, z: number, k: number) {
    const s = hanging(star3d(k));
    this.put(s, x, z, { kind: "hang", y, delay: 0.2 + Math.abs(x) * 0.05 });
    this.swing.push({ o: s, seed: x * 3 + z });
  }
  protected hangMoon(x: number, y: number, z: number, s: number) {
    const m = hanging(moon(s));
    this.put(m, x, z, { kind: "hang", y, delay: 0.1 });
    this.swing.push({ o: m, seed: 1 });
  }
  protected sway(t: number) {
    for (const { o, seed } of this.swing) {
      o.rotation.y = Math.sin(t * 0.7 + seed) * 0.35;
      o.rotation.z = Math.sin(t * 0.9 + seed * 2) * 0.025;
    }
  }
}

// ---------------------------------------------------------------- 1. Makkah
export class Makkah extends NightSpread {
  title = "Makkah di Malam Hari";
  private leader!: Person;
  private men: { p: Person; x: number; z: number; dir: number; run: [number, number] }[] = [];
  private posts: { f: THREE.Group; pos: THREE.Vector3 }[] = [];

  /** tall: the right-hand scout stands clear of the leader, who shouts from there in the Short. */
  constructor(private tall = false) {
    super();
  }

  ground(g: G) {
    g.fillStyle = vgrad(g, -6.6, 6.6, "#b98a5a", "#dcb580", "#e6c390");
    g.fillRect(-10.4, -6.6, 20.8, 13.2);
    speckle(g, 1, 150, ["#fff0cc", "#a06a3a", "#c98f55"]);
    dashedPath(g, "M-3.2 -1.2 C-3 1.5 -1.5 2.6 1 3 S7 3 9.9 4.4 M1 3 C1.6 1.6 3.4 0.8 5.2 0.4 M-3.2 1.4 C-5.4 2.6 -8 2.2 -10 3.4 M-0.6 2.9 C-0.8 4 -1.8 5.2 -2.4 6.6", 1.1, "#ecd0a0", "#9a6536");
    g.fillStyle = "#ecd0a0";
    g.fill(oval(-3.2, -2.2, 2.9, 2.1));
    g.strokeStyle = "rgba(150,96,48,.5)";
    g.lineWidth = 0.05;
    for (const k of [0.72, 0.86, 1]) g.stroke(oval(-3.2, -2.2, 2.9 * k, 2.1 * k));
    pebbles(g, 4, 90);
  }

  build() {
    this.put(skyPanel(19.6, 8.4, nightSky, 5), 0, -6.15, { tilt: 0.1, delay: 0 });
    this.put(ridge(19.4, 3.7, [0.5, 0.75, 0.55, 0.95, 0.7, 0.85, 0.5, 0.9, 0.65, 0.8, 0.45], ["#5a4a7a", "#3a3158"], 3, { jag: true }), 0, -5.65, { tilt: 0.06, delay: 0.1 });
    this.put(ridge(19.2, 2.5, [0.8, 0.5, 0.7, 0.4, 0.6, 0.45, 0.75, 0.5, 0.9, 0.6, 0.8], ["#8d6a78", "#5e4458"], 8, { jag: true }), 0, -5.1, { tilt: 0.05, delay: 0.18 });
    const H = (x: number, z: number, w: number, h: number, d: number, seed: number, c: string, ry = 0) =>
      this.put(house(w, h, d, seed, c), x, z, { kind: "box", ry });
    H(-9.1, -3.7, 1.7, 2.3, 1.6, 3, "#d8a56a", 0.25);
    H(-7.2, -4.2, 1.9, 1.6, 1.5, 7, "#e3b87e", 0.1);
    H(-9.2, -1.5, 1.5, 1.5, 1.7, 11, "#cf9860", 0.35);
    H(-7.0, -2.2, 1.3, 1.9, 1.3, 14, "#dfae74", 0.2);
    H(-8.9, 0.7, 1.7, 1.9, 1.5, 18, "#e0b27a", 0.45);
    H(-0.4, -4.3, 1.7, 1.7, 1.4, 21, "#d6a269", 0);
    H(1.6, -4.0, 1.6, 2.4, 1.5, 25, "#e2b67c", -0.05);
    H(3.7, -4.3, 1.9, 1.6, 1.3, 28, "#cf9a62", -0.1);
    H(8.9, -3.6, 1.8, 2.5, 1.6, 33, "#dcaa70", -0.3);
    H(9.3, -0.9, 1.5, 1.7, 1.7, 37, "#e3b980", -0.4);
    // The nobleman's house.
    H(5.9, -1.9, 3.7, 2.7, 2.3, 41, "#e9c391", -0.12);
    this.put(house(2.0, 1.1, 1.5, 45, "#e4bb86"), 5.9, -2.0, { kind: "box", y: 2.75, ry: -0.12, delay: 0.95 });
    this.put(kaaba(), -3.2, -2.5, { kind: "box", ry: 0.22 });
    this.put(palm(3, 1.05), -5.4, -0.9);
    this.put(palm(5, 0.85), 2.9, -1.9);
    this.put(palm(8, 1.0), 9.4, 1.9);
    this.put(palm(12, 0.8), -9.5, 2.9);
    for (const [x, z] of [[4.0, 0.0], [7.7, -0.35]]) {
      const post = new THREE.Group();
      post.add(cut({ box: [0, 0, 24, 160], pivot: [12, 160], unit: 0.0104, px: 1.6, rim: 1.6 }, (g) => {
        layer(g, "M9 20 L15 20 L15 158 L9 158Z", vgrad(g, 0, 160, "#8a5a32", "#4a2c16"), 0);
        layer(g, "M2 2 L22 2 L17 26 L7 26Z", "#3a2416", 2);
        line(g, "M4 9 L20 9 M6 18 L18 18", "#d9a04a", 2);
      }));
      const f = flame(1.25);
      f.position.set(0, 1.62, 0.03);
      post.add(f);
      this.put(post, x, z, { tilt: 0.12 });
      this.posts.push({ f, pos: new THREE.Vector3(x, 2.3, z + 0.5) });
    }
    this.hangMoon(-6.6, 7.4, -4.4, 1.9);
    nightStars(this, [[-9.3, 5.6, -3, 0.7], [-2.6, 7.6, -3.6, 0.8], [1.6, 6.2, -4.6, 0.6], [4.6, 7.8, -3.4, 0.9], [8.6, 6.3, -4, 0.7]]);

    this.leader = person("leader", { moods: ["angry", "shout"] });
    this.walkOn(this.leader, 0.2, 0.95);
    const M: [string, number, number, number, [number, number], boolean][] = [
      ["scoutA", -2.3, 2.5, 1, [-10, 4.6], true], ["scoutB", -4.2, 1.7, 1, [-10, 2.2], true],
      ["scoutB", this.tall ? 8.5 : 7.4, 2.5, -1, [10, 4.2], true], ["scoutA", -0.9, 3.9, 1, [-9.6, 5.4], false],
    ];
    M.forEach(([look, x, z, dir, run, torch], i) => {
      const p = person(look, { torch, moods: ["look", "angry"] });
      this.walkOn(p, 0.2, 1.0 + i * 0.08);
      this.men.push({ p, x, z, dir, run });
    });
  }

  move(t: number) {
    this.sway(t);
    this.posts.forEach((p, i) => flicker(p.f, t, i + 1));
    // Pacing: back and forth, stopping to shout.
    const L = this.leader;
    const stop = at("q1") - 0.5;
    const T = 3.5;
    const go = Math.min(t, stop) - at("turn_makkah");
    const u = go / T;
    const k = Math.floor(u);
    const f = u - k;
    const q = smooth(clamp01((f - 0.08) / 0.84));
    const fwd = k % 2 === 0;
    const x = lerp(fwd ? 1.2 : 5.4, fwd ? 5.4 : 1.2, q);
    let dir = lerp(fwd ? -1 : 1, fwd ? 1 : -1, clamp01(f / 0.08));
    const shout = ease(t, stop, stop + 0.35);
    if (t > stop) dir = lerp(dir, -1, ramp(t, stop, stop + 0.25));
    place(L.root, x, 2.0);
    L.root.scale.x = facing(dir);
    walk(L, t, (1 - shout) * (f > 0.08 && f < 0.95 ? 1 : 0.2), 1.7);
    const v = voice(t, "q1");
    L.setMood(v > 0.32 ? "shout" : "angry");
    const point = shout * (1 - ease(t, end("run") - 1.4, end("run") - 0.6) * 0.6);
    // Mirrored, the outstretched arm points at his men.
    L.armR.rotation.z = lerp(L.armR.rotation.z, 1.75 + v * 0.3 + Math.sin(t * 9) * 0.04 * point, point);
    L.armL.rotation.z = lerp(L.armL.rotation.z, -0.35, point);
    L.tilt.rotation.z = lerp(L.tilt.rotation.z, 0.06 + v * 0.05, point);
    L.head.rotation.z += v * 0.05;

    const run = end("q1") + 0.35;
    this.men.forEach((m, i) => {
      const s = run + i * 0.32;
      const r = ramp(t, s, s + 2.8) ** 1.25;
      const go2 = r > 0 ? 1 : 0;
      const away = Math.sign(m.run[0] - m.x);
      const d = lerp(m.dir, away, ramp(t, s - 0.22, s));
      place(m.p.root, lerp(m.x, m.run[0], r), lerp(m.z, m.run[1], r));
      m.p.root.scale.x = facing(d);
      m.p.root.visible = r < 0.985;
      const fade = clamp01((1 - r) / 0.12);
      m.p.root.scale.y = Math.max(0.02, fade);
      walk(m.p, t, go2 ? 1.5 : 0.12, go2 ? 3.4 : 0.6, i * 0.37);
      m.p.setMood(t > at("q1") ? "angry" : "look");
      if (m.p.torch) {
        holdTorch(m.p, 0.95 + Math.sin(t * 2 + i) * 0.05 + go2 * 0.35, 0.22);
        flicker(m.p.torch.userData.flame, t, i + 4);
      }
    });
  }

  lamps(t: number): Lamp[] {
    const a = this.men[0].p.root;
    const on = a.visible ? a.scale.y : 0;
    return [
      ...this.posts.map((p, i) => ({ pos: p.pos, color: "#ff9a45", power: 10 * (1 + 0.12 * Math.sin(t * 13 + i * 5)) })),
      { pos: new THREE.Vector3(a.position.x + 0.6, 2.4, a.position.z + 0.6), color: "#ff9040", power: 7 * on },
    ];
  }
}

// ---------------------------------------------------------------- 2. Night journey
const TRAIL: [number, number][] = [[-7.6, 4.3], [-5.0, 3.3], [-2.4, 3.7], [0.2, 2.6], [1.6, 1.0], [3.4, 0.2], [4.4, -0.5]];

export class Desert extends NightSpread {
  title = "Perjalanan Malam";
  private a!: Person;
  private r!: ReturnType<typeof lightFigure>;
  private path = curve(TRAIL);

  ground(g: G) {
    g.fillStyle = vgrad(g, -6.6, 6.6, "#c08d5c", "#e0b67c", "#ecc88f");
    g.fillRect(-10.4, -6.6, 20.8, 13.2);
    speckle(g, 6, 130, ["#fff0cc", "#b07a45", "#d39c5e"]);
    for (let i = 0; i < 16; i++) {
      const y = -6 + i * 0.85;
      line(g, `M-10.4 ${y} C-6 ${y - 0.7} -3 ${y + 0.6} 1 ${y} S8 ${y - 0.5} 10.4 ${y + 0.2}`, i % 2 ? "#fff2cf" : "#9a6233", 0.05, 0.28);
    }
    const p = this.path.getPoints(40).map((v, i) => `${i ? "L" : "M"}${v.x} ${v.z}`).join(" ");
    dashedPath(g, p, 0.95, "#f0d5a4", "#9a6536");
    pebbles(g, 9, 110);
  }

  build() {
    this.put(skyPanel(19.6, 9.0, nightSky, 12, (g) => {
      // Milky way
      g.save();
      g.globalAlpha = 0.10;
      g.fillStyle = "#dfe6ff";
      for (let i = 0; i < 26; i++) g.fill(oval(-70 + i * 5.4, 58 - i * 1.9, 11, 4, -0.35));
      g.restore();
    }, 230), 0, -6.15, { tilt: 0.1, delay: 0 });
    this.put(ridge(19.4, 3.0, [0.4, 0.7, 0.5, 0.8, 0.55, 0.6, 0.9, 0.7, 0.95, 0.6, 0.5], ["#5b4f86", "#3b3463"], 13, { jag: true }), 0, -5.6, { tilt: 0.05, delay: 0.1 });
    this.put(ridge(12, 1.9, [0.1, 0.5, 0.85, 0.6, 0.9, 0.5, 0.15], ["#a97a62", "#7a5145"], 17, { stripes: true }), -4.2, -4.5, { tilt: 0.08, delay: 0.25 });
    this.put(mountain(9.6, 6.4, 5.6, 4, ["#4a2f2c", "#8a5a40", "#c08a5c", "#ecc793"], { peak: [0.5, -0.4] }), 5.6, -3.0, { kind: "box", delay: 0.35 });
    this.put(mountain(4.4, 2.7, 3.2, 9, ["#5a3a34", "#9a6a4a", "#cf9e6c"]), -7.4, -2.6, { kind: "box", delay: 0.5 });
    this.put(ridge(7.4, 1.3, [0.05, 0.6, 0.95, 0.7, 0.3, 0.05], ["#efc88c", "#c28d52"], 21, { stripes: true }), -5.6, -0.2, { tilt: 0.15 });
    this.put(ridge(6.4, 1.1, [0.05, 0.5, 0.9, 0.8, 0.35, 0.05], ["#f2d09a", "#c99559"], 25, { stripes: true }), -0.9, -1.0, { tilt: 0.15 });
    this.put(ridge(6.0, 1.2, [0.05, 0.4, 0.9, 0.75, 0.4, 0.05], ["#f3d3a0", "#cf9d62"], 29, { stripes: true }), 6.8, 4.4, { tilt: 0.2 });
    [[2.5, -1.7, 0.6, 2], [1.0, -0.5, 0.36, 5], [8.8, 0.5, 0.7, 7], [6.7, 1.0, 0.42, 8], [-9.2, 1.4, 0.55, 11], [-0.4, 5.0, 0.4, 13], [3.7, 3.6, 0.45, 14], [9.4, 2.6, 0.4, 15]].forEach(([x, z, s, n]) =>
      this.put(rock(s, n), x, z, { kind: "box" }));
    const bush = (g: G) => {
      const q = rnd(4);
      for (let i = 0; i < 17; i++) {
        const a = -Math.PI * (0.08 + (i / 16) * 0.84);
        const L = 40 + q() * 26;
        line(g, `M50 78 Q${50 + Math.cos(a) * L * 0.5} ${78 + Math.sin(a) * L * 0.75} ${50 + Math.cos(a + 0.15) * L * 0.72} ${78 + Math.sin(a + 0.15) * L}`, i % 2 ? "#7d8a4e" : "#5d6b3c", 3.2);
      }
    };
    for (const [x, z, s] of [[-8.6, 3.0, 0.017], [2.7, 4.8, 0.014], [8.0, -0.2, 0.015], [-3.4, 1.4, 0.012]])
      this.put(cut({ box: [2, 8, 96, 72], pivot: [50, 78], unit: s, px: 2, rim: 1.6 }, bush), x, z, { tilt: 0.15 });
    this.hangMoon(-3.6, 7.9, -4.2, 2.1);
    nightStars(this, [[-8.8, 6.4, -3.2, 0.8], [-6.2, 7.9, -4.6, 0.6], [0.4, 7.2, -3.0, 0.7], [2.9, 8.4, -4.2, 0.9], [9.2, 7.4, -3.2, 0.8]]);
    this.r = lightFigure(false);
    this.walkOn(this.r, 0.2, 0.85);
    this.a = person("abuBakar", { back: true });
    this.walkOn(this.a, 0.2, 0.95);
  }

  private pos(t: number, lag: number) {
    const k = ramp(t, at("turn_gurun") + 2.2, at("turn_mulut") + 0.6);
    return this.path.getPointAt(clamp01(0.12 + k * 0.88 - lag));
  }

  move(t: number) {
    this.sway(t);
    const p = this.pos(t, 0);
    const q = this.pos(t, 0.115);
    place(this.r.root, p.x, p.z);
    place(this.a.root, q.x, q.z);
    const b = (t * 1.9 + 0.4) * Math.PI;
    this.r.tilt.position.y = Math.abs(Math.sin(b)) * 0.07;
    this.r.tilt.rotation.z = Math.sin(b) * 0.022;
    this.r.light(t);
    walk(this.a, t, 1, 1.9);
    // Now and then he looks back over his shoulder.
    const look = Math.max(ease(t, at("walk2"), at("walk2") + 0.4) - ease(t, end("walk2") - 0.4, end("walk2")), 0);
    this.a.head.rotation.y = look * 0.9;
  }

  lamps(t: number): Lamp[] {
    const p = this.pos(t, 0);
    return [{ pos: new THREE.Vector3(p.x, 2.0, p.z + 1.1), color: "#ffd48a", power: 8 }];
  }
}

// ---------------------------------------------------------------- 3. At the mouth of the cave
const archPath = (w: number, h: number, seed: number, jag: number, teeth = false) => {
  const r = rnd(seed);
  const n = teeth ? 30 : 15;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (1 - i / n);
    // Here and there a point hangs down as a stalactite.
    const big = r();
    const drop = teeth && i % 2 && i > 3 && i < n - 3 && big > 0.35 ? 0.03 + (big - 0.35) ** 2 * 0.42 : 0;
    const k = 1 + (r() - 0.5) * jag - drop;
    const x = Math.cos(a) * (w / 2) * k;
    const y = Math.pow(Math.sin(a), 0.72) * h * k;
    d += `${i ? "L" : "M"}${i === 0 ? -w / 2 : i === n ? w / 2 : x} ${i === 0 || i === n ? 3 : -y} `;
  }
  return d + "Z";
};

/** A slab of rock with an arched opening; art units are 1/10 world unit. */
const archSlab = (W: number, H: number, w: number, h: number, seed: number, c: [string, string], o: { ox?: number; flat?: boolean; teeth?: boolean } = {}) => {
  const r = rnd(seed + 50);
  const n = 16;
  let outer = `M${-W * 5} 1 `;
  for (let i = 0; i <= n; i++) {
    const x = lerp(-W * 5, W * 5, i / n);
    const e = Math.sin((i / n) * Math.PI);
    const y = o.flat ? H * 10 * (0.965 + r() * 0.035) : H * 10 * (0.35 + 0.6 * Math.pow(e, 0.42) + (r() - 0.5) * 0.14);
    outer += `L${x + (i % n ? (r() - 0.5) * 3 : 0)} ${-y} `;
  }
  outer += `L${W * 5} 1 Z`;
  const hole = archPath(w * 10, h * 10, seed, o.teeth ? 0.07 : 0.16, o.teeth);
  return cut({ box: [-W * 5, -H * 10.2, W * 10, H * 10.2 + 1], pivot: [0, 0], unit: 0.1, px: 8, rim: 0.7, depth: 0.12, detail: 300 }, (g) => {
    layer(g, outer, vgrad(g, -H * 10, 0, ...c), 0);
    g.save();
    g.clip(new Path2D(outer));
    // Painted facets.
    for (let i = 0; i < 120; i++) {
      const x = (r() - 0.5) * W * 10;
      const y = -r() * H * 10;
      const s = 4 + r() * 9;
      g.globalAlpha = 0.05 + r() * 0.13;
      g.fillStyle = r() < 0.5 ? "#fff0d0" : "#1d0f14";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.3) * s * 1.6, y + (r() - 0.5) * s);
      g.lineTo(x + (r() - 0.5) * s, y + r() * s * 1.4);
      g.fill();
    }
    g.globalAlpha = 1;
    g.translate((o.ox ?? 0) * 10, 0);
    g.strokeStyle = "rgba(255,236,200,.35)";
    g.lineWidth = 1.6;
    g.stroke(new Path2D(hole));
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.fill(new Path2D(hole));
    g.restore();
  });
};

export class Mouth extends NightSpread {
  title = "Jabal Tsur";
  private front!: Person;
  private back!: Person;
  private r!: ReturnType<typeof lightFigure>;

  ground(g: G) {
    g.fillStyle = vgrad(g, -6.6, 6.6, "#8a5f45", "#b98a5c", "#d6a873");
    g.fillRect(-10.4, -6.6, 20.8, 13.2);
    speckle(g, 16, 170, ["#f6deb0", "#74492c", "#a87446"], 0.15);
    dashedPath(g, "M-8.6 6.8 C-6 4.4 -3.4 3.6 -1.2 2.2 S1.6 0 1.8 -2.4", 1.5, "#e2bd88", "#7a4c2a");
    pebbles(g, 19, 180, "#6a4329");
  }

  build() {
    this.put(skyPanel(19.6, 10, nightSky, 31, undefined, 200), 0, -6.15, { tilt: 0.1, delay: 0 });
    const C = ["#3d2a30", "#7a5042", "#b27d58", "#e2ba88"];
    this.put(mountain(14, 8.6, 2.2, 14, C, { peak: [0.4, 0] }), 1.6, -4.95, { kind: "box", delay: 0.72 });
    this.put(mountain(7, 4.6, 4, 23, C), -7.6, -3.8, { kind: "box", delay: 0.3 });
    this.put(mountain(5.6, 4.0, 4, 27, C), 8.8, -3.2, { kind: "box", delay: 0.4 });
    const dark = cut({ box: [-23, -38, 46, 39], pivot: [0, 0], unit: 0.1, px: 5, rim: 0.4, rimColor: "#1a1220", depth: 0.06 }, (g) => {
      layer(g, "M-23 1 L-23 -38 L23 -38 L23 1Z", vgrad(g, -38, 0, "#0c0a18", "#1f1626"), 0);
    });
    // The arches swing up from lying flat: they stand first, then the dark panel and the mountain rise behind them.
    this.put(dark, 1.8, -3.3, { delay: 0.42 });
    this.put(archSlab(7.6, 5.4, 3.0, 3.3, 3, ["#5a3b38", "#3a2528"]), 1.8, -2.9, { delay: 0.16 });
    this.put(archSlab(9.4, 5.7, 3.7, 3.8, 7, ["#9a6a4c", "#6a4334"]), 1.7, -2.25, { delay: 0.26 });
    this.put(archSlab(11.4, 5.4, 4.6, 4.2, 12, ["#cf9c6c", "#8f5f41"]), 1.8, -1.6, { delay: 0.36, tilt: 0.05 });
    [[-3.6, -1.3, 1.2, 3], [6.8, -0.9, 1.5, 6], [8.9, 0.9, 1.0, 9], [-6.0, -0.8, 1.0, 10], [-8.8, 0.6, 1.2, 12], [5.0, 0.3, 0.55, 15], [-4.6, 0.6, 0.5, 16], [7.4, 3.4, 0.8, 18], [9.2, 4.4, 1.1, 20], [-8.6, 4.6, 0.7, 22], [4.4, 4.8, 0.45, 24]].forEach(([x, z, s, n]) =>
      this.put(rock(s, n, ["#54362c", "#a06d4b", "#dcb07e"]), x, z, { kind: "box" }));
    this.hangMoon(-5.0, 8.6, -4.0, 2.0);
    nightStars(this, [[-9.0, 6.6, -3.4, 0.8], [-2.4, 9.2, -3.2, 0.6], [5.8, 9.4, -3.6, 0.8], [9.0, 7.6, -2.8, 0.7]]);
    this.r = lightFigure(false);
    this.walkOn(this.r, 0.18, 0.95);
    this.front = person("abuBakar", { moods: ["look", "worry", "open", "smile", "calm"], px: 3.2 });
    this.walkOn(this.front, 0.2, 1.0);
    this.back = person("abuBakar", { back: true });
    this.walkOn(this.back, 0.2, 1.0);
  }

  move(t: number) {
    this.sway(t);
    this.r.light(t);
    place(this.r.root, -1.7, 2.2);
    this.r.tilt.rotation.z = Math.sin(t * 0.8) * 0.008;
    const turn = at("enter") + 0.2;
    const f = ramp(t, turn, turn + 0.2);
    const b = ramp(t, turn + 0.2, turn + 0.4);
    const F = this.front;
    F.root.visible = f < 1;
    F.root.scale.x = facing(-(1 - f));
    place(F.root, 1.3, 0.5);
    const v = voice(t, "a2");
    F.setMood(v > 0.3 ? "open" : t > end("r2") - 0.4 ? "calm" : blinkOr(t, "worry"));
    const speak = ease(t, at("a2") - 0.3, at("a2") + 0.3) * (1 - ease(t, end("a2"), end("a2") + 0.6));
    const bow = ease(t, end("r2") - 1.2, end("r2") - 0.2) * 0.16;
    F.tilt.rotation.x = speak * 0.05 + bow;
    F.head.rotation.x = bow * 0.8 + nod(v);
    F.head.rotation.z = -speak * 0.05 + Math.sin(t * 2.1) * 0.012;
    // One hand on his chest, the other showing the way in.
    F.setBent(t > at("a2") - 0.5);
    F.armL.rotation.z = -speak * 0.05;
    F.armR.rotation.z = 0.12 + speak * (0.75 + Math.sin(t * 2.6) * 0.12);
    F.tilt.position.y = 0;

    const B = this.back;
    B.root.visible = b > 0;
    const k = smooth(ramp(t, turn + 0.45, end("enter") + 0.3));
    place(B.root, lerp(1.3, 1.8, k), lerp(0.5, -2.55, k));
    B.root.scale.x = facing(b);
    walk(B, t, k > 0 && k < 1 ? 1 : 0, 2.1);
  }

  lamps(): Lamp[] {
    return [{ pos: new THREE.Vector3(-1.4, 2.2, 2.9), color: "#ffd48a", power: 9 }];
  }
}

// ---------------------------------------------------------------- 4. Inside the cave
const LEDGE = 5.7;

export class Cave extends NightSpread {
  title = "Di Dalam Gua";
  private front!: Person;
  private back!: Person;
  private stand!: ReturnType<typeof lightFigure>;
  private sit!: ReturnType<typeof lightFigure>;
  private abu!: ReturnType<typeof seated>;
  private scouts: Person[] = [];
  private beam = new THREE.Group();
  private wallGlow = halo("#ffb95e", 9, 0);

  ground(g: G) {
    g.fillStyle = vgrad(g, -6.6, 6.6, "#4a3b52", "#6d5562", "#94766c");
    g.fillRect(-10.4, -6.6, 20.8, 13.2);
    speckle(g, 26, 190, ["#c9ae9c", "#33263a", "#7d6470"], 0.16);
    // Moonlight lying on the floor.
    g.save();
    g.translate(0, 1.6);
    g.scale(1, 0.5);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 5.6);
    q.addColorStop(0, "rgba(214,226,255,.62)");
    q.addColorStop(0.55, "rgba(196,210,255,.34)");
    q.addColorStop(1, "rgba(190,205,255,0)");
    g.fillStyle = q;
    g.fill(oval(0, 0, 5.6, 5.6));
    g.restore();
    pebbles(g, 29, 200, "#4a3848");
  }

  build() {
    this.put(skyPanel(19.6, 11.4, nightSky, 44, undefined, 220), 0, -6.2, { tilt: 0.04, delay: 0 });
    // Back wall with the crack that lets the moon in.
    const wall = cut({ box: [-85, -56, 170, 57], pivot: [0, 0], unit: 0.1, px: 8, rim: 0.7, depth: 0.1, detail: 260 }, (g) => {
      const r = rnd(8);
      layer(g, "M-85 1 L-85 -55 L85 -55 L85 1Z", vgrad(g, -56, 0, "#4d4568", "#39304c"), 0);
      for (let i = 0; i < 190; i++) {
        const x = (r() - 0.5) * 170;
        const y = -r() * 56;
        const s = 5 + r() * 9;
        g.globalAlpha = 0.05 + r() * 0.12;
        g.fillStyle = r() < 0.5 ? "#bfb4e6" : "#120c20";
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + s * (r() - 0.2), y + s * (r() - 0.5));
        g.lineTo(x + s * (r() - 0.5), y + s * r());
        g.fill();
      }
      g.globalAlpha = 1;
      const slit = "M-41 -50 L-36 -46 L-33 -49 L-28 -41 L-30 -33 L-27 -26 L-32 -30 L-36 -38 L-35 -43Z";
      line(g, slit, "#1a1228", 3);
      g.fillStyle = "#eaf1ff";
      g.fill(new Path2D(slit));
    });
    this.put(wall, 0, -4.7, { delay: 0.2 });
    this.put(archSlab(18.4, 5.7, 10.4, 4.5, 5, ["#5a5080", "#40385c"], { flat: true, teeth: true }), 0.2, -3.7, { delay: 0.35 });
    this.put(archSlab(19.0, 5.75, 12.4, 4.95, 9, ["#80688c", "#5c4a6c"], { flat: true, teeth: true }), -0.1, -2.5, { delay: 0.5 });
    this.put(archSlab(19.6, 5.85, 14.2, 5.35, 17, ["#c09a86", "#8a6664"], { flat: true, teeth: true }), 0, -1.1, { delay: 0.65 });
    // The ground above the cave, where the searchers stand.
    const top = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 0.16, 3.5),
      new THREE.MeshLambertMaterial({ color: "#c19a78" }),
    );
    slab.castShadow = slab.receiveShadow = true;
    top.add(slab);
    [[-8.2, -0.7, 1.0, 3], [-6.3, 0.4, 0.55, 5], [-4.4, -1.0, 0.7, 7], [7.6, -0.6, 1.1, 9], [5.7, 0.8, 0.45, 12], [8.7, 0.7, 0.6, 14], [-9, 0.9, 0.6, 17], [1.9, -1.2, 0.5, 19]].forEach(([x, z, s, n]) => {
      const q = rock(s, n, ["#6a4a44", "#a87c64", "#dab690"]);
      q.position.set(x, 0.05, z);
      top.add(q);
    });
    this.put(top, 0, -2.75, { kind: "box", y: LEDGE, delay: 0.9 });
    // Loose rocks on the floor and in the front corners.
    [[-7.4, -0.2, 1.1, 2], [-8.8, 1.4, 1.3, 4], [7.6, 0.0, 1.2, 6], [9.0, 1.7, 1.2, 8], [-5.6, 0.2, 0.55, 10], [5.4, -0.1, 0.6, 13], [-9.3, 4.4, 0.8, 16], [9.4, 4.7, 0.9, 18], [4.6, 3.9, 0.35, 21], [-4.9, 4.2, 0.4, 23]].forEach(([x, z, s, n]) =>
      this.put(rock(s, n, ["#3f3148", "#77606e", "#b79a90"]), x, z, { kind: "box" }));
    // Stalagmites between the layers.
    const spike = (seed: number) => (g: G) => {
      const r = rnd(seed);
      const a = 34 + r() * 14;
      const b = 24 + r() * 26;
      layer(g, `M4 100 L16 ${b + 26} L24 ${b + 34} L${a} 6 L${a + 9} ${b + 18} L68 ${b + 8} L78 ${b + 44} L96 100Z`, vgrad(g, 0, 100, "#a88fa8", "#5d4a68"), 0);
      g.globalAlpha = 0.3;
      layer(g, `M${a} 6 L${a + 9} ${b + 18} L68 ${b + 8} L78 ${b + 44} L96 100 L52 100Z`, "#2c1f3a", 0);
      g.globalAlpha = 1;
    };
    ([[-5.4, -2.0, 0.017, 3], [-3.0, -4.1, 0.015, 5], [1.6, -4.2, 0.016, 7], [4.4, -3.2, 0.019, 9], [6.1, -1.7, 0.015, 11], [-6.6, -0.6, 0.012, 13], [3.0, -4.3, 0.011, 15]] as const).forEach(([x, z, u, n]) =>
      this.put(cut({ box: [2, 4, 96, 96], pivot: [50, 100], unit: u, px: 2, rim: 1.6, rimColor: "#d8cbe0" }, spike(n)), x, z, { tilt: 0.05, delay: 0.75 }));
    this.hangMoon(-6.4, 10.4, -4.4, 1.8);
    nightStars(this, [[-9.2, 8.8, -3.4, 0.7], [-2.8, 10.8, -4, 0.7], [5.4, 10.6, -4.2, 0.8], [8.8, 9.2, -3.2, 0.7]]);

    // Moonbeam from the crack to the floor.
    const { c, g } = (() => {
      const c2 = document.createElement("canvas");
      c2.width = 64;
      c2.height = 256;
      return { c: c2, g: c2.getContext("2d") as G };
    })();
    const img = g.createImageData(64, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 64; x++) {
        const w = lerp(0.18, 1, y / 255);
        const d = Math.abs(x - 31.5) / 32 / w;
        const v = Math.max(0, 1 - d * d) ** 1.4 * (1 - y / 255) ** 0.8 * (d < 1 ? 1 : 0);
        img.data.set([190, 212, 255, v * 150], (y * 64 + x) * 4);
      }
    g.putImageData(img, 0, 0);
    const mat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const A = new THREE.Vector3(-3.3, 4.0, -4.5);
    const B = new THREE.Vector3(0.1, 0.0, 2.0);
    const len = A.distanceTo(B);
    for (const roll of [0, 0.9]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, len), mat);
      const holder = new THREE.Group();
      holder.position.copy(A).lerp(B, 0.5);
      holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), A.clone().sub(B).normalize());
      m.rotation.y = roll;
      holder.add(m);
      this.beam.add(holder);
    }
    this.group.add(this.beam);
    this.wallGlow.position.set(-0.6, 2.3, -4.2);
    this.group.add(this.wallGlow);

    this.stand = lightFigure(false);
    this.walkOn(this.stand, 0.18, 0);
    this.sit = lightFigure(true);
    this.put(this.sit.root, -1.9, 1.5, { tilt: 0.18, delay: 0 });
    this.abu = seated();
    this.put(this.abu.root, 1.9, 1.7, { tilt: 0.18, delay: 0 });
    this.front = person("abuBakar", { moods: ["look", "smile", "worry"], px: 3.2 });
    this.walkOn(this.front, 0.2, 0.9);
    this.back = person("abuBakar", { back: true });
    this.walkOn(this.back, 0.2, 0.9);
    (["scoutA", "scoutB"] as const).forEach((k) => {
      const p = person(k, { torch: true, moods: ["look", "angry"], px: 3 });
      this.walkOn(p, 0.12, 0);
      this.scouts.push(p);
    });
  }

  /** The Short leaves out the search of the cave: both are already seated when the page opens. */
  private brief = () => end("relief") - at("check") < 1;

  /** Where the seated pair pops up: 0 before, 1 after. */
  private seat = (t: number) =>
    this.brief()
      ? ramp(t, at("turn_gua") + 2.6, at("turn_gua") + 3.5) * (1 - ramp(t, at("turn_fajar"), at("turn_fajar") + 0.4))
      : ramp(t, at("dusk") + 1.5, at("dusk") + 2.4);

  move(t: number) {
    this.sway(t);
    const c = at("check");
    // Searching: left corner, right corner, back to the middle. Seen from behind while he walks and peers.
    const X = [[-0.6, 2.4], [-5.2, 0.9], [5.2, 0.9], [0.9, 1.7]];
    const T: [number, number][] = [[c - 0.4, c + 2.6], [c + 4.4, c + 7.2], [c + 8.9, c + 10.8]];
    let x = X[0][0];
    let z = X[0][1];
    let moving = 0;
    let dir = -1;
    T.forEach(([a, b], i) => {
      const k = smooth(ramp(t, a, b));
      x = lerp(x, X[i + 1][0], k);
      z = lerp(z, X[i + 1][1], k);
      if (k > 0 && k < 1) moving = 1;
      if (t > a) dir = i === 1 ? 1 : -1;
    });
    const flip = c + 10.9;
    const toFront = ramp(t, flip, flip + 0.2);
    const show = ramp(t, flip + 0.2, flip + 0.4);
    const gone = this.seat(t);
    const B = this.back;
    const brief = this.brief();
    B.root.visible = toFront < 1 && !brief;
    place(B.root, x, z);
    walk(B, t, moving, 2.0);
    const peer = (a: number, b: number) => ease(t, a, a + 0.4) * (1 - ease(t, b - 0.4, b));
    const p1 = peer(c + 2.5, c + 4.4);
    const p2 = peer(c + 7.1, c + 8.9);
    B.tilt.rotation.x = -(p1 + p2) * 0.28;
    B.tilt.rotation.z += (p1 - p2) * 0.10;
    B.head.rotation.z += Math.sin(t * 3.4) * 0.16 * (p1 + p2);
    B.armR.rotation.z = lerp(B.armR.rotation.z, 0.95, p2);
    B.armL.rotation.z = lerp(B.armL.rotation.z, -0.95, p1);
    B.root.scale.x = facing((1 - toFront) * (dir < 0 ? 1 : 1));

    const F = this.front;
    const fDown = ramp(t, at("dusk") + 1.0, at("dusk") + 1.5);
    F.root.visible = show > 0 && fDown < 1 && !brief;
    place(F.root, x, z);
    F.root.scale.set(facing(show), Math.max(0.01, 1 - fDown), 1);
    const r = ease(t, at("relief") + 0.3, at("relief") + 1.0);
    F.setMood(r > 0.4 ? "smile" : "look");
    const sigh = Math.sin(clamp01((t - at("relief") - 0.4) / 1.8) * Math.PI);
    F.tilt.scale.y = 1 + sigh * 0.025;
    F.setBent(r > 0.35);
    F.armR.rotation.z = 0.06;
    F.armL.rotation.z = Math.sin(t * 1.6) * 0.015;
    F.head.rotation.z = Math.sin(t * 1.6) * 0.03 * r;
    F.head.rotation.x = sigh * -0.1;

    // The light comes in from the left and sits down beside him.
    const inK = smooth(ramp(t, at("relief") + 1.6, at("dusk") + 0.9));
    const S = this.stand;
    S.root.visible = inK > 0 && gone < 0.5 && !brief;
    place(S.root, lerp(-10.2, -1.9, inK), lerp(3.4, 1.5, inK));
    S.root.scale.y = Math.max(0.01, 1 - ramp(t, at("dusk") + 1.2, at("dusk") + 1.6));
    S.tilt.position.y = Math.abs(Math.sin(t * 1.7 * Math.PI)) * 0.05 * (inK < 1 ? 1 : 0);
    S.light(t);
    const pop = gone > 0 ? outBack(gone) : 0;
    this.sit.root.visible = this.abu.root.visible = pop > 0;
    this.sit.root.scale.setScalar(Math.max(0.01, pop) * 1.12);
    this.abu.root.scale.set(-Math.max(0.01, pop) * 1.12, Math.max(0.01, pop) * 1.12, 1.12);
    this.sit.light(t);

    // Abu Bakar: fidgeting, trembling, then calm.
    const A = this.abu;
    const calm = ease(t, end("r4") + 0.6, Math.min(at("breath") + 5.2, end("breath")));
    const slow = Math.min(1, (end("breath") - at("breath")) / 7);
    const fear = ease(t, at("n3"), at("a3")) * (1 - calm);
    const v = voice(t, "a3");
    const deep = Math.sin(clamp01((t - at("breath") - 1.6 * slow) / (4.8 * slow)) * Math.PI) ** 2;
    A.tilt.scale.y = 1 + 0.012 * Math.sin(t * (2 + fear * 2.5)) + deep * 0.035;
    const shake = 0.012 * (0.25 + fear) * (1 - calm);
    A.hands.position.x = 0 + Math.sin(t * 41) * shake + Math.sin(t * 27) * shake * 0.7;
    A.hands.rotation.z = Math.sin(t * 33) * shake * 0.9;
    A.hands.position.y = (226 - 168) * 0.0104 * 1.02 + Math.sin(t * 37) * shake * 0.6 - calm * 0.05;
    const up = ease(t, at("steps"), at("steps") + 0.6) * (1 - ease(t, at("a3") - 0.6, at("a3")));
    const turnTo = ease(t, at("a3") - 0.4, at("a3") + 0.3) * (1 - ease(t, at("hands") + 1, at("hands") + 2));
    const bow = ease(t, at("breath") + 0.3, at("breath") + 1.6) * (1 - ease(t, at("n4b") + 3, at("n4b") + 5.2) * 0.8);
    A.head.rotation.x = -up * 0.22 + bow * 0.42 + nod(v) + deep * -0.12;
    A.head.position.y = (226 - 104) * 0.0104 * 1.02 - bow * 0.07;
    A.head.rotation.z = turnTo * -0.09 + Math.sin(t * 3.1) * 0.04 * fear * (1 - up) + up * 0.06;
    A.torso.rotation.z = turnTo * -0.03 + Math.sin(t * 1.3) * 0.012;
    A.setMood(
      v > 0.3 ? "open"
        : t > at("n4b") + 4.2 ? "smile"
          : t > at("breath") + 0.4 ? "calm"
            : blinkOr(t, "worry"),
    );

    // The searchers above.
    const inT = at("steps") + 0.6;
    const outT = at("leave") + 0.5;
    const come = Math.min(4.4, (end("scouts") - at("steps")) * 0.5);
    const leave = Math.min(5.2, (end("leave") - outT) * 0.8);
    this.scouts.forEach((s, i) => {
      const a = ramp(t, inT + i * 0.5, inT + come + i * 0.5);
      const b = ramp(t, outT + (1 - i) * 0.7, outT + leave + (1 - i) * 0.7);
      s.root.visible = a > 0 && b < 1;
      const home = i ? 3.6 : 0.2;
      const px = b > 0 ? lerp(home, 11, b ** 1.2) : lerp(11, home, smooth(a));
      s.root.position.set(px, LEDGE + 0.08, -1.75 - i * 0.25);
      const go = (a > 0 && a < 1) || b > 0 ? 1 : 0;
      const settle = ease(t, inT + come + 0.4, inT + come + 1.2);
      const scan = t > at("look") ? Math.sin((t - at("look")) * 1.9 + i * 1.7) : 0;
      let d = -1;
      if (t > at("look") && b === 0) d = scan > 0 ? 1 : -1;
      if (b > 0) d = 1;
      const near = t > at("look") && b === 0 ? clamp01(Math.abs(scan) * 5) : 1;
      s.root.scale.set(facing(d * near) * 0.92, 0.92 * clamp01((11 - px) / 0.8 + 0.02), 0.92);
      walk(s, t, go, 1.8, i * 0.4);
      // Torch lowered towards the ground at their feet.
      const low = settle * (1 - ease(t, outT - 0.4, outT + 0.4)) * (t > at("look") ? 0.45 + 0.35 * Math.sin(t * 1.4 + i) : 1);
      holdTorch(s, lerp(1.0, 0.55 + i * 0.08, low) + Math.sin(t * 1.7 + i) * 0.03, lerp(0.2, 2.45, low));
      s.head.rotation.z += low * -0.10;
      s.head.rotation.x = low * 0.16;
      s.tilt.rotation.x = low * 0.07;
      s.setMood("look");
      flicker(s.torch!.userData.flame, t, i + 2);
    });

    const vis = ease(t, at("turn_gua") + 2.0, at("turn_gua") + 3.2) * (1 - ease(t, at("turn_fajar"), at("turn_fajar") + 0.5));
    this.beam.visible = vis > 0;
    ((this.beam.children[0].children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
      vis * (0.85 + 0.1 * Math.sin(t * 0.8)) * (1 - 0.6 * this.glow(t));
    this.wallGlow.material.opacity = this.glow(t) * 0.42 * vis;
    this.wallGlow.scale.setScalar(9 + 5 * this.glow(t) + Math.sin(t * 1.1) * 0.25);
  }

  /** The soft light that spreads over the wall with the Prophet's ﷺ words. */
  glow = (t: number) => ease(t, at("hands") + 1.8, end("r4") + 1.5);

  lamps(t: number): Lamp[] {
    const G1 = this.glow(t);
    const s = this.stand.root;
    const l: Lamp[] = [];
    if (this.sit.root.visible) l.push({ pos: new THREE.Vector3(-1.3, 2.2, 2.7), color: "#ffd48a", power: 9 + 5 * G1 });
    else if (s.visible) l.push({ pos: new THREE.Vector3(s.position.x + 0.3, 2.2, s.position.z + 1), color: "#ffd48a", power: 9 });
    l.push({ pos: new THREE.Vector3(-0.4, 2.6, 1.8), color: "#a9c4ff", power: 15 - 6 * G1 });
    if (G1 > 0) l.push({ pos: new THREE.Vector3(-0.4, 2.4, -2.9), color: "#ffb65c", power: 20 * G1 });
    this.scouts.forEach((q) => {
      if (q.root.visible) l.push({ pos: new THREE.Vector3(q.root.position.x - 0.7 * Math.sign(-q.root.scale.x) * -1, LEDGE + 1.6, -0.7), color: "#ff9040", power: 11 * (1 + 0.1 * Math.sin(t * 13)) });
    });
    return l.slice(0, 5);
  }
}

// ---------------------------------------------------------------- 5. Dawn
const HOME: [number, number][] = [[-4.4, -0.9], [-3.4, 0.6], [-1.4, 1.5], [1.4, 1.5], [3.8, 0.7], [5.6, -0.6], [6.9, -1.7]];

export class Dawn extends Spread {
  title = "Menuju Madinah";
  /** tall: the verse is set in four lines for an upright picture. */
  constructor(private tall = false) {
    super();
  }
  private a!: Person;
  private r!: ReturnType<typeof lightFigure>;
  private sun = new THREE.Group();
  private rays!: THREE.Mesh;
  private birds: THREE.Group[] = [];
  private clouds: THREE.Group[] = [];
  private scroll = new THREE.Group();
  private sheet!: THREE.Mesh;
  private rolls: THREE.Mesh[] = [];
  private path = curve(HOME);

  ground(g: G) {
    g.fillStyle = vgrad(g, -6.6, 6.6, "#dcab80", "#e8c79c", "#f2dcb8");
    g.fillRect(-10.4, -6.6, 20.8, 13.2);
    speckle(g, 36, 150, ["#fff6dc", "#d99a62", "#eab87c"], 0.16);
    for (let i = 0; i < 14; i++) {
      const y = -5.6 + i * 0.95;
      line(g, `M-10.4 ${y} C-6 ${y + 0.6} -2 ${y - 0.5} 2 ${y + 0.1} S8 ${y + 0.5} 10.4 ${y - 0.2}`, i % 2 ? "#fffbe8" : "#c98a52", 0.05, 0.3);
    }
    g.save();
    g.globalAlpha = 0.55;
    g.fillStyle = "#9fb36a";
    g.fill(oval(8.0, -3.0, 2.6, 1.7));
    g.fillStyle = "#7f9c56";
    g.fill(oval(8.2, -3.3, 1.8, 1.0));
    g.restore();
    const p = this.path.getPoints(40).map((v, i) => `${i ? "L" : "M"}${v.x} ${v.z}`).join(" ");
    dashedPath(g, p, 0.95, "#fbe8bf", "#b87842");
    pebbles(g, 39, 80, "#a06c40");
  }

  build() {
    this.put(skyPanel(19.6, 9.4, ["#3f86c6", "#86b6d8", "#f6b7a6", "#ffcf8e", "#ffe7b0"], 51, undefined, 0), 0, -6.2, { tilt: 0.08, delay: 0 });
    const rays = cut({ box: [-100, -100, 200, 200], pivot: [0, 0], unit: 0.034, px: 2.4, rim: 1, rimColor: "#fff3c4", depth: 0.05, detail: 300, shadow: false }, (g) => {
      let d = "";
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const q = i % 2 ? 62 : i % 4 ? 84 : 98;
        d += `${i ? "L" : "M"}${Math.cos(a) * q} ${Math.sin(a) * q}`;
      }
      layer(g, d + "Z", "#ffcf6b", 0);
    });
    const disc = cut({ box: [-60, -60, 120, 120], pivot: [0, 0], unit: 0.034, px: 2.4, rim: 1.4, rimColor: "#fffbe0", depth: 0.06, glow: true }, (g) => {
      layer(g, oval(0, 0, 56, 56), vgrad(g, -56, 56, "#fff6c9", "#ffc04d"), 0);
      layer(g, oval(0, 0, 42, 42), vgrad(g, -42, 42, "#fffbe4", "#ffd873"), 0);
    });
    disc.position.z = 0.1;
    disc.renderOrder = 4;
    (disc.material as THREE.Material[]).forEach((q) => (q.transparent = true));
    const h = halo("#ffb45a", 11, 0.32, true);
    this.rays = rays;
    this.sun.add(rays, disc, h);
    this.put(this.sun, -0.6, -5.75, { delay: 0 });
    this.put(ridge(19.4, 3.0, [0.5, 0.8, 0.6, 0.7, 0.4, 0.55, 0.4, 0.7, 0.55, 0.85, 0.6], ["#a58bb4", "#8a6f9c"], 53, { jag: true }), 0, -5.35, { tilt: 0.05, delay: 0.1 });
    this.put(ridge(12, 1.7, [0.05, 0.5, 0.8, 0.5, 0.75, 0.4, 0.1], ["#f3c088", "#d99860"], 57, { stripes: true }), 3.4, -4.7, { tilt: 0.08, delay: 0.25 });
    this.put(mountain(10.4, 6.6, 3.4, 4, ["#7a4a44", "#b0735a", "#dba27a", "#ffe0b4"], { peak: [-0.3, -0.2] }), -5.0, -3.9, { kind: "box", delay: 0.35 });
    // Cave door at the foot of the mountain.
    this.put(archSlab(4.2, 3.4, 2.1, 2.3, 7, ["#dcaa80", "#a87258"]), -4.6, -1.0, { delay: 0.65, tilt: 0.04 });
    this.put(cut({ box: [-14, -26, 28, 27], pivot: [0, 0], unit: 0.1, px: 5, rim: 0.4, rimColor: "#4a2a26", depth: 0.06 }, (g) =>
      layer(g, "M-14 1 L-14 -26 L14 -26 L14 1Z", vgrad(g, -26, 0, "#2a1820", "#5a3430"), 0)), -4.6, -1.35, { delay: 0.6 });
    // Madinah: palms and small houses at the end of the road.
    const H = (x: number, z: number, w: number, hh: number, d: number, s: number, c: string) =>
      this.put(house(w, hh, d, s, c, false), x, z, { kind: "box", ry: -0.3 });
    H(8.4, -3.9, 1.3, 1.3, 1.1, 61, "#f3d6a6");
    H(9.6, -2.9, 1.1, 1.0, 1.0, 64, "#eac795");
    H(7.2, -4.3, 1.1, 1.0, 1.0, 67, "#f6dcae");
    this.put(palm(71, 0.85), 6.3, -3.7);
    this.put(palm(73, 1.0), 9.6, -4.4);
    this.put(palm(75, 0.8), 9.7, -1.5);
    this.put(palm(77, 0.7), 7.9, -2.6);
    [[-7.9, 0.0, 0.9, 3], [-8.9, 1.6, 0.6, 5], [-1.6, -1.5, 0.5, 7], [0.9, -0.6, 0.34, 9], [-6.4, 2.8, 0.42, 13], [5.6, 3.6, 0.5, 14], [8.8, 2.2, 0.6, 16]].forEach(([x, z, s, n]) =>
      this.put(rock(s, n, ["#9a5f42", "#d99a68", "#ffdca4"]), x, z, { kind: "box" }));
    [[-7.6, 7.6, -4.2, 3.4], [3.6, 7.9, -4.8, 3.0], [8.0, 7.0, -3.4, 2.6]].forEach(([x, y, z, s]) => {
      const c = hanging(cloud(s, "#fffaf0", "#f7cdb6"));
      this.put(c, x, z, { kind: "hang", y, delay: 0.2 });
      this.clouds.push(c);
    });
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Group();
      for (const s of [-1, 1]) {
        const w = cut({ box: [0, 0, 60, 26], pivot: [2, 20], unit: 0.0105, px: 1.6, rim: 1.4, shadow: false, detail: 80 }, (g) =>
          layer(g, "M1 21 C14 2 36 0 58 10 C40 10 26 14 16 25Z", "#7a5a58", 0));
        w.scale.x = s;
        b.add(w);
      }
      this.group.add(b);
      this.birds.push(b);
    }
    this.r = lightFigure(false);
    this.walkOn(this.r, 0.2, 0);
    this.a = person("abuBakar", { back: true });
    this.walkOn(this.a, 0.2, 0);

    // The verse, on a scroll that unrolls above the book.
    const W = this.tall ? 84 : 150;
    const Hh = this.tall ? 76 : 46;
    this.sheet = cut({ box: [-W / 2, -Hh / 2, W, Hh], pivot: [0, 0], unit: 0.1, px: 13, rim: 0.3, depth: 0.05, detail: 160, shadow: true }, (g) => {
      layer(g, `M${-W / 2} ${-Hh / 2} H${W / 2} V${Hh / 2} H${-W / 2}Z`, vgrad(g, -Hh / 2, Hh / 2, "#fff8e4", "#f9eac6"), 0);
      g.strokeStyle = "#c08a35";
      g.lineWidth = 0.5;
      g.strokeRect(-W / 2 + 5, -Hh / 2 + 2.6, W - 10, Hh - 5.2);
      g.lineWidth = 0.2;
      g.strokeRect(-W / 2 + 6.2, -Hh / 2 + 3.8, W - 12.4, Hh - 7.6);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#6a3516";
      const [size, lines, foot] = this.tall
        ? [7.1, ["“Janganlah", "kamu bersedih,", "sesungguhnya Allah", "bersama kita.”"], 25.5] as const
        : [7.4, ["“Janganlah kamu bersedih,", "sesungguhnya Allah bersama kita.”"], 13.6] as const;
      g.font = `700 ${size}px 'Aref Ruqaa', 'Amiri', serif`;
      lines.forEach((l, i) => g.fillText(l, 0, this.tall ? -24 + i * 12 : -8.6 + i * 11));
      g.font = "500 5.2px 'Alegreya', 'Amiri', serif";
      g.fillStyle = "#a06a24";
      g.fillText("QS. At-Taubah: 40", 0, foot);
      const tail = this.tall ? 34 : 52;
      for (const s of [-1, 1]) {
        g.fill(new Path2D(starPath(s * 25, foot - 0.2, 1.5, 8, 0.6)));
        line(g, `M${s * 29} ${foot - 0.2} H${s * tail}`, "#c08a35", 0.35);
      }
    });
    this.scroll.add(this.sheet);
    for (const s of [-1, 1]) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, Hh / 10 + 0.3, 18), new THREE.MeshLambertMaterial({ color: CREAM }));
      const knob = new THREE.MeshLambertMaterial({ color: "#b67a2c" });
      for (const e of [-1, 1]) {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), knob);
        k.position.y = e * (Hh / 20 + 0.3);
        roll.add(k);
      }
      roll.castShadow = true;
      roll.position.z = 0.1;
      roll.userData.side = s;
      this.scroll.add(roll);
      this.rolls.push(roll);
    }
    // Drawn after every glow, so no light washes over the verse.
    this.scroll.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.renderOrder = 9;
      const own = (m: THREE.Material) => Object.assign(m.clone(), { transparent: true });
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    });
    this.group.add(this.scroll);
  }

  private step(t: number) {
    // Out of the cave, a pause at the door, then the road.
    const a = ease(t, at("sunrise") + 3.0, at("sunrise") + 6.0);
    const b = ramp(t, at("n5a") + 4.4, at("ayat") + 3);
    return a * 0.17 + b * 0.72;
  }

  move(t: number) {
    const rise = smooth(ramp(t, at("turn_fajar") + 2.4, at("n5a") + 1.5));
    this.sun.position.set(0, lerp(0.3, 5.0, rise), 0);
    this.rays.rotation.z = t * 0.10;
    this.sun.children[2].scale.setScalar(9 + rise * 3 + Math.sin(t) * 0.3);
    this.clouds.forEach((c, i) => {
      c.position.x = Math.sin(t * 0.16 + i * 2) * 0.7;
      c.rotation.y = Math.sin(t * 0.4 + i) * 0.16;
    });
    const show = ease(t, at("turn_fajar") + 2.8, at("turn_fajar") + 3.6);
    this.birds.forEach((b, i) => {
      const k = ((t - at("turn_fajar")) * 0.035 + i * 0.045 + (i % 2) * 0.02) % 1;
      b.visible = show > 0;
      b.position.set(lerp(-11, 13, k), 6.6 + Math.sin(k * 9 + i) * 0.6 + (i % 3) * 0.5, lerp(1.6, -4.4, k) + (i % 2) * 0.7);
      b.rotation.set(-0.5, 0.4, 0.08);
      const f = Math.sin(t * 8 + i * 1.7) * 0.55;
      b.children[0].rotation.z = -f;
      b.children[1].rotation.z = f;
      b.scale.setScalar(show);
    });
    const s = this.step(t);
    const s0 = this.step(t - 0.15);
    const going = clamp01((s - s0) * 160);
    const out = ease(t, at("sunrise") + 2.4, at("sunrise") + 3.2);
    const p = this.path.getPointAt(clamp01(s + 0.02));
    const q = this.path.getPointAt(clamp01(s - 0.10 * ramp(s, 0.03, 0.17)));
    place(this.r.root, p.x, p.z);
    place(this.a.root, q.x - (1 - ramp(s, 0, 0.17)) * 0.4, q.z);
    for (const o of [this.r.root, this.a.root]) {
      o.visible = out > 0;
      o.scale.setScalar(Math.max(0.01, outBack(out)));
    }
    const b = (t * 1.8 + 0.4) * Math.PI;
    this.r.tilt.position.y = Math.abs(Math.sin(b)) * 0.06 * going;
    this.r.tilt.rotation.z = Math.sin(b) * 0.02 * going;
    this.r.light(t, 0.5);
    walk(this.a, t, going, 1.8);

    const u = ease(t, at("ayat") - 0.2, at("ayat") + 1.5);
    this.scroll.visible = u > 0;
    // The paper unrolls; the writing itself is uncovered, not stretched.
    const w = Math.max(0.02, u);
    this.sheet.scale.x = w;
    const map = (this.sheet.material as THREE.MeshLambertMaterial[])[0].map as THREE.Texture;
    map.repeat.x = w;
    map.offset.x = (1 - w) / 2;
    this.rolls.forEach((r) => {
      r.position.x = r.userData.side * ((this.tall ? 4.2 : 7.5) * u + 0.18);
      r.rotation.y = r.userData.side * u * 9;
    });
    this.scroll.position.set(0, lerp(1.2, 4.3, ease(t, at("ayat") - 0.4, at("ayat") + 1.0)) + Math.sin(t * 1.1) * 0.05 + (this.tall ? 0.6 : 0), 4.2);
    this.scroll.scale.setScalar(lerp(0.5, 1, ease(t, at("ayat") - 0.2, at("ayat") + 1.0)));
  }

  /** The scroll turns to face the camera. */
  face(cam: THREE.Camera) {
    this.scroll.quaternion.copy(cam.quaternion);
  }

  lamps(): Lamp[] {
    const p = this.r.root.position;
    return this.r.root.visible ? [{ pos: new THREE.Vector3(p.x, 2, p.z + 1), color: "#ffe2a0", power: 2.5 }] : [];
  }
}
