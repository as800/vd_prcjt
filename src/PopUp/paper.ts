import * as THREE from "three";

/** Everything in the book is painted on a 2D canvas, then cut out along its own outline into thick paper. */

export type G = CanvasRenderingContext2D;
export type Paint = (g: G) => void;

export const CREAM = "#f6ecd6";

export const rnd = (seed: number) => {
  let a = seed * 7919 + 13;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext("2d", { willReadFrequently: false }) as G;
  return { c, g };
};

let grainCache: HTMLCanvasElement | null = null;
const grain = () => {
  if (grainCache) return grainCache;
  const { c, g } = canvas(512, 512);
  const r = rnd(3);
  const img = g.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) {
    const v = 226 + r() * 29;
    img.data.set([v, v - 1, v - 4, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  g.lineWidth = 0.7;
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = r() < 0.5 ? "rgba(255,255,255,.35)" : "rgba(120,95,60,.14)";
    const x = r() * 512;
    const y = r() * 512;
    const a = r() * 6.3;
    const l = 4 + r() * 14;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(a) * l,
      y + Math.sin(a) * l,
      x + Math.cos(a + 0.5) * l * 1.8,
      y + Math.sin(a + 0.5) * l * 1.8,
    );
    g.stroke();
  }
  grainCache = c;
  return c;
};

/** Paper fibre over whatever is already painted. */
export const addGrain = (g: G, w: number, h: number, strength = 0.8) => {
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = "multiply";
  g.globalAlpha = strength;
  g.fillStyle = g.createPattern(grain(), "repeat") as CanvasPattern;
  g.fillRect(0, 0, w, h);
  g.restore();
};

/** One sheet of coloured paper glued on the ones below: fills a path and drops a soft shadow on them only. */
export const layer = (
  g: G,
  d: string | Path2D,
  fill: string | CanvasGradient,
  shadow = 5,
  shadowColor = "rgba(30,14,6,.5)",
) => {
  const p = typeof d === "string" ? new Path2D(d) : d;
  if (shadow) {
    g.save();
    g.globalCompositeOperation = "source-atop";
    const k = g.getTransform().a;
    g.shadowColor = shadowColor;
    g.shadowBlur = shadow * k;
    g.shadowOffsetX = shadow * 0.25 * k;
    g.shadowOffsetY = shadow * 0.45 * k;
    g.fillStyle = "#000";
    g.fill(p);
    g.restore();
  }
  g.fillStyle = fill;
  g.fill(p);
};

export const line = (
  g: G,
  d: string,
  color: string,
  width: number,
  alpha = 1,
) => {
  g.save();
  g.globalAlpha *= alpha;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.stroke(new Path2D(d));
  g.restore();
};

export const vgrad = (g: G, y0: number, y1: number, ...colors: string[]) => {
  const q = g.createLinearGradient(0, y0, 0, y1);
  colors.forEach((c, i) => q.addColorStop(i / (colors.length - 1), c));
  return q;
};

export const oval = (x: number, y: number, rx: number, ry: number, rot = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  return p;
};

// ---------------------------------------------------------------- outline tracing
type Pt = [number, number];

const trace = (a: Float32Array, W: number, H: number): Pt[][] => {
  const iso = 0.5;
  const v = (x: number, y: number) => a[y * W + x];
  const next = new Map<number, { to: number; p: Pt }>();
  // Edge ids: horizontal edge right of node (x,y) = 2n, vertical edge below node (x,y) = 2n + 1.
  const id = (x: number, y: number, e: string) =>
    e === "T"
      ? 2 * (y * W + x)
      : e === "B"
        ? 2 * ((y + 1) * W + x)
        : e === "L"
          ? 2 * (y * W + x) + 1
          : 2 * (y * W + x + 1) + 1;
  const pt = (x: number, y: number, e: string): Pt => {
    const f = (p: number, q: number) => (iso - p) / (q - p);
    if (e === "T") return [x + f(v(x, y), v(x + 1, y)), y];
    if (e === "B") return [x + f(v(x, y + 1), v(x + 1, y + 1)), y + 1];
    if (e === "L") return [x, y + f(v(x, y), v(x, y + 1))];
    return [x + 1, y + f(v(x + 1, y), v(x + 1, y + 1))];
  };
  const T: Record<number, string> = {
    1: "LB", 2: "BR", 3: "LR", 4: "RT", 5: "RTLB", 6: "BT", 7: "LT",
    8: "TL", 9: "TB", 10: "TLBR", 11: "TR", 12: "RL", 13: "RB", 14: "BL",
  };
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const k =
        (v(x, y) > iso ? 8 : 0) +
        (v(x + 1, y) > iso ? 4 : 0) +
        (v(x + 1, y + 1) > iso ? 2 : 0) +
        (v(x, y + 1) > iso ? 1 : 0);
      const s = T[k];
      if (!s) continue;
      for (let i = 0; i < s.length; i += 2)
        next.set(id(x, y, s[i]), { to: id(x, y, s[i + 1]), p: pt(x, y, s[i]) });
    }
  const loops: Pt[][] = [];
  while (next.size) {
    const first = next.keys().next().value as number;
    const loop: Pt[] = [];
    let cur = first;
    for (;;) {
      const n = next.get(cur);
      if (!n) break;
      loop.push(n.p);
      next.delete(cur);
      cur = n.to;
    }
    if (loop.length > 6) loops.push(loop);
  }
  return loops;
};

const simplify = (p: Pt[], tol: number): Pt[] => {
  const keep = new Uint8Array(p.length);
  const n = p.length;
  // Split the closed loop at two far points so both halves are simplified as open lines.
  let far = 0;
  let best = 0;
  for (let i = 1; i < n; i++) {
    const d = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2;
    if (d > best) {
      best = d;
      far = i;
    }
  }
  keep[0] = keep[far] = 1;
  const stack: Pt[] = [
    [0, far],
    [far, n],
  ];
  while (stack.length) {
    const [i, j] = stack.pop() as Pt;
    const A = p[i];
    const B = p[j % n];
    const dx = B[0] - A[0];
    const dy = B[1] - A[1];
    const L = Math.hypot(dx, dy) || 1e-9;
    let m = -1;
    let md = tol;
    for (let k = i + 1; k < j; k++) {
      const d = Math.abs((p[k][0] - A[0]) * dy - (p[k][1] - A[1]) * dx) / L;
      if (d > md) {
        md = d;
        m = k;
      }
    }
    if (m > 0) {
      keep[m] = 1;
      stack.push([i, m], [m, j]);
    }
  }
  return p.filter((_, i) => keep[i]);
};

const area = (p: Pt[]) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i];
    const [c, d] = p[(i + 1) % p.length];
    s += a * d - c * b;
  }
  return s / 2;
};

const inside = (q: Pt, p: Pt[]) => {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i];
    const [xj, yj] = p[j];
    if (yi > q[1] !== yj > q[1] && q[0] < ((xj - xi) * (q[1] - yi)) / (yj - yi) + xi)
      r = !r;
  }
  return r;
};

// ---------------------------------------------------------------- the cut-out
export const texture = (c: HTMLCanvasElement, aniso = 2) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
};

const sideMaterials = new Map<string, THREE.Material>();
const sideMaterial = (color: string) => {
  let m = sideMaterials.get(color);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    sideMaterials.set(color, m);
  }
  return m;
};

export type CutOpts = {
  /** Painted area in art units: x, y (down), width, height. */
  box: [number, number, number, number];
  /** Art point that sits on the mesh origin (the hinge). */
  pivot: [number, number];
  /** World units per art unit. */
  unit: number;
  /** Canvas pixels per art unit. */
  px?: number;
  /** Width of the uncoloured paper edge, in art units. */
  rim?: number;
  rimColor?: string;
  /** Paper thickness in world units. */
  depth?: number;
  /** Unlit: the paper glows by itself. */
  glow?: boolean;
  shadow?: boolean;
  /** Resolution of the traced outline. */
  detail?: number;
};

export const cut = (o: CutOpts, paint: Paint): THREE.Mesh => {
  const { box, pivot, unit, px = 2, rim = 3, rimColor = CREAM } = o;
  const { depth = 0.05, glow = false, shadow = true, detail = 200 } = o;
  const pad = rim + 2;
  const [bx, by, bw, bh] = [box[0] - pad, box[1] - pad, box[2] + pad * 2, box[3] + pad * 2];
  const W = Math.round(bw * px);
  const H = Math.round(bh * px);
  const art = canvas(W, H);
  art.g.setTransform(px, 0, 0, px, -bx * px, -by * px);
  paint(art.g);

  // Paper edge: the silhouette, grown by `rim`.
  const sil = canvas(W, H);
  sil.g.drawImage(art.c, 0, 0);
  sil.g.globalCompositeOperation = "source-in";
  sil.g.fillStyle = rimColor;
  sil.g.fillRect(0, 0, W, H);
  const grown = canvas(W, H);
  const n = rim > 0 ? 20 : 1;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    grown.g.drawImage(sil.c, Math.cos(a) * rim * px, Math.sin(a) * rim * px);
  }
  grown.g.drawImage(sil.c, 0, 0);

  // Outline of the grown silhouette -> polygons with holes.
  const k = detail / Math.max(W, H);
  const mw = Math.ceil(W * k) + 2;
  const mh = Math.ceil(H * k) + 2;
  const { g: mg } = canvas(mw, mh);
  mg.imageSmoothingQuality = "high";
  mg.drawImage(grown.c, 1, 1, W * k, H * k);
  const id = mg.getImageData(0, 0, mw, mh).data;
  const alpha = new Float32Array(mw * mh);
  for (let i = 0; i < alpha.length; i++) alpha[i] = id[i * 4 + 3] / 255;
  for (let x = 0; x < mw; x++) alpha[x] = alpha[(mh - 1) * mw + x] = 0;
  for (let y = 0; y < mh; y++) alpha[y * mw] = alpha[y * mw + mw - 1] = 0;
  const loops = trace(alpha, mw, mh)
    .map((l) => ({ p: simplify(l, 0.22), a: area(l) }))
    .filter((l) => Math.abs(l.a) > 6 && l.p.length > 2)
    .sort((a, b) => Math.abs(b.a) - Math.abs(a.a));
  const sign = Math.sign(loops[0].a);
  const world = ([x, y]: Pt) =>
    new THREE.Vector2(
      ((x - 1) / k / px + bx - pivot[0]) * unit,
      (pivot[1] - ((y - 1) / k / px + by)) * unit,
    );
  const outer = loops
    .filter((l) => Math.sign(l.a) === sign)
    .map((l) => ({ l, shape: new THREE.Shape(l.p.map(world)) }));
  loops
    .filter((l) => Math.sign(l.a) !== sign)
    .forEach((h) => {
      const host = [...outer].reverse().find((o2) => inside(h.p[0], o2.l.p));
      host?.shape.holes.push(new THREE.Path(h.p.map(world)));
    });

  const geo = new THREE.ExtrudeGeometry(outer.map((o2) => o2.shape), {
    depth,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.translate(0, 0, -depth / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++)
    uv.setXY(
      i,
      (pos.getX(i) / unit + pivot[0] - bx) / bw,
      1 - (pivot[1] - pos.getY(i) / unit - by) / bh,
    );

  const out = canvas(W, H);
  out.g.fillStyle = rimColor;
  out.g.fillRect(0, 0, W, H);
  out.g.drawImage(art.c, 0, 0);
  if (!glow) addGrain(out.g, W, H);
  const map = texture(out.c);
  const face = glow
    ? new THREE.MeshBasicMaterial({ map })
    : new THREE.MeshLambertMaterial({ map });
  const mesh = new THREE.Mesh(geo, [
    face,
    glow ? new THREE.MeshBasicMaterial({ color: rimColor }) : sideMaterial(rimColor),
  ]);
  mesh.castShadow = shadow && !glow;
  mesh.receiveShadow = !glow;
  return mesh;
};

// ---------------------------------------------------------------- light helpers
let haloTex: THREE.Texture | null = null;
const haloMap = () => {
  if (!haloTex) {
    const { c, g } = canvas(256, 256);
    const q = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    q.addColorStop(0, "rgba(255,255,255,1)");
    q.addColorStop(0.22, "rgba(255,255,255,.5)");
    q.addColorStop(0.55, "rgba(255,255,255,.13)");
    q.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, 256, 256);
    haloTex = new THREE.CanvasTexture(c);
  }
  return haloTex;
};

/** Light lying on the page. */
export const pool = (color: string, size: number, opacity: number) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size * 0.62),
    new THREE.MeshBasicMaterial({
      map: haloMap(), color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.05;
  return m;
};

/** Additive glow facing the camera. `bloom` ignores depth, so it never cuts through a figure beside it. */
export const halo = (color: string, size: number, opacity = 1, bloom = false) => {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloMap(),
      color,
      opacity,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: !bloom,
    }),
  );
  s.scale.setScalar(size);
  return s;
};
