import * as THREE from "three";
import { Book, spreadTexture } from "./book";
import { addGrain, canvas, halo, rnd, texture } from "./paper";
import { flame, flicker } from "./people";
import { Cave, Dawn, Desert, Makkah, Mouth, Spread } from "./spreads";
import { activate, at, clamp01, Cut, ease, end, lerp, ramp, smooth, TIMELINES } from "./time";

type Light = { sky: string; earth: string; amb: number; key: string; pow: number; dir: [number, number, number] };

const NIGHT: Light = { sky: "#8fa6ec", earth: "#5a4a6a", amb: 1.55, key: "#c3d2ff", pow: 2.0, dir: [-9, 17, 9] };
const LIGHTS: Record<string, Light> = {
  cover: { sky: "#ffe6c0", earth: "#6a4630", amb: 1.7, key: "#ffe2b0", pow: 2.3, dir: [-10, 18, 6] },
  makkah: { ...NIGHT, amb: 1.6 },
  gurun: { ...NIGHT, amb: 1.7, pow: 2.3 },
  mulut: { ...NIGHT, amb: 1.5, pow: 2.1, dir: [-10, 16, 12] },
  gua: { sky: "#8b9be0", earth: "#4a3a60", amb: 1.35, key: "#b9caff", pow: 1.5, dir: [-8, 15, 14] },
  fajar: { sky: "#e6ecff", earth: "#b98a78", amb: 1.6, key: "#ffe0b4", pow: 1.95, dir: [-5, 14, 11] },
};

/** Camera keys: time, target x y z, distance, pitch (degrees above the table), azimuth. */
type Key = [number, number, number, number, number, number, number];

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

/** Upright picture: closer, from higher up, so the depth of the page fills the frame. */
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

const SPREADS = [
  { id: "makkah", make: (tall: boolean) => new Makkah(tall) },
  { id: "gurun", make: () => new Desert() },
  { id: "mulut", make: () => new Mouth() },
  { id: "gua", make: () => new Cave() },
  { id: "fajar", make: (tall: boolean) => new Dawn(tall) },
];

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

  constructor(cv: HTMLCanvasElement, width: number, height: number, ratio: number, private version: Cut) {
    activate(version);
    const tall = height > width;
    this.keys = tall ? cameraTall() : camera();
    this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene.background = new THREE.Color("#120b0a");
    this.cam = new THREE.PerspectiveCamera(tall ? 40 : 28, width / height, 0.5, 140);

    this.spreads = SPREADS.map((s) => {
      const q = s.make(tall);
      q.build();
      this.scene.add(q.group);
      return q;
    });
    this.book = new Book(this.spreads.map((s, i) => spreadTexture((g) => s.ground(g), i + 1, s.title)));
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
    const t = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshLambertMaterial({ map }));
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
    let a = LIGHTS.cover;
    let b = a;
    let k = 0;
    for (const s of SPREADS) {
      const t0 = at("turn_" + s.id) + 0.8;
      if (t < t0) break;
      a = k >= 1 || b !== a ? b : a;
      b = LIGHTS[s.id];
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
    // Dawn brightens with the sun; the cave warms with the light on its wall.
    const d = at("turn_fajar") + 2.4;
    if (t > d) {
      const u = ease(t, d, at("n5a") + 1.5);
      this.hemi.intensity *= lerp(0.72, 1, u);
      this.key.intensity *= lerp(0.45, 1, u);
    }
    const cave = this.spreads[3] as Cave;
    if (t > at("hands") && t < d) {
      const u = cave.glow(t) * (1 - ease(t, at("turn_fajar"), d));
      this.hemi.color.lerp(new THREE.Color("#ffdcae"), u * 0.4);
      this.hemi.intensity += u * 0.2;
    }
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
    activate(this.version);
    const last = TIMELINES[this.version].duration + 9;
    // Which spread is open, and how far the page has turned.
    const open = smooth(ramp(t, at("turn_makkah") + 0.2, at("turn_makkah") + 1.9));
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
    (this.spreads[4] as Dawn).face(this.cam);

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
