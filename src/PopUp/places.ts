import * as THREE from "three";
import { addGrain, canvas, CREAM, cut, G, halo, layer, line, oval, rnd, texture, vgrad } from "./paper";

const mixHex = (a: string, b: string, k: number) =>
  "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

// ---------------------------------------------------------------- houses
const wall = (w: number, h: number, seed: number, door: boolean, base: string, lit: boolean) => {
  const S = 90;
  const r = rnd(seed);
  const { c, g } = canvas(w * S, h * S);
  const { c: ec, g: eg } = canvas(w * S, h * S);
  eg.fillStyle = "#000";
  eg.fillRect(0, 0, w * S, h * S);
  g.setTransform(S, 0, 0, S, 0, 0);
  eg.setTransform(S, 0, 0, S, 0, 0);
  g.fillStyle = vgrad(g, 0, h, mixHex(base, "#ffffff", 0.12), mixHex(base, "#5a3218", 0.25));
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h * 9; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(90,50,20,.10)" : "rgba(255,240,210,.12)";
    g.fillRect(r() * w, r() * h, 0.12 + r() * 0.3, 0.05 + r() * 0.06);
  }
  // Roof beams.
  g.fillStyle = "#5d3a20";
  for (let x = 0.2; x < w - 0.1; x += 0.36) g.fillRect(x, 0.26, 0.1, 0.1);
  const win = (x: number, y: number, on: boolean) => {
    const p = new Path2D(`M${x} ${y + 0.42} V${y + 0.12} Q${x + 0.15} ${y - 0.08} ${x + 0.3} ${y + 0.12} V${y + 0.42}Z`);
    g.fillStyle = on ? "#ffc765" : "#2a1a1c";
    g.fill(p);
    if (on) {
      eg.fillStyle = "#ffab45";
      eg.fill(p);
    }
    g.strokeStyle = "#5d3a20";
    g.lineWidth = 0.035;
    g.stroke(p);
    g.lineWidth = 0.02;
    g.stroke(new Path2D(`M${x + 0.15} ${y} V${y + 0.42} M${x} ${y + 0.25} H${x + 0.3}`));
  };
  const n = Math.max(1, Math.floor(w / 0.75));
  for (let i = 0; i < n; i++) {
    if (h > 1.5) win(((i + 0.5) * w) / n - 0.15, 0.62, lit && r() < 0.55);
  }
  if (door) {
    const x = w / 2 - 0.26;
    const y = h - 0.92;
    g.fillStyle = "#4e2d18";
    g.fill(new Path2D(`M${x} ${h} V${y + 0.2} Q${x + 0.26} ${y - 0.12} ${x + 0.52} ${y + 0.2} V${h}Z`));
    g.strokeStyle = "#d9a95e";
    g.lineWidth = 0.05;
    g.stroke(new Path2D(`M${x - 0.03} ${h} V${y + 0.2} Q${x + 0.26} ${y - 0.16} ${x + 0.55} ${y + 0.2} V${h}`));
    g.strokeStyle = "rgba(255,220,160,.35)";
    g.lineWidth = 0.02;
    g.stroke(new Path2D(`M${x + 0.26} ${y + 0.08} V${h} M${x} ${y + 0.5} H${x + 0.52}`));
  }
  // Uncoloured folds of the paper box.
  g.strokeStyle = CREAM;
  g.lineWidth = 0.05;
  g.strokeRect(0, 0, w, h);
  addGrain(g, w * S, h * S, 0.8);
  return new THREE.MeshLambertMaterial({
    map: texture(c),
    emissive: "#ffffff",
    emissiveMap: texture(ec),
    emissiveIntensity: 1.1,
  });
};

export const house = (w: number, h: number, d: number, seed: number, base = "#d9a86c", lit = true) => {
  const g = new THREE.Group();
  const roof = (() => {
    const S = 60;
    const { c, g: q } = canvas(w * S, d * S);
    q.fillStyle = mixHex(base, "#fff3d8", 0.3);
    q.fillRect(0, 0, w * S, d * S);
    q.strokeStyle = CREAM;
    q.lineWidth = 4;
    q.strokeRect(0, 0, w * S, d * S);
    addGrain(q, w * S, d * S, 0.8);
    return new THREE.MeshLambertMaterial({ map: texture(c) });
  })();
  const front = wall(w, h, seed, true, base, lit);
  const side = wall(d, h, seed + 1, false, base, lit);
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roof, roof, front, front]);
  box.position.y = h / 2;
  g.add(box);
  // Parapet.
  const pm = new THREE.MeshLambertMaterial({ color: mixHex(base, "#fff3d8", 0.18) });
  const bar = (bw: number, bd: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.2, bd), pm);
    m.position.set(x, h + 0.1, z);
    g.add(m);
  };
  bar(w, 0.09, 0, d / 2 - 0.045);
  bar(w, 0.09, 0, -d / 2 + 0.045);
  bar(0.09, d, w / 2 - 0.045, 0);
  bar(0.09, d, -w / 2 + 0.045, 0);
  g.traverse((o) => {
    o.castShadow = o.receiveShadow = true;
  });
  return g;
};

export const kaaba = () => {
  const S = 80;
  const W = 2.3;
  const H = 2.6;
  const face = (door: boolean) => {
    const { c, g } = canvas(W * S, H * S);
    g.setTransform(S, 0, 0, S, 0, 0);
    g.fillStyle = vgrad(g, 0, H, "#3a2a24", "#1d1414");
    g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 0.23) {
      g.fillStyle = "rgba(255,230,190,.05)";
      g.fillRect(x, 0, 0.1, H);
    }
    g.fillStyle = "#9a7440";
    g.fillRect(0, 0.62, W, 0.09);
    g.fillRect(0, 0.80, W, 0.03);
    // Bare stone courses at the foot.
    g.fillStyle = "#8d8074";
    g.fillRect(0, H - 0.5, W, 0.5);
    g.strokeStyle = "rgba(40,28,20,.5)";
    g.lineWidth = 0.02;
    for (let j = 0; j < 3; j++) {
      g.beginPath();
      g.moveTo(0, H - 0.5 + j * 0.17);
      g.lineTo(W, H - 0.5 + j * 0.17);
      for (let i = 0; i < 6; i++) {
        const x = i * 0.42 + (j % 2) * 0.2;
        g.moveTo(x, H - 0.5 + j * 0.17);
        g.lineTo(x, H - 0.5 + (j + 1) * 0.17);
      }
      g.stroke();
    }
    if (door) {
      g.fillStyle = "#7c5226";
      g.fillRect(W * 0.6, H - 1.55, 0.5, 0.95);
      g.strokeStyle = "#c08d44";
      g.lineWidth = 0.05;
      g.strokeRect(W * 0.6, H - 1.55, 0.5, 0.95);
    }
    g.strokeStyle = CREAM;
    g.lineWidth = 0.045;
    g.strokeRect(0, 0, W, H);
    addGrain(g, W * S, H * S, 0.7);
    return new THREE.MeshLambertMaterial({ map: texture(c) });
  };
  const a = face(false);
  const top = new THREE.MeshLambertMaterial({ color: "#4a3a32" });
  const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), [a, a, top, top, face(true), a]);
  m.position.y = H / 2;
  m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
};

// ---------------------------------------------------------------- trees, rocks, folded mountains
export const palm = (seed: number, s = 1) => {
  const r = rnd(seed);
  const paint = (g: G) => {
    layer(g, "M94 246 C98 190 88 140 98 84 L108 84 C104 140 112 190 112 246Z", vgrad(g, 80, 246, "#8a6238", "#5a3a1e"), 0);
    for (let y = 96; y < 240; y += 12) line(g, `M95 ${y} Q102 ${y + 6} 109 ${y}`, "#3b2410", 2, 0.5);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.02 + (i / 8) * 0.96);
      const L = 74 + r() * 14;
      const dx = Math.cos(a) * L;
      const dy = Math.sin(a) * L * 0.62;
      const x = 102 + dx;
      const y = 82 + dy + 34 * Math.abs(Math.cos(a)) ** 1.5;
      const mx = 102 + dx * 0.5;
      const my = 82 + dy * 1.15 - 12;
      const nx = -Math.sin(a) * 11;
      const ny = Math.cos(a) * 11;
      layer(g, `M102 84 Q${mx + nx} ${my + ny - 8} ${x} ${y} Q${mx - nx} ${my - ny + 10} 102 84Z`, vgrad(g, 20, 130, "#6f9a4c", "#3c6236"), 4);
      line(g, `M102 84 Q${mx} ${my} ${x} ${y}`, "#d6e0a0", 1.4, 0.6);
    }
    for (const [x, y] of [[94, 94], [104, 98], [111, 93]]) layer(g, oval(x, y, 5, 6), "#b3582a", 2);
  };
  const g = new THREE.Group();
  const o = { box: [6, 4, 192, 246] as [number, number, number, number], pivot: [102, 246] as [number, number], unit: 0.0135 * s, px: 1.6, rim: 2.4 };
  const a = cut(o, paint);
  const b = cut({ ...o, box: [6, 4, 192, 90] }, paint);
  b.rotation.y = Math.PI / 2;
  g.add(a, b);
  return g;
};

const facet = (geo: THREE.BufferGeometry, colors: string[], seed: number, grade?: (y: number) => number) => {
  const r = rnd(seed);
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const cs = colors.map((c) => new THREE.Color(c));
  g.computeBoundingBox();
  const { min, max } = g.boundingBox as THREE.Box3;
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    let k = (y - min.y) / (max.y - min.y);
    if (grade) k = grade(k);
    k = Math.min(0.999, Math.max(0, k + (r() - 0.5) * 0.22)) * (cs.length - 1);
    const c = cs[Math.floor(k)].clone().lerp(cs[Math.floor(k) + 1] ?? cs[Math.floor(k)], k % 1);
    c.multiplyScalar(0.93 + r() * 0.14);
    for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.deleteAttribute("uv");
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  m.castShadow = m.receiveShadow = true;
  // Pale creases where the sheet is folded.
  const e = new THREE.LineSegments(
    new THREE.EdgesGeometry(g, 12),
    new THREE.LineBasicMaterial({ color: "#ffeccb", transparent: true, opacity: 0.32 }),
  );
  const grp = new THREE.Group();
  grp.add(m, e);
  return grp;
};

/** A mountain folded from one sheet: rings of facets around a peak. */
export const mountain = (w: number, h: number, d: number, seed: number, colors: string[], o: { peak?: [number, number]; rough?: number } = {}) => {
  const r = rnd(seed);
  const R = 6;
  const S = 15;
  const [px, pz] = o.peak ?? [0, 0];
  const ringPts: THREE.Vector3[][] = [];
  for (let i = 0; i <= R; i++) {
    const k = i / R;
    const row: THREE.Vector3[] = [];
    for (let j = 0; j < S; j++) {
      const a = ((j + (i % 2) * 0.5) / S) * Math.PI * 2;
      const ridge = 1 + 0.2 * Math.sin(a * 3 + seed) + 0.12 * Math.sin(a * 5 + seed * 2);
      const q = k * (i === R ? 1 : ridge * (0.86 + r() * 0.3));
      const y = i === R ? 0 : i === 0 ? h : h * (1 - k) ** 1.12 * (0.82 + r() * (o.rough ?? 0.42));
      row.push(new THREE.Vector3(Math.cos(a) * q * (w / 2) + px * (1 - k), y, Math.sin(a) * q * (d / 2) + pz * (1 - k)));
    }
    ringPts.push(row);
  }
  const v: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => v.push(...a.toArray(), ...b.toArray(), ...c.toArray());
  const top = new THREE.Vector3(px, h, pz);
  for (let j = 0; j < S; j++) tri(top, ringPts[1][(j + 1) % S], ringPts[1][j]);
  for (let i = 1; i < R; i++)
    for (let j = 0; j < S; j++) {
      const n = (j + 1) % S;
      const [A, B] = [ringPts[i], ringPts[i + 1]];
      if (i % 2) {
        tri(A[j], A[n], B[j]);
        tri(A[n], B[n], B[j]);
      } else {
        tri(A[j], A[n], B[n]);
        tri(A[j], B[n], B[j]);
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  return facet(geo, colors, seed);
};

export const rock = (s: number, seed: number, colors = ["#5c3c2c", "#a87650", "#d6a878"], sq = 0.75) => {
  const r = rnd(seed);
  const geo = new THREE.IcosahedronGeometry(s, 1);
  const p = geo.attributes.position;
  const seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => x.toFixed(3)).join();
    if (!seen.has(key)) seen.set(key, 0.72 + r() * 0.5);
    const k = seen.get(key) as number;
    p.setXYZ(i, p.getX(i) * k, Math.max(-s * 0.35, p.getY(i) * k * sq), p.getZ(i) * k);
  }
  return facet(geo, colors, seed);
};

// ---------------------------------------------------------------- sky
export const starPath = (x: number, y: number, r: number, n = 5, inner = 0.45) => {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r * inner : r;
    d += `${i ? "L" : "M"}${x + Math.cos(a) * q} ${y + Math.sin(a) * q}`;
  }
  return d + "Z";
};

/** Backdrop in two leaves, creased in the middle like a real pop-up. */
export const skyPanel = (w: number, h: number, colors: string[], seed: number, extra?: (g: G) => void, stars = 150, crease = 0.2) => {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const paint = (q: G) => {
      const d = "M-100 100 L-100 34 C-98 14 -84 12 -76 13 C-70 2 -54 2 -47 9 C-38 -2 -18 -3 0 3 C18 -3 38 -2 47 9 C54 2 70 2 76 13 C84 12 98 14 100 34 L100 100Z";
      q.save();
      const clip = new Path2D();
      clip.rect(s < 0 ? -110 : 0, -10, 110, 120);
      q.clip(clip);
      const p = new Path2D(d);
      q.fillStyle = vgrad(q, 0, 100, ...colors);
      q.fill(p);
      q.clip(p);
      const r = rnd(seed);
      if (stars) {
        for (let i = 0; i < 14; i++) {
          q.fillStyle = "rgba(190,205,255,.035)";
          q.fill(oval(-90 + i * 14, 62 - i * 3.6 + r() * 8, 22, 7, -0.25));
        }
        for (let i = 0; i < stars; i++) {
          const x = (r() - 0.5) * 196;
          const y = 4 + r() * 80;
          const m = r();
          q.globalAlpha = 0.35 + r() * 0.65;
          q.fillStyle = r() < 0.8 ? "#fff3c9" : "#cfe0ff";
          if (m < 0.10) q.fill(new Path2D(starPath(x, y, 1.5 + r() * 0.9, 4, 0.3)));
          else q.fill(oval(x, y, 0.22 + m * 0.35, 0.22 + m * 0.35));
        }
        q.globalAlpha = 1;
      }
      extra?.(q);
      q.strokeStyle = "#e6bd66";
      q.lineWidth = 0.9;
      q.stroke(new Path2D(d.replace("M-100 100", "M-98 104").replace("L100 100Z", "L98 104")));
      q.restore();
    };
    const m = cut({
      box: s < 0 ? [-101, -4, 101, 104] : [0, -4, 101, 104], pivot: [0, 100], unit: w / 200, px: 7, rim: 0.7, depth: 0.07, detail: 260,
    }, paint);
    m.scale.y = h / (w / 2);
    m.rotation.y = -s * crease;
    g.add(m);
  }
  return g;
};

/** Something hung over the book by a thread. */
export const hanging = (what: THREE.Object3D, thread = 16) => {
  const g = new THREE.Group();
  const l = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, thread, 5),
    new THREE.MeshBasicMaterial({ color: "#d8c79c", transparent: true, opacity: 0.55 }),
  );
  l.position.y = thread / 2;
  // Their shadows on the sky would read as smudges.
  what.traverse((o) => (o.castShadow = false));
  g.add(l, what);
  return g;
};

export const star3d = (s: number) =>
  cut({ box: [0, 0, 60, 60], pivot: [30, 30], unit: s / 60, px: 1.6, rim: 1.5, rimColor: "#fff0c4", depth: 0.05, detail: 90 }, (g) => {
    layer(g, starPath(30, 31, 28), "#f6cf6a", 0);
    layer(g, starPath(30, 31, 15), "#ffe9a8", 2);
  });

export const moon = (s: number) => {
  const m = cut({ box: [0, 0, 100, 100], pivot: [50, 50], unit: s / 100, px: 3, rim: 2, rimColor: "#fffbe6", depth: 0.08, glow: true }, (g) => {
    layer(g, oval(50, 50, 47, 47), vgrad(g, 0, 100, "#fffdf0", "#ffe9b0"), 0);
    g.globalAlpha = 0.16;
    g.fillStyle = "#c99d4e";
    for (const [x, y, r] of [[34, 36, 10], [62, 28, 6], [66, 60, 12], [38, 70, 7], [22, 56, 4], [52, 48, 4]]) g.fill(oval(x, y, r, r * 0.9));
    g.globalAlpha = 1;
  });
  const g = new THREE.Group();
  const h = halo("#cfdcff", s * 3.4, 0.5);
  h.position.z = -0.1;
  g.add(m, h);
  return g;
};

export const cloud = (s: number, c0: string, c1: string) =>
  cut({ box: [0, 0, 200, 90], pivot: [100, 60], unit: s / 200, px: 2, rim: 2.4 }, (g) => {
    layer(g, "M22 74 C2 72 4 48 26 50 C28 28 58 24 68 40 C78 12 122 12 130 38 C148 26 172 36 170 54 C196 52 198 76 176 76Z", vgrad(g, 14, 80, c0, c1), 0);
    layer(g, "M52 76 C40 62 60 50 74 60 C84 42 116 46 120 62 C134 56 146 66 140 76Z", c0, 3);
  });

/** A dune or ridge spanning the spread: profile is a list of heights (0..1). */
export const ridge = (w: number, h: number, prof: number[], c: [string, string], seed: number, o: { stripes?: boolean; jag?: boolean } = {}) => {
  const n = prof.length - 1;
  const r = rnd(seed);
  const X = (i: number) => (i / n) * 200;
  const Y = (i: number) => 100 - prof[i] * 92;
  let d = `M0 104 L0 ${Y(0)}`;
  for (let i = 1; i <= n; i++) {
    if (o.jag) {
      const mx = (X(i - 1) + X(i)) / 2;
      d += ` L${mx} ${(Y(i - 1) + Y(i)) / 2 + (r() - 0.5) * 12} L${X(i)} ${Y(i)}`;
    } else {
      const mx = (X(i - 1) + X(i)) / 2;
      d += ` C${mx} ${Y(i - 1)} ${mx} ${Y(i)} ${X(i)} ${Y(i)}`;
    }
  }
  d += " L200 104Z";
  const m = cut({ box: [0, 0, 200, 100], pivot: [100, 98], unit: w / 200, px: 6, rim: 0.8, depth: 0.09, detail: 300 }, (g) => {
    g.save();
    g.scale(1, 1);
    layer(g, d, vgrad(g, 0, 100, ...c), 0);
    g.clip(new Path2D(d));
    if (o.stripes)
      for (let k = 1; k < 7; k++) {
        g.save();
        g.translate(0, k * 11);
        line(g, d, k % 2 ? "#fff0cc" : "#5a2e12", 0.8, 0.22);
        g.restore();
      }
    g.restore();
  });
  m.scale.y = h / (w / 2);
  return m;
};

/** The sun: a ring of paper rays, a disc and a glow. Turn `rays` to let it blaze. */
export const paperSun = (c: { rays?: string; disc?: [string, string]; core?: [string, string]; glow?: string } = {}) => {
  const rays = cut({ box: [-100, -100, 200, 200], pivot: [0, 0], unit: 0.034, px: 2.4, rim: 1, rimColor: "#fff3c4", depth: 0.05, detail: 300, shadow: false }, (g) => {
    let d = "";
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const q = i % 2 ? 62 : i % 4 ? 84 : 98;
      d += `${i ? "L" : "M"}${Math.cos(a) * q} ${Math.sin(a) * q}`;
    }
    layer(g, d + "Z", c.rays ?? "#ffcf6b", 0);
  });
  const disc = cut({ box: [-60, -60, 120, 120], pivot: [0, 0], unit: 0.034, px: 2.4, rim: 1.4, rimColor: "#fffbe0", depth: 0.06, glow: true }, (g) => {
    layer(g, oval(0, 0, 56, 56), vgrad(g, -56, 56, ...(c.disc ?? ["#fff6c9", "#ffc04d"])), 0);
    layer(g, oval(0, 0, 42, 42), vgrad(g, -42, 42, ...(c.core ?? ["#fffbe4", "#ffd873"])), 0);
  });
  disc.position.z = 0.1;
  disc.renderOrder = 4;
  (disc.material as THREE.Material[]).forEach((q) => (q.transparent = true));
  const glow = halo(c.glow ?? "#ffb45a", 11, 0.32, true);
  return { rays, disc, glow, parts: [rays, disc, glow] as THREE.Object3D[] };
};

/** Two folded wings; flap by turning children 0 and 1 about z. */
export const bird = (color: string, s = 1) => {
  const b = new THREE.Group();
  for (const side of [-1, 1]) {
    const w = cut({ box: [0, 0, 60, 26], pivot: [2, 20], unit: 0.0105 * s, px: 1.6, rim: 1.4, shadow: false, detail: 80 }, (g) =>
      layer(g, "M1 21 C14 2 36 0 58 10 C40 10 26 14 16 25Z", color, 0));
    w.scale.x = side;
    b.add(w);
  }
  return b;
};
