import * as THREE from "three";
import { Book, Cover, spreadTexture } from "./book";
import { addGrain, canvas, halo, rnd, texture } from "./paper";
import { flame, flicker } from "./people";
import { Spread } from "./spread";
import { activate, at, clamp01, Cut, ease, lerp, ramp, smooth, Timeline } from "./time";

export type Light = { sky: string; earth: string; amb: number; key: string; pow: number; dir: [number, number, number] };

/** Camera keys: time, target x y z, distance, pitch (degrees above the table), azimuth. */
export type Key = [number, number, number, number, number, number, number];

/** Everything that differs from one pop-up film to the next. */
export type Story = {
  /** Folder in public/ with audio.mp3 and audio-short.mp3. */
  id: string;
  timelines: Record<Cut, Timeline>;
  speakers: Record<string, { name: string; color: string } | undefined>;
  cover: Cover;
  /** In page order; the page turn that opens a spread is the beat "turn_" + id. */
  spreads: { id: string; make: (tall: boolean) => Spread; light: Light }[];
  coverLight: Light;
  /** tall: an upright picture, closer and from higher up, so the depth of the page fills the frame. */
  camera: (tall: boolean) => Key[];
  /** Last touch on the light of a frame. */
  tint?: (t: number, hemi: THREE.HemisphereLight, key: THREE.DirectionalLight, spreads: Spread[]) => void;
  /** How dark the picture is at its edges, 0..1. */
  edge?: (t: number) => number;
};

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam: THREE.PerspectiveCamera;
  private book: Book;
  private spreads: Spread[];
  private hemi = new THREE.HemisphereLight();
  private key = new THREE.DirectionalLight();
  private lamps: THREE.PointLight[] = [];
  private keys: Key[];
  private candle = flame(1.1);
  private candleLight = new THREE.PointLight("#ffa75a", 34, 24, 1.7);
  private motes: THREE.Sprite[] = [];

  constructor(cv: HTMLCanvasElement, width: number, height: number, ratio: number, private story: Story, private version: Cut) {
    activate(story.timelines[version]);
    const tall = height > width;
    this.keys = story.camera(tall);
    this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene.background = new THREE.Color("#120b0a");
    this.cam = new THREE.PerspectiveCamera(tall ? 40 : 28, width / height, 0.5, 140);

    this.spreads = story.spreads.map((s) => {
      const q = s.make(tall);
      q.build();
      this.scene.add(q.group);
      return q;
    });
    this.book = new Book(this.spreads.map((s, i) => spreadTexture((g) => s.ground(g), i + 1, s.title)), story.cover);
    this.scene.add(this.book.group);
    this.table();

    const k = this.key;
    k.castShadow = true;
    k.shadow.mapSize.set(2048, 2048);
    Object.assign(k.shadow.camera, { left: -15, right: 15, top: 14, bottom: -12, near: 2, far: 50 });
    k.shadow.bias = -0.0006;
    k.shadow.normalBias = 0.03;
    k.shadow.radius = 3;
    k.shadow.intensity = 0.85;
    this.scene.add(this.hemi, k, k.target);
    for (let i = 0; i < 5; i++) {
      const l = new THREE.PointLight("#ffffff", 0, 11, 1.5);
      this.lamps.push(l);
      this.scene.add(l);
    }
    for (let i = 0; i < 34; i++) {
      const m = halo("#ffe6b0", 0.16, 0.5);
      this.motes.push(m);
      this.scene.add(m);
    }
  }

  private table() {
    const { c, g } = canvas(2048, 2048);
    const r = rnd(77);
    g.fillStyle = "#4a2c1b";
    g.fillRect(0, 0, 2048, 2048);
    for (let p = 0; p < 8; p++) {
      const y = p * 256;
      g.fillStyle = ["#53311d", "#472917", "#5a3721", "#4d2d1a"][p % 4];
      g.fillRect(0, y, 2048, 253);
      for (let i = 0; i < 90; i++) {
        const y0 = y + r() * 253;
        g.strokeStyle = r() < 0.5 ? "rgba(20,8,2,.22)" : "rgba(210,150,90,.10)";
        g.lineWidth = 1 + r() * 3;
        g.beginPath();
        g.moveTo(0, y0);
        g.bezierCurveTo(600, y0 + (r() - 0.5) * 34, 1400, y0 + (r() - 0.5) * 34, 2048, y0);
        g.stroke();
      }
      g.fillStyle = "rgba(12,5,2,.8)";
      g.fillRect(0, y + 253, 2048, 3);
    }
    addGrain(g, 2048, 2048, 0.5);
    const map = texture(c, 4);
    // In tiles: as two huge triangles, SwiftShader drew it over the whole picture at a few camera positions.
    const t = new THREE.Mesh(new THREE.PlaneGeometry(64, 64, 32, 32), new THREE.MeshLambertMaterial({ map }));
    t.rotation.x = -Math.PI / 2;
    t.position.set(0, -0.73, 0);
    t.receiveShadow = true;
    this.scene.add(t);

    // A candle and prayer beads beside the book.
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 2.4, 24), new THREE.MeshLambertMaterial({ color: "#f3e2bd" }));
    wax.position.set(-13.6, 0.5, -5.2);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.25, 0.32, 32), new THREE.MeshLambertMaterial({ color: "#7d5a2c" }));
    dish.position.set(-13.6, -0.57, -5.2);
    this.candle.position.set(-13.6, 1.72, -5.1);
    this.candleLight.position.set(-13.2, 3.4, -4.2);
    for (const m of [wax, dish]) m.castShadow = m.receiveShadow = true;
    this.scene.add(wax, dish, this.candle, this.candleLight);

    const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 14, 10), new THREE.MeshLambertMaterial({ color: "#7a2f1c" }), 33);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 33; i++) {
      const a = (i / 33) * Math.PI * 2;
      const q = 1.75 + 0.35 * Math.sin(a * 2 + 0.6) + 0.18 * Math.sin(a * 3);
      m4.setPosition(13.6 + Math.cos(a) * q, -0.52, 4.4 + Math.sin(a) * q * 1.15);
      beads.setMatrixAt(i, m4);
    }
    beads.castShadow = beads.receiveShadow = true;
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.1, 10), new THREE.MeshLambertMaterial({ color: "#2f6b62" }));
    tassel.rotation.set(Math.PI / 2, 0, -2.4);
    tassel.position.set(12.9, -0.56, 7.0);
    tassel.castShadow = true;
    this.scene.add(beads, tassel);
  }

  private moods(t: number) {
    let a = this.story.coverLight;
    let b = a;
    let k = 0;
    for (const s of this.story.spreads) {
      const t0 = at("turn_" + s.id) + 0.8;
      if (t < t0) break;
      a = k >= 1 || b !== a ? b : a;
      b = s.light;
      k = ease(t, t0, t0 + 1.7);
      if (k >= 1) a = b;
    }
    const mix = (x: string, y: string) => new THREE.Color(x).lerp(new THREE.Color(y), k);
    this.hemi.color.copy(mix(a.sky, b.sky));
    this.hemi.groundColor.copy(mix(a.earth, b.earth));
    this.hemi.intensity = lerp(a.amb, b.amb, k);
    this.key.color.copy(mix(a.key, b.key));
    this.key.intensity = lerp(a.pow, b.pow, k);
    this.key.position.set(lerp(a.dir[0], b.dir[0], k), lerp(a.dir[1], b.dir[1], k), lerp(a.dir[2], b.dir[2], k));
    this.story.tint?.(t, this.hemi, this.key, this.spreads);
  }

  private shoot(t: number) {
    const K = this.keys;
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const [a, b] = [K[i], K[i + 1]];
    const k = smooth(ramp(t, a[0], b[0]));
    const v = a.map((x, j) => lerp(x, b[j], k));
    const [, x, y, z, dist] = v;
    const pitch = ((v[5] + Math.sin(t * 0.37) * 0.35) * Math.PI) / 180;
    const az = ((v[6] + Math.sin(t * 0.29) * 0.7) * Math.PI) / 180;
    this.cam.position.set(
      x + Math.sin(az) * Math.cos(pitch) * dist,
      y + Math.sin(pitch) * dist,
      z + Math.cos(az) * Math.cos(pitch) * dist,
    );
    this.cam.lookAt(x, y, z);
    this.cam.updateMatrixWorld();
  }

  render(t: number) {
    const { timelines, spreads: SPREADS } = this.story;
    activate(timelines[this.version]);
    const last = timelines[this.version].duration + 9;
    const first = at("turn_" + SPREADS[0].id);
    // Which spread is open, and how far the page has turned.
    const open = smooth(ramp(t, first + 0.2, first + 1.9));
    let cur = 0;
    let turn = 0;
    for (let i = 1; i < SPREADS.length; i++) {
      const s = at("turn_" + SPREADS[i].id);
      if (t >= s + 2.05) cur = i;
      else if (t > s + 0.6) turn = clamp01(ramp(t, s + 0.6, s + 2.05));
    }
    this.book.update(open, cur, turn);
    this.spreads.forEach((s, i) => {
      const t0 = at("turn_" + SPREADS[i].id) + (i ? 1.75 : 1.7);
      const t1 = i + 1 < SPREADS.length ? at("turn_" + SPREADS[i + 1].id) : last;
      s.group.visible = t >= t0 && t < t1 + 0.75;
      if (!s.group.visible) return;
      s.fold(t, t0, t1);
      s.move(t);
    });
    this.moods(t);
    this.shoot(t);
    this.spreads.forEach((s) => s.group.visible && s.face(this.cam));

    const lit = this.spreads.flatMap((s, i) => {
      if (!s.group.visible) return [];
      const t0 = at("turn_" + SPREADS[i].id) + 2.2;
      const t1 = i + 1 < SPREADS.length ? at("turn_" + SPREADS[i + 1].id) : last;
      const k = ease(t, t0, t0 + 0.9) * (1 - ease(t, t1, t1 + 0.5));
      return s.lamps(t).map((l) => ({ ...l, power: l.power * k }));
    });
    this.lamps.forEach((l, i) => {
      const s = lit[i];
      l.intensity = s ? s.power : 0;
      if (s) {
        l.position.copy(s.pos);
        l.color.set(s.color);
      }
    });
    this.candleLight.intensity = 34 * flicker(this.candle, t, 3);
    this.motes.forEach((m, i) => {
      const s = i * 1.618;
      const y = (t * (0.12 + (i % 5) * 0.025) + s) % 1;
      m.position.set(Math.sin(s * 12.9) * 10 + Math.sin(t * 0.3 + s) * 0.6, 0.6 + ((y * 7 + i) % 7), Math.cos(s * 7.7) * 5.5);
      m.material.opacity = 0.45 * open * (0.5 + 0.5 * Math.sin(t * 1.3 + s * 4)) * Math.sin(Math.PI * clamp01((m.position.y - 0.6) / 7));
    });
    this.renderer.render(this.scene, this.cam);
  }
}
