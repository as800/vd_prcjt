import * as THREE from "three";
import { addGrain, canvas, CREAM, G, rnd, texture } from "./paper";
import { clamp01, lerp, smooth } from "./time";

export const PW = 10.4; // page width
export const PH = 13.2; // page height (depth on the table)
const THICK = 0.55;

/** Height of the page surface: flat, dipping into the gutter. */
export const pageY = (x: number) => {
  const k = clamp01(1 - Math.abs(x) / 1.5);
  return -0.3 * k * k;
};

export const FONT_TITLE = "'Aref Ruqaa', 'Amiri', serif";
export const FONT_TEXT = "'Alegreya', 'Amiri', serif";

/** Paints both pages of a spread. Units on the canvas are world units, origin in the gutter. */
export const spreadTexture = (paint: (g: G) => void, no: number, title: string) => {
  const S = 112;
  const W = PW * 2 * S;
  const H = PH * S;
  const { c, g } = canvas(W, H);
  g.setTransform(S, 0, 0, S, W / 2, H / 2);
  g.fillStyle = CREAM;
  g.fillRect(-PW, -PH / 2, PW * 2, PH);
  // Illustration, with a soft watercolour edge towards the paper margin.
  const { c: ic, g: ig } = canvas(W, H);
  ig.setTransform(S, 0, 0, S, W / 2, H / 2);
  paint(ig);
  ig.globalCompositeOperation = "destination-in";
  const m = canvas(W / 8, H / 8);
  m.g.filter = "blur(3px)";
  m.g.setTransform(S / 8, 0, 0, S / 8, W / 16, H / 16);
  m.g.fillStyle = "#000";
  const r = rnd(no + 40);
  m.g.beginPath();
  const ex = PW - 0.55;
  const ez = PH / 2 - 0.55;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 60; i++) pts.push([lerp(-ex, ex, i / 60), -ez]);
  for (let i = 1; i <= 40; i++) pts.push([ex, lerp(-ez, ez - 1.0, i / 40)]);
  for (let i = 1; i <= 60; i++) pts.push([lerp(ex, -ex, i / 60), ez - 1.0]);
  for (let i = 1; i < 40; i++) pts.push([-ex, lerp(ez - 1.0, -ez, i / 40)]);
  pts.forEach(([x, y], i) => {
    const q: [number, number] = [x + (r() - 0.5) * 0.22, y + (r() - 0.5) * 0.22];
    if (i) m.g.lineTo(...q);
    else m.g.moveTo(...q);
  });
  m.g.fill();
  ig.setTransform(1, 0, 0, 1, 0, 0);
  ig.drawImage(m.c, 0, 0, W, H);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(ic, 0, 0);
  g.restore();

  // Chapter heading and page numbers in the bottom margin.
  g.textBaseline = "middle";
  g.fillStyle = "#6b3d1e";
  g.font = `700 0.62px ${FONT_TITLE}`;
  g.textAlign = "left";
  g.fillText(title, -PW + 0.95, PH / 2 - 0.92);
  g.font = `500 0.42px ${FONT_TEXT}`;
  g.fillText(String(no * 2), -PW + 0.42, PH / 2 - 0.88);
  g.textAlign = "right";
  g.fillText(String(no * 2 + 1), PW - 0.42, PH / 2 - 0.88);
  g.strokeStyle = "rgba(150,96,40,.65)";
  g.lineWidth = 0.035;
  g.beginPath();
  g.moveTo(0.9, PH / 2 - 0.92);
  g.lineTo(PW - 1.2, PH / 2 - 0.92);
  g.stroke();
  for (const x of [0.9, PW - 1.2, (0.9 + PW - 1.2) / 2]) {
    g.save();
    g.translate(x, PH / 2 - 0.92);
    g.rotate(Math.PI / 4);
    g.fillStyle = "#a8692c";
    g.fillRect(-0.11, -0.11, 0.22, 0.22);
    g.restore();
  }
  // Gutter shadow.
  const q = g.createLinearGradient(-1.1, 0, 1.1, 0);
  q.addColorStop(0, "rgba(70,40,15,0)");
  q.addColorStop(0.5, "rgba(60,32,12,.55)");
  q.addColorStop(1, "rgba(70,40,15,0)");
  g.fillStyle = q;
  g.fillRect(-1.1, -PH / 2, 2.2, PH);
  addGrain(g, W, H, 0.75);
  return texture(c, 4);
};

const coverTexture = () => {
  const S = 100;
  const W = 10.8;
  const H = 13.8;
  const { c, g } = canvas(W * S, H * S);
  g.setTransform(S, 0, 0, S, (W * S) / 2, (H * S) / 2);
  const q = g.createRadialGradient(0, -1, 1, 0, 0, 9);
  q.addColorStop(0, "#23605c");
  q.addColorStop(1, "#0f3436");
  g.fillStyle = q;
  g.fillRect(-W / 2, -H / 2, W, H);
  const r = rnd(9);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.035)";
    g.beginPath();
    g.ellipse((r() - 0.5) * W, (r() - 0.5) * H, 0.02 + r() * 0.07, 0.02 + r() * 0.04, r() * 3, 0, 7);
    g.fill();
  }
  const gold = g.createLinearGradient(-5, -6, 5, 6);
  ["#f3d68a", "#c8923a", "#ffe9ac", "#bf8430", "#f2d081"].forEach((x, i) => gold.addColorStop(i / 4, x));
  g.strokeStyle = gold;
  g.fillStyle = gold;
  const frame = (d: number, w: number) => {
    g.lineWidth = w;
    g.strokeRect(-W / 2 + d, -H / 2 + d, W - 2 * d, H - 2 * d);
  };
  frame(0.55, 0.09);
  frame(0.78, 0.03);
  frame(1.55, 0.05);
  // Eight-pointed stars between the frames.
  const star = (x: number, y: number, s: number) => {
    for (const a of [0, Math.PI / 4]) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillRect(-s, -s, 2 * s, 2 * s);
      g.restore();
    }
    g.save();
    g.fillStyle = "#174a49";
    g.beginPath();
    g.arc(x, y, s * 0.62, 0, 7);
    g.fill();
    g.restore();
    g.beginPath();
    g.arc(x, y, s * 0.3, 0, 7);
    g.fill();
  };
  const a = W / 2 - 1.165;
  const b = H / 2 - 1.165;
  for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) star(lerp(-a, a, i / 8), s * b, 0.17);
  for (let i = 1; i < 11; i++) for (const s of [-1, 1]) star(s * a, lerp(-b, b, i / 11), 0.17);
  // Window: a pointed arch with the mountain, the cave and a crescent.
  g.save();
  const arch = new Path2D("M-2.9 1.6 L-2.9 -2.2 C-2.9 -4 -1.3 -4.6 0 -5.1 C1.3 -4.6 2.9 -4 2.9 -2.2 L2.9 1.6 Z");
  const sky = g.createLinearGradient(0, -5, 0, 1.6);
  sky.addColorStop(0, "#0d2247");
  sky.addColorStop(1, "#3f5f9c");
  g.fillStyle = sky;
  g.fill(arch);
  g.clip(arch);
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
  g.restore();
  g.lineWidth = 0.1;
  g.stroke(arch);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 1.5px ${FONT_TITLE}`;
  g.fillText("Hijrah", 0, 2.55);
  g.font = `700 1.16px ${FONT_TITLE}`;
  g.fillText("di Gua Tsur", 0, 3.95);
  star(0, 5.0, 0.14);
  // The cover is modelled lying open, so on the closed book it is seen turned by half a circle.
  const t = texture(c, 4);
  t.center.set(0.5, 0.5);
  t.rotation = Math.PI;
  return t;
};

/** Samples across a page, close together in the curved gutter. */
const COLS = 30;
const column = (i: number) => PW * (i / COLS) ** 2 - (i ? 0 : 0.02);

const pageGeometry = (side: 1 | -1) => {
  const geo = new THREE.PlaneGeometry(PW, PH, COLS, 1);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const c = i % (COLS + 1);
    p.setX(i, side > 0 ? column(c) : -column(COLS - c));
  }
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, pageY(p.getX(i)));
    uv.setXY(i, (p.getX(i) + PW) / (2 * PW), 0.5 - p.getZ(i) / PH);
  }
  geo.computeVertexNormals();
  return geo;
};

const NX = 36;
const NZ = 6;

export class Book {
  group = new THREE.Group();
  private leftHalf = new THREE.Group();
  private left: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private right: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private sheet = new THREE.Group();
  private front: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private back: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;

  constructor(private pages: THREE.Texture[]) {
    const page = (side: 1 | -1) => {
      const m = new THREE.Mesh(
        pageGeometry(side),
        new THREE.MeshLambertMaterial({ map: pages[0] }),
      );
      m.receiveShadow = true;
      return m;
    };
    this.left = page(-1);
    this.right = page(1);

    // Page block and hard cover, one half each side of the spine.
    const edge = canvas(8, 128);
    const r = rnd(2);
    for (let i = 0; i < 128; i++) {
      const v = 205 + r() * 45;
      edge.g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.8})`;
      edge.g.fillRect(0, i, 8, 1);
    }
    const edgeMat = new THREE.MeshLambertMaterial({ map: texture(edge.c) });
    const leather = new THREE.MeshLambertMaterial({ color: "#143f40" });
    const half = (side: 1 | -1, outside: THREE.Material) => {
      const s = new THREE.Shape();
      s.moveTo(0, -THICK);
      s.lineTo(side * PW, -THICK);
      for (let i = COLS; i >= 0; i--) {
        const x = side * column(i);
        s.lineTo(x, pageY(x) - 0.02);
      }
      const block = new THREE.Mesh(
        new THREE.ExtrudeGeometry(s, { depth: PH, bevelEnabled: false }),
        edgeMat,
      );
      block.position.z = -PH / 2;
      const uv = block.geometry.attributes.uv;
      const p = block.geometry.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, p.getY(i) / THICK);
      block.receiveShadow = true;
      const cover = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.16, 13.8), [
        leather, leather, leather, outside, leather, leather,
      ]);
      cover.position.set(side * 5.4, -THICK - 0.08, 0);
      cover.castShadow = cover.receiveShadow = true;
      block.castShadow = true;
      const g = new THREE.Group();
      g.add(block, cover);
      return g;
    };
    const art = new THREE.MeshLambertMaterial({ map: coverTexture() });
    this.leftHalf.add(half(-1, art), this.left);
    this.group.add(half(1, leather), this.right, this.leftHalf, this.sheet);

    // The turning sheet: two skins of one grid, printed front and back.
    const skin = (isFront: boolean) => {
      const geo = new THREE.PlaneGeometry(PW, PH, NX, NZ);
      const uv = geo.attributes.uv;
      for (let j = 0; j <= NZ; j++)
        for (let i = 0; i <= NX; i++) {
          const u = i / NX;
          uv.setXY(j * (NX + 1) + i, isFront ? 0.5 + u / 2 : 0.5 - u / 2, 1 - j / NZ);
        }
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshLambertMaterial({
          map: pages[0],
          side: isFront ? THREE.FrontSide : THREE.BackSide,
        }),
      );
      m.castShadow = isFront;
      m.receiveShadow = true;
      m.frustumCulled = false;
      return m;
    };
    this.front = skin(true);
    this.back = skin(false);
    this.sheet.add(this.front, this.back);
  }

  private show(m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>, i: number) {
    m.material.map = this.pages[i];
  }

  /** open: 0 closed, 1 lying open. spread: index shown. turn: 0..1 progress towards spread + 1. */
  update(open: number, spread: number, turn: number) {
    this.leftHalf.rotation.z = -Math.PI * (1 - open);
    // Closed, the two page surfaces would share one plane.
    this.leftHalf.position.y = 0.02 * (1 - open);
    const turning = turn > 0 && turn < 1;
    this.sheet.visible = turning;
    this.show(this.left, turn >= 1 ? spread + 1 : spread);
    this.show(this.right, turn > 0 ? spread + 1 : spread);
    if (!turning) return;
    this.show(this.front, spread);
    this.show(this.back, spread + 1);
    const p = smooth(turn);
    const curl = Math.sin(2 * Math.PI * p) * 0.75 + Math.sin(Math.PI * p) * 0.25;
    const pf = this.front.geometry.attributes.position;
    const pb = this.back.geometry.attributes.position;
    for (let j = 0; j <= NZ; j++) {
      const z = (j / NZ - 0.5) * PH;
      const skew = Math.sin(Math.PI * p) * 0.16 * (z / PH);
      let x = 0;
      let y = -0.28 + 0.28 * Math.sin(Math.PI * p);
      for (let i = 0; i <= NX; i++) {
        const s = i / NX;
        const k = j * (NX + 1) + i;
        const yy = Math.max(y, pageY(x) + 0.012);
        pf.setXYZ(k, x, yy, z);
        pb.setXYZ(k, x, yy, z);
        const phi = clamp01(p + (curl * (s - 0.35) + skew * s) / Math.PI) * Math.PI;
        x += (Math.cos(phi) * PW) / NX;
        y += (Math.sin(phi) * PW) / NX;
      }
    }
    pf.needsUpdate = pb.needsUpdate = true;
    this.front.geometry.computeVertexNormals();
    this.back.geometry.computeVertexNormals();
  }
}
