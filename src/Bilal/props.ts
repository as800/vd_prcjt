import * as THREE from "three";
import { addGrain, canvas, CREAM, cut, G, halo, layer, line, oval, rnd, texture, vgrad } from "../PopUp/paper";
import { bird, starPath } from "../PopUp/places";
import { clamp01, lerp, smooth } from "../PopUp/time";

const lambert = (color: string) => new THREE.MeshLambertMaterial({ color });

// ---------------------------------------------------------------- chains and gold
const LINK = new THREE.TorusGeometry(0.075, 0.024, 6, 14);
const IRON = lambert("#8b8f9c");

/** Loose links, laid along a curve with lay(). */
export const chain = (n: number) => {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(LINK, IRON);
    m.castShadow = true;
    m.scale.set(1.45, 1, 1);
    g.add(m);
  }
  const lay = (curve: THREE.Curve<THREE.Vector3>) => {
    const x = new THREE.Vector3(1, 0, 0);
    const roll = new THREE.Quaternion();
    g.children.forEach((m, i) => {
      const u = n > 1 ? i / (n - 1) : 0;
      m.position.copy(curve.getPoint(u));
      m.quaternion.setFromUnitVectors(x, curve.getTangent(u));
      m.quaternion.multiply(roll.setFromAxisAngle(x, i % 2 ? Math.PI / 2 : 0.25));
    });
  };
  return { g, lay };
};

export const cuff = () => {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.04, 8, 18), lambert("#6f7482"));
  m.castShadow = true;
  return m;
};

export const pouch = () => {
  const g = new THREE.Group();
  g.add(cut({ box: [0, 0, 80, 90], pivot: [40, 84], unit: 0.0088, px: 3, rim: 2.4 }, (q) => {
    layer(q, "M26 26 C6 40 2 62 10 78 Q40 92 70 78 C78 62 74 40 54 26Z", vgrad(q, 20, 90, "#b5733a", "#7a4420"), 0);
    layer(q, "M22 10 Q31 16 40 9 Q49 16 58 10 L54 27 L26 27Z", "#c98a4c", 2);
    line(q, "M24 27 Q40 33 56 27", "#f0cf86", 3.4);
    line(q, "M54 28 C62 34 60 42 66 46", "#f0cf86", 2.4);
    for (const [x, y] of [[28, 56], [46, 50], [38, 70]]) {
      layer(q, oval(x, y, 7.5, 7.5), "#ffd35c", 1.5);
      q.strokeStyle = "#b67c1c";
      q.lineWidth = 1.2;
      q.stroke(oval(x, y, 4.6, 4.6));
    }
  }));
  const h = halo("#ffd25c", 1.5, 0.35);
  h.position.set(0, 0.35, 0.1);
  g.add(h);
  return g;
};

// ---------------------------------------------------------------- the voice made visible
/** Rings of gold that spread from the caller over the roofs. */
export class Rings {
  group = new THREE.Group();
  private rings: THREE.Mesh[] = [];

  constructor(private n = 5, private reach = 9) {
    const S = 1024;
    const { c, g } = canvas(S, S);
    g.translate(S / 2, S / 2);
    g.strokeStyle = "#fff";
    const ring = (r: number, w: number, a: number) => {
      g.globalAlpha = a;
      g.lineWidth = w;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.stroke();
    };
    ring(478, 7, 1);
    ring(456, 3, 0.8);
    ring(410, 2, 0.4);
    ring(478, 34, 0.13);
    g.fillStyle = "#fff";
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      g.globalAlpha = 0.9;
      g.fill(new Path2D(starPath(Math.cos(a) * 433, Math.sin(a) * 433, i % 3 ? 5 : 12, i % 3 ? 5 : 8, 0.5)));
    }
    const map = texture(c, 4);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
        map, color: "#ffd873", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      }));
      m.rotation.x = -Math.PI / 2;
      this.rings.push(m);
      this.group.add(m);
    }
  }

  /** on: 0..1, how strongly he is calling. since: seconds from the first word. */
  move(since: number, on: number) {
    this.rings.forEach((m, i) => {
      const u = since * 0.26 - i / this.n;
      const k = ((u % 1) + 1) % 1;
      m.visible = on > 0.01 && u > 0;
      m.scale.setScalar(lerp(0.5, this.reach, k ** 0.85));
      m.position.y = -k * 0.35;
      m.rotation.z = i + since * 0.08;
      (m.material as THREE.MeshBasicMaterial).opacity = on * 0.85 * smooth(clamp01(k / 0.12)) * (1 - k) ** 1.1;
    });
  }
}

/** A word in gold paper letters. */
export const word = (text: string, size: number) => {
  const g = new THREE.Group();
  const m = cut({ box: [-70, -52, 140, 104], pivot: [0, 0], unit: size / 100, px: 4, rim: 2, rimColor: "#fff3c4", depth: 0.09, glow: true, detail: 300 }, (q) => {
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.direction = "rtl";
    q.font = "700 66px 'Aref Ruqaa', 'Amiri', serif";
    q.lineJoin = "round";
    q.strokeStyle = "#a8641a";
    q.lineWidth = 4;
    q.strokeText(text, 0, 0);
    q.strokeStyle = q.fillStyle = vgrad(q, -34, 40, "#ffe27a", "#f0a52a");
    q.lineWidth = 1.8;
    q.strokeText(text, 0, 0);
    q.fillText(text, 0, 0);
  });
  const own = (m.material as THREE.Material[]).map((x) => Object.assign(x, { transparent: true }));
  m.renderOrder = 7;
  const h = halo("#ffc85a", size * 2.7, 0.4, true);
  h.position.z = -0.2;
  g.add(h, m);
  const show = (k: number) => {
    g.visible = k > 0.01;
    own.forEach((x) => (x.opacity = clamp01(k * 1.4)));
    h.material.opacity = 0.42 * k;
  };
  return { g, show };
};

/** Air trembling over hot sand: wavy bands that slide past each other. */
export const shimmer = (w: number, n: number, color = "#fff3c8") => {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const m = cut({ box: [0, 0, 200, 8], pivot: [100, 4], unit: w / 200, px: 5, rim: 0, depth: 0.01, glow: true, detail: 400 }, (q) => {
      let d = "";
      for (let x = 0; x <= 200; x += 4) d += `${x ? "L" : "M"}${x} ${3.2 + Math.sin(x * 0.16 + i * 2.1) * 1.7}`;
      for (let x = 200; x >= 0; x -= 4) d += `L${x} ${4.6 + Math.sin(x * 0.16 + i * 2.1 + 0.5) * 1.7}`;
      q.fillStyle = color;
      q.fill(new Path2D(d + "Z"));
    });
    (m.material as THREE.Material[]).forEach((x) => Object.assign(x, { transparent: true, opacity: 0.4, depthWrite: false }));
    m.position.y = i * 0.34;
    g.add(m);
  }
  const move = (t: number) =>
    g.children.forEach((m, i) => {
      m.position.x = Math.sin(t * (0.8 + i * 0.13) + i * 2) * 0.35;
      m.scale.y = 1 + 0.55 * Math.sin(t * (2.1 + i * 0.3) + i);
      ((m as THREE.Mesh).material as THREE.Material[]).forEach((x) => (x.opacity = 0.20 + 0.12 * Math.sin(t * 1.7 + i * 1.9)));
    });
  return { g, move };
};

export const dove = (s = 1) => {
  const d = bird("#fffdf6", 1.35 * s);
  const body = cut({ box: [0, 0, 40, 74], pivot: [20, 34], unit: 0.0092 * s, px: 2, rim: 1.4, shadow: false, detail: 90 }, (g) => {
    layer(g, "M20 2 C28 6 30 20 28 34 C27 44 24 50 24 56 L32 72 L20 68 L8 72 L16 56 C16 50 13 44 12 34 C10 20 12 6 20 2Z", "#f7f1e2", 0);
    layer(g, "M17 5 L20 0 L23 5Z", "#e59a4a", 0);
  });
  body.rotation.x = -Math.PI / 2;
  body.position.y = -0.03;
  d.add(body);
  return d;
};

// ---------------------------------------------------------------- buildings
const brick = (w: number, h: number, seed: number, base: string) => {
  const S = 80;
  const r = rnd(seed);
  const { c, g } = canvas(w * S, h * S);
  g.setTransform(S, 0, 0, S, 0, 0);
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let y = 0, j = 0; y < h; y += 0.17, j++)
    for (let x = -(j % 2) * 0.2; x < w; x += 0.4) {
      g.fillStyle = r() < 0.5 ? "rgba(255,238,200,.16)" : "rgba(110,60,25,.13)";
      g.fillRect(x + 0.015, y + 0.015, 0.37, 0.14);
    }
  g.strokeStyle = CREAM;
  g.lineWidth = 0.05;
  g.strokeRect(0, 0, w, h);
  addGrain(g, w * S, h * S, 0.8);
  return new THREE.MeshLambertMaterial({ map: texture(c) });
};

const solid = (w: number, h: number, d: number, seed: number, base: string) => {
  const side = brick(d, h, seed + 1, base);
  const face = brick(w, h, seed, base);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, lambert("#f3dcae"), side, face, face]);
  m.castShadow = m.receiveShadow = true;
  return m;
};

/** The mosque of Madinah as it first was: mud brick, palm trunks for pillars, palm leaves for a roof. */
export const masjid = (W = 8, D = 3.8, H = 1.35) => {
  const g = new THREE.Group();
  const clay = "#dcae78";
  const wall = (w: number, d: number, x: number, z: number, s: number, h = H) => {
    const m = solid(w, h, d, s, clay);
    m.position.set(x, h / 2, z);
    g.add(m);
  };
  wall(W, 0.3, 0, -D / 2, 3, H * 1.25);
  wall(0.3, D, -W / 2, 0, 5);
  wall(0.3, D, W / 2, 0, 7);
  // Low front wall with a wide door.
  const door = 2.2;
  const L = (W - door) / 2;
  for (const s of [-1, 1]) wall(L, 0.3, s * (door / 2 + L / 2), D / 2, 9 + s, H * 0.62);
  for (const s of [-1, 1]) wall(0.42, 0.42, s * (door / 2 + 0.1), D / 2, 13 + s, H * 1.12);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(door + 0.9, 0.16, 0.3), lambert("#7a5130"));
  lintel.position.set(0, H * 1.12 + 0.08, D / 2);
  lintel.castShadow = true;
  g.add(lintel);
  const bark = lambert("#8a6238");
  for (let i = 0; i < 7; i++)
    for (const z of [-D * 0.02, -D * 0.27]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, H * 1.2, 9), bark);
      p.position.set(-W / 2 + (W * (i + 0.5)) / 7, H * 0.6, z);
      p.castShadow = true;
      g.add(p);
    }
  // The shaded part lies along the far wall.
  const roof = cut({ box: [0, 0, 200, 60], pivot: [100, 60], unit: W / 200, px: 5, rim: 0.9, depth: 0.10, detail: 420 }, (q) => {
    const r = rnd(8);
    layer(q, "M0 4 H200 V56 H0Z", vgrad(q, 0, 60, "#8f9a56", "#c2ac66"), 0);
    for (let i = 0; i < 46; i++) {
      const x = i * 4.5 - 3;
      layer(q, `M${x} 2 L${x + 5} 0 L${x + 6 + r() * 2} ${56 + r() * 4} L${x + 1} ${57 + r() * 3}Z`, ["#98a35c", "#bda763", "#7f8f4c", "#cbb673"][Math.floor(r() * 4)], 1);
      line(q, `M${x + 2.6} 2 L${x + 3.6} 56`, "#5e5a2c", 0.4, 0.6);
    }
  });
  roof.scale.y = (D * 0.56) / ((W / 200) * 60);
  roof.rotation.x = -Math.PI / 2 + 0.05;
  roof.position.set(0, H * 1.2, D * 0.06);
  g.add(roof);
  return g;
};

/** Steps that climb towards -x; the top of the last one is at height h. */
export const stairs = (n: number, w: number, h: number, d: number, seed: number) => {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const hh = (h * (n - i)) / n;
    const m = solid(w / n, hh, d, seed + i * 3, "#e0b684");
    m.position.set((w * (i + 0.5)) / n, hh / 2, 0);
    g.add(m);
  }
  return g;
};

/** Cloth stretched over a lane. */
export const awning = (w: number, d: number, a: string, b: string) => {
  const m = cut({ box: [0, 0, 100, 60], pivot: [50, 0], unit: w / 100, px: 4, rim: 1.6, depth: 0.03, detail: 220 }, (g) => {
    let s = "M0 0 H100 V52";
    for (let i = 10; i > 0; i--) s += ` Q${i * 10 - 5} ${i % 2 ? 64 : 60} ${(i - 1) * 10} 52`;
    layer(g, s + "Z", a, 0);
    for (let i = 0; i < 10; i += 2) {
      g.save();
      g.clip(new Path2D(s + "Z"));
      layer(g, `M${i * 10} 0 H${i * 10 + 10} V64 H${i * 10}Z`, b, 0);
      g.restore();
    }
  });
  m.scale.y = d / (w * 0.6);
  m.rotation.x = 0.42 - Math.PI / 2;
  m.rotation.order = "YXZ";
  const g = new THREE.Group();
  g.add(m);
  return g;
};

export const banner = (color: string, dark: string, h = 3) => {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, h, 8), lambert("#7a5130"));
  pole.position.y = h / 2;
  pole.castShadow = true;
  const flag = cut({ box: [0, 0, 120, 70], pivot: [0, 35], unit: 0.0115, px: 2, rim: 2.2, depth: 0.03 }, (q) => {
    layer(q, "M0 4 C30 -4 60 12 116 4 L102 35 L116 66 C60 74 30 58 0 66Z", vgrad(q, 0, 70, color, dark), 0);
    line(q, "M4 12 C32 4 60 19 104 12 M4 59 C32 51 60 66 104 59", "#fff4d0", 2.4, 0.85);
  });
  flag.position.set(0.03, h - 0.45, 0);
  g.add(pole, flag);
  g.userData.flag = flag;
  return g;
};

export const thorn = (s: number, seed: number) =>
  cut({ box: [0, 0, 120, 90], pivot: [60, 88], unit: 0.012 * s, px: 2, rim: 1.4, detail: 220 }, (g: G) => {
    const r = rnd(seed);
    const twig = (x: number, y: number, a: number, l: number, w: number) => {
      const x1 = x + Math.cos(a) * l;
      const y1 = y + Math.sin(a) * l;
      line(g, `M${x} ${y} Q${(x + x1) / 2 + (r() - 0.5) * 6} ${(y + y1) / 2} ${x1} ${y1}`, "#8a6238", w);
      if (w > 1.4) for (const k of [-0.5, 0.45]) twig(x1, y1, a + k * (0.7 + r() * 0.5), l * 0.72, w * 0.68);
    };
    for (let i = 0; i < 5; i++) twig(60, 88, -Math.PI / 2 + (i - 2) * 0.42, 24, 4);
  });
