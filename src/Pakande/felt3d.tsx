import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

/* ------------------------------------------------------------------ randomness */

/** Small seeded generator, so every frame (and every render tab) builds the same scene. */
export const rng = (seed: number) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

/** Deterministic hash noise in [-1, 1]. */
export const hash = (n: number) => {
  const r = Math.sin(n * 12.9898) * 43758.5453;
  return (r - Math.floor(r)) * 2 - 1;
};

/** Smooth 1D value noise in [-1, 1]. */
export const noise1 = (seed: number, t: number) => {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return hash(seed * 97.13 + i) * (1 - u) + hash(seed * 97.13 + i + 1) * u;
};

/* ------------------------------------------------------------------ felt textures */

const SIZE = 512;
let fibreCanvas: HTMLCanvasElement | null = null;

/**
 * A tileable grey "wool" image: cloudy density, thousands of short curly fibres and
 * specks. It tints every felt material (map) and roughens its surface (bumpMap).
 */
const getFibreCanvas = () => {
  if (fibreCanvas) return fibreCanvas;
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  g.fillStyle = "rgb(230,230,230)";
  g.fillRect(0, 0, SIZE, SIZE);
  const r = rng(7);
  const offsets = [-SIZE, 0, SIZE];
  const wrapped = (x: number, y: number, pad: number, draw: (ox: number, oy: number) => void) => {
    for (const ox of offsets) {
      for (const oy of offsets) {
        if (x + ox < -pad || x + ox > SIZE + pad || y + oy < -pad || y + oy > SIZE + pad) continue;
        draw(ox, oy);
      }
    }
  };
  // Cloudy density: felt is thicker in some places than in others.
  for (let i = 0; i < 260; i++) {
    const x = r() * SIZE;
    const y = r() * SIZE;
    const rad = 12 + r() * 46;
    const v = Math.floor(190 + r() * 65);
    wrapped(x, y, rad, (ox, oy) => {
      const grd = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      grd.addColorStop(0, `rgba(${v},${v},${v},0.4)`);
      grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grd;
      g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    });
  }
  // Fibres.
  for (let i = 0; i < 16000; i++) {
    const x = r() * SIZE;
    const y = r() * SIZE;
    const len = 3 + r() * 13;
    const a = r() * Math.PI * 2;
    const bend = (r() - 0.5) * 1.4;
    const v = Math.floor(150 + r() * 105);
    g.strokeStyle = `rgba(${v},${v},${v},${0.22 + r() * 0.4})`;
    g.lineWidth = 0.5 + r() * 1.1;
    const mx = Math.cos(a + bend) * len * 0.5;
    const my = Math.sin(a + bend) * len * 0.5;
    const ex = Math.cos(a) * len;
    const ey = Math.sin(a) * len;
    wrapped(x, y, len, (ox, oy) => {
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + mx, y + oy + my, x + ox + ex, y + oy + ey);
      g.stroke();
    });
  }
  // Specks.
  for (let i = 0; i < 2500; i++) {
    const v = r() < 0.5 ? 170 : 255;
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.fillRect(r() * SIZE, r() * SIZE, 1 + r(), 1 + r());
  }
  fibreCanvas = c;
  return c;
};

const textures = new Map<string, THREE.Texture>();
const fibreTexture = (rx: number, ry: number, kind: "map" | "bump") => {
  const key = `${kind}:${rx}:${ry}`;
  const cached = textures.get(key);
  if (cached) return cached;
  const tex = new THREE.CanvasTexture(getFibreCanvas());
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  tex.colorSpace = kind === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  textures.set(key, tex);
  return tex;
};

/** Soft round blob for glows, halos and mist puffs. */
let glowTex: THREE.Texture | null = null;
export const glowTexture = () => {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.35, "rgba(255,255,255,0.45)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
};

/** Night sky backdrop: dark at the top, lighter at the horizon, with felt fibres. */
let skyTex: THREE.Texture | null = null;
export const skyTexture = () => {
  if (skyTex) return skyTex;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, "#070c24");
  grd.addColorStop(0.55, "#16234f");
  grd.addColorStop(0.85, "#2c3f78");
  grd.addColorStop(1, "#3a4c86");
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 512);
  g.globalCompositeOperation = "multiply";
  const f = getFibreCanvas();
  for (let x = 0; x < 1024; x += 256) {
    for (let y = 0; y < 512; y += 256) g.drawImage(f, x, y, 256, 256);
  }
  skyTex = new THREE.CanvasTexture(c);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  return skyTex;
};

/* ------------------------------------------------------------------ felt materials */

export type FeltOpts = {
  /** Texture repeats across the UV range (spheres: about 2 x 1 per 0.3 radius). */
  readonly repeat?: number | readonly [number, number];
  readonly emissive?: string;
  readonly emissiveIntensity?: number;
  readonly side?: THREE.Side;
  readonly fog?: boolean;
  /** velvety highlight at grazing angles; keep low on big flat surfaces */
  readonly sheen?: number;
};

const materials = new Map<string, THREE.MeshPhysicalMaterial>();

/** Make a new felt material: tinted wool fibres, soft bump and a velvety sheen. */
export const makeFelt = (color: string, opts: FeltOpts = {}) => {
  const rep = opts.repeat ?? 1;
  const [rx, ry] = typeof rep === "number" ? [rep, rep] : rep;
  const sheen = new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.3);
  return new THREE.MeshPhysicalMaterial({
    color,
    map: fibreTexture(rx, ry, "map"),
    bumpMap: fibreTexture(rx, ry, "bump"),
    bumpScale: 3,
    roughness: 0.95,
    metalness: 0,
    sheen: opts.sheen ?? 0.8,
    sheenRoughness: 0.75,
    sheenColor: sheen,
    emissive: opts.emissive ?? "#000000",
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    fog: opts.fog ?? true,
  });
};

/** Shared felt material (do not mutate: use makeFelt for animated ones). */
export const felt = (color: string, opts: FeltOpts = {}) => {
  const key = `${color}|${JSON.stringify(opts)}`;
  let m = materials.get(key);
  if (!m) {
    m = makeFelt(color, opts);
    materials.set(key, m);
  }
  return m;
};

/** Shiny black "button" eyes. */
export const buttonMat = new THREE.MeshStandardMaterial({ color: "#0d0d10", roughness: 0.25, metalness: 0.1 });

/* ------------------------------------------------------------------ stitches */

const STITCH_GEO = new THREE.CapsuleGeometry(0.5, 1, 2, 6);
const threadMats = new Map<string, THREE.MeshStandardMaterial>();
const threadMat = (color: string) => {
  let m = threadMats.get(color);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    threadMats.set(color, m);
  }
  return m;
};

/** Matrices for a running stitch along a 3D polyline. */
export const stitchMatrices = (
  pts: readonly THREE.Vector3[],
  closed: boolean,
  spacing: number,
  dash: number,
  radius: number,
) => {
  const path = closed ? [...pts, pts[0]] : [...pts];
  const segLen: number[] = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const l = path[i].distanceTo(path[i + 1]);
    segLen.push(l);
    total += l;
  }
  const at = (s: number) => {
    let acc = 0;
    for (let i = 0; i < segLen.length; i++) {
      if (acc + segLen[i] >= s || i === segLen.length - 1) {
        const t = segLen[i] === 0 ? 0 : (s - acc) / segLen[i];
        return {
          p: path[i].clone().lerp(path[i + 1], Math.min(1, Math.max(0, t))),
          d: path[i + 1].clone().sub(path[i]).normalize(),
        };
      }
      acc += segLen[i];
    }
    return { p: path[0].clone(), d: new THREE.Vector3(1, 0, 0) };
  };
  const out: THREE.Matrix4[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const count = Math.max(1, Math.floor(total / spacing));
  const step = total / count;
  for (let i = 0; i < (closed ? count : count + 0); i++) {
    const s = i * step + step * 0.5;
    const { p, d } = at(s);
    const q = new THREE.Quaternion().setFromUnitVectors(up, d);
    out.push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(radius * 2, dash / 2, radius * 2)));
  }
  return out;
};

/** A running stitch of thread along a polyline (instanced: one draw call). */
export const Stitches: React.FC<{
  readonly points: readonly THREE.Vector3[];
  readonly closed?: boolean;
  readonly spacing?: number;
  readonly dash?: number;
  readonly radius?: number;
  readonly color?: string;
}> = ({ points, closed = true, spacing = 0.09, dash = 0.055, radius = 0.009, color = "#f4ead2" }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mats = useMemo(
    () => stitchMatrices(points, closed, spacing, dash, radius),
    [points, closed, spacing, dash, radius],
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    mats.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [mats]);
  return <instancedMesh ref={ref} args={[STITCH_GEO, threadMat(color), mats.length]} />;
};

/** Points on a horizontal circle (for seams around round parts). */
export const ring = (r: number, y = 0, n = 48, scaleZ = 1) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r * scaleZ);
  });

/** Point on a sphere: lat 0 = top, lon 0 = front (+z). */
export const spherePoint = (r: number, lat: number, lon: number) =>
  new THREE.Vector3(Math.sin(lat) * Math.sin(lon) * r, Math.cos(lat) * r, Math.sin(lat) * Math.cos(lon) * r);

/* ------------------------------------------------------------------ 2D shapes */

const signedArea = (pts: readonly THREE.Vector2[]) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p.x * q.y - q.x * p.y;
  }
  return a / 2;
};

/** Move a closed outline inwards by d (for stitch lines inside a cut-out). */
export const insetOutline = (pts: readonly THREE.Vector2[], d: number) => {
  const ccw = signedArea(pts) > 0;
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const next = pts[(i + 1) % pts.length];
    const e1 = p.clone().sub(prev).normalize();
    const e2 = next.clone().sub(p).normalize();
    const n1 = ccw ? new THREE.Vector2(-e1.y, e1.x) : new THREE.Vector2(e1.y, -e1.x);
    const n2 = ccw ? new THREE.Vector2(-e2.y, e2.x) : new THREE.Vector2(e2.y, -e2.x);
    const n = n1.add(n2).normalize();
    return p.clone().addScaledVector(n, d);
  });
};

export const shapeFrom = (pts: readonly THREE.Vector2[]) => {
  const s = new THREE.Shape();
  pts.forEach((p, i) => (i === 0 ? s.moveTo(p.x, p.y) : s.lineTo(p.x, p.y)));
  s.closePath();
  return s;
};

/** Irregular ellipse, like a hand-cut piece of felt. */
export const blob = (rx: number, ry: number, seed: number, wobble = 0.08, n = 40) => {
  const r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wobble * (Math.sin(a * 3 + ph[0]) * 0.5 + Math.sin(a * 5 + ph[1]) * 0.3 + Math.sin(a * 2 + ph[2]) * 0.4);
    return new THREE.Vector2(Math.cos(a) * rx * k, Math.sin(a) * ry * k);
  });
};

export const starOutline = (r: number, inner = 0.45) =>
  Array.from({ length: 10 }, (_, i) => {
    const rad = i % 2 === 0 ? r : r * inner;
    const a = (Math.PI / 5) * i + Math.PI / 2;
    return new THREE.Vector2(Math.cos(a) * rad, Math.sin(a) * rad);
  });

/** Union of circles' outline, sampled: a puffy cloud. */
export const cloudOutline = (circles: readonly [number, number, number][], n = 120) => {
  const out: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const dir = new THREE.Vector2(Math.cos(a), Math.sin(a));
    let best = 0;
    for (const [cx, cy, cr] of circles) {
      // furthest hit of the ray from the origin with this circle
      const b = dir.x * cx + dir.y * cy;
      const c = cx * cx + cy * cy - cr * cr;
      const disc = b * b - c;
      if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc));
    }
    out.push(dir.multiplyScalar(best));
  }
  return out;
};

/* ------------------------------------------------------------------ cut-out */

type MeshTransform = {
  readonly position?: [number, number, number];
  readonly rotation?: [number, number, number];
  readonly scale?: number | [number, number, number];
};

/**
 * A puffy felt cut-out: an outline extruded with a soft bevel, with a running stitch
 * just inside its edge on the front face.
 */
export const Cutout: React.FC<
  MeshTransform & {
    readonly outline: readonly THREE.Vector2[];
    readonly color: string;
    readonly depth?: number;
    readonly bevel?: number;
    readonly stitch?: string | false;
    readonly inset?: number;
    readonly stitchSpacing?: number;
    readonly material?: THREE.Material;
    readonly opts?: FeltOpts;
    readonly castShadow?: boolean;
    readonly receiveShadow?: boolean;
    readonly children?: React.ReactNode;
  }
> = ({
  outline,
  color,
  depth = 0.06,
  bevel = 0.04,
  stitch = "#f4ead2",
  inset = 0.08,
  stitchSpacing = 0.1,
  material,
  opts,
  castShadow = true,
  receiveShadow = true,
  children,
  ...t
}) => {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shapeFrom(outline), {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.9,
      bevelSegments: 3,
      curveSegments: 8,
    });
    g.computeVertexNormals();
    return g;
  }, [outline, depth, bevel]);
  const seam = useMemo(
    () =>
      stitch
        ? insetOutline(outline, inset).map((p) => new THREE.Vector3(p.x, p.y, depth + bevel + 0.004))
        : null,
    [outline, inset, depth, bevel, stitch],
  );
  return (
    <group {...t}>
      <mesh
        geometry={geo}
        material={material ?? felt(color, opts)}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      />
      {seam && stitch ? (
        <Stitches points={seam} spacing={stitchSpacing} dash={stitchSpacing * 0.6} radius={stitchSpacing * 0.1} color={stitch} />
      ) : null}
      {children}
    </group>
  );
};
