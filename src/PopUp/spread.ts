import * as THREE from "three";
import { pageY } from "./book";
import { G, oval, rnd } from "./paper";
import { hanging, moon, star3d } from "./places";
import { clamp01, lerp, outBack, ramp, smooth } from "./time";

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
  /** Pieces that turn towards the camera do so here. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  face(cam: THREE.Camera) {}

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
export const speckle = (g: G, seed: number, n: number, colors: string[], a = 0.12, s = 0.9) => {
  const r = rnd(seed);
  g.save();
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.fill(oval((r() - 0.5) * 21, (r() - 0.5) * 13.4, s * (0.3 + r()), s * (0.12 + r() * 0.35), (r() - 0.5) * 0.6));
  }
  g.restore();
};

export const pebbles = (g: G, seed: number, n: number, c = "#7a5130") => {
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

export const dashedPath = (g: G, d: string, w: number, c: string, edge: string) => {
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

export const curve = (pts: [number, number][]) =>
  new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));

export const place = (o: THREE.Object3D, x: number, z: number) => {
  o.position.set(x, pageY(x), z);
};

/** Paper puppets turn by squashing through zero width. */
export const facing = (dir: number) => (Math.abs(dir) < 0.06 ? 0.06 * (Math.sign(dir) || 1) : dir);

export const nightSky = ["#0b1a44", "#1d3a78", "#4a6bab"];
export const nightStars = (s: Spread & { hangStar: (x: number, y: number, z: number, k: number) => void }, l: number[][]) =>
  l.forEach(([x, y, z, k]) => s.hangStar(x, y, z, k));

/** Adds a moon and stars that hang and sway. */
export abstract class NightSpread extends Spread {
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
