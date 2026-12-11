import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  Cutout,
  Stitches,
  blob,
  buttonMat,
  cloudOutline,
  felt,
  glowTexture,
  makeFelt,
  noise1,
  ring,
  rng,
  skyTexture,
  starOutline,
} from "./felt3d";

/* ------------------------------------------------------------------ layout */

export const HOUSE_POS = new THREE.Vector3(-4.3, 0, -2.7);
export const HOUSE_ROT = 0.5;
export const TREE_POS = new THREE.Vector3(4.0, 0, -3.4);
export const TORCH_POS = new THREE.Vector3(0.3, 0, -0.5);
export const JAR_POS = new THREE.Vector3(-1.65, 0, 0.7);
export const MOON_POS = new THREE.Vector3(10, 13.5, -34);

/** House-local point to world. */
export const housePoint = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), HOUSE_ROT).add(HOUSE_POS);

const FLOOR_Y = 1.5;
const WALL_H = 1.6;
const WALL_W = 3.4;
const WALL_D = 2.6;
const FRONT = WALL_D / 2;
export const DOOR_X = 0.85;
export const LADDER_TOP = new THREE.Vector3(DOOR_X, FLOOR_Y + 0.07, FRONT + 0.12);
export const LADDER_BOTTOM = new THREE.Vector3(DOOR_X, 0, FRONT + 1.05);

export type EnvState = {
  readonly frame: number;
  /** 0..1 clouds over the moon */
  readonly cover: number;
  /** 0..1 torch flame strength */
  readonly torch: number;
  /** 0..1 wind */
  readonly wind: number;
  /** 0..1 lamp light in the house */
  readonly lamp: number;
  /** 0..1 window shutters closed */
  readonly shutter: number;
  /** 0..1 door open */
  readonly door: number;
  /** 0..1 mother leaning into the window */
  readonly mother: number;
  readonly motherMouth: number;
  /** 0..1 fireflies about */
  readonly fireflies: number;
  /** 0..1 ground mist */
  readonly mist: number;
};

/* ------------------------------------------------------------------ helpers */

const Instanced: React.FC<{
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material;
  readonly matrices: readonly THREE.Matrix4[];
  readonly castShadow?: boolean;
}> = ({ geometry, material, matrices, castShadow = true }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    matrices.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [matrices]);
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} castShadow={castShadow} receiveShadow />;
};

const mtx = (p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
    typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
  );

const line = (a: [number, number, number], b: [number, number, number], n = 2) =>
  Array.from({ length: n }, (_, i) => new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), i / (n - 1)));

/* ------------------------------------------------------------------ sky */

const STARS = (() => {
  const r = rng(5);
  return Array.from({ length: 46 }, () => {
    const az = -Math.PI * 0.95 + r() * Math.PI * 0.9; // behind the village
    const el = 0.28 + r() * 0.75;
    const rad = 41;
    return {
      p: new THREE.Vector3(Math.cos(az) * Math.cos(el) * rad, 4 + Math.sin(el) * rad * 0.8, Math.sin(az) * Math.cos(el) * rad),
      s: 0.25 + r() * 0.35,
      seed: r() * 50,
    };
  });
})();
const STAR_GEO = new THREE.ExtrudeGeometry(
  (() => {
    const s = new THREE.Shape();
    starOutline(1).forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y)));
    return s;
  })(),
  { depth: 0.15, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 2 },
);

const CLOUDS: { outline: THREE.Vector2[]; y: number; z: number; from: number; to: number; away: number; s: number }[] = [
  { outline: cloudOutline([[0, 0, 1.6], [1.7, -0.3, 1.2], [-1.6, -0.4, 1.1], [0.8, 0.9, 1.1], [-0.6, 0.7, 1.0]]), y: 14.2, z: -31, from: -6, to: 9.6, away: 24, s: 1.5 },
  { outline: cloudOutline([[0, 0, 1.2], [1.3, -0.2, 0.9], [-1.2, -0.3, 0.9], [0.4, 0.7, 0.8]]), y: 12.4, z: -30.5, from: 22, to: 11.5, away: -4, s: 1.4 },
  { outline: cloudOutline([[0, 0, 1.0], [1.1, -0.2, 0.8], [-1.0, -0.2, 0.7]]), y: 17.5, z: -32, from: 1, to: 6, away: 0, s: 1.6 },
];

const Sky: React.FC<{ readonly env: EnvState }> = ({ env }) => {
  const { frame, cover } = env;
  const skyMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false }),
    [],
  );
  const starMat = useMemo(() => {
    const m = makeFelt("#fff0a8", { emissive: "#ffe27a", fog: false });
    m.emissiveIntensity = 0.9;
    return m;
  }, []);
  const moonMat = useMemo(() => makeFelt("#f8ecc0", { emissive: "#f3dc98", emissiveIntensity: 0.95, fog: false }), []);
  const craterMat = useMemo(() => makeFelt("#dccb92", { emissive: "#cdb978", emissiveIntensity: 0.8, fog: false }), []);
  const cloudMat = useMemo(() => makeFelt("#4a5583", { emissive: "#1c2342", emissiveIntensity: 1, fog: false }), []);
  const halo = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#b9c9ff",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [],
  );
  starMat.emissiveIntensity = 0.5 + 0.5 * (1 - cover * 0.6);
  halo.opacity = 0.55 * (1 - cover * 0.85);
  const moonOutline = useMemo(() => blob(2.4, 2.4, 3, 0.015, 64), []);
  const craters = useMemo(() => [blob(0.5, 0.42, 8, 0.1), blob(0.35, 0.3, 9, 0.12), blob(0.6, 0.5, 10, 0.08)], []);
  const yaw = Math.atan2(-MOON_POS.x, -MOON_POS.z);

  return (
    <group>
      <mesh position={[0, 18, 0]} material={skyMat}>
        <cylinderGeometry args={[46, 46, 64, 48, 1, true]} />
      </mesh>
      {STARS.map((s, i) => {
        const tw = 1 + 0.25 * noise1(s.seed, onTwosT(frame) * 0.08);
        return (
          <mesh
            key={i}
            geometry={STAR_GEO}
            material={starMat}
            position={s.p}
            rotation={[0, Math.atan2(-s.p.x, -s.p.z), s.seed]}
            scale={s.s * tw}
          />
        );
      })}
      <group position={MOON_POS} rotation={[0.25, yaw, 0]}>
        <sprite scale={[16, 16, 1]} material={halo} position={[0, 0, -0.5]} />
        <Cutout outline={moonOutline} color="#f8ecc0" material={moonMat} depth={0.3} bevel={0.25} inset={0.25} stitchSpacing={0.3} stitch="#c9b27a" castShadow={false} receiveShadow={false}>
          {craters.map((c, i) => (
            <Cutout
              key={i}
              outline={c}
              color="#dccb92"
              material={craterMat}
              depth={0.05}
              bevel={0.06}
              inset={0.1}
              stitchSpacing={0.14}
              stitch="#b39d66"
              position={[[-0.8, 0.7, 0.45][i], [0.6, -0.9, -0.2][i], 0.5]}
              castShadow={false}
              receiveShadow={false}
            />
          ))}
        </Cutout>
      </group>
      {CLOUDS.map((c, i) => {
        const away = Math.max(0, cover - 1); // cover > 1 means "clearing"
        const x = c.from + (c.to - c.from) * Math.min(1, cover) + (c.away - c.to) * away + Math.sin(frame * 0.004 + i) * 0.3;
        return (
          <Cutout
            key={i}
            outline={c.outline}
            color="#4a5583"
            material={cloudMat}
            depth={0.3}
            bevel={0.25}
            inset={0.28}
            stitchSpacing={0.3}
            stitch="#8f98c4"
            position={[x, c.y, c.z]}
            rotation={[0, Math.atan2(-x, -c.z), 0]}
            scale={c.s}
            castShadow={false}
            receiveShadow={false}
          />
        );
      })}
    </group>
  );
};

const onTwosT = (f: number) => Math.floor(f / 2) * 2;

/* ------------------------------------------------------------------ hills, palms, fence */

const hillOutline = (width: number, base: number, amp: number, seed: number) => {
  const r = rng(seed);
  const ph = [r() * 6, r() * 6, r() * 6];
  const pts: THREE.Vector2[] = [];
  const n = 90;
  for (let i = 0; i <= n; i++) {
    const x = -width / 2 + (i / n) * width;
    const y = base + amp * (0.55 * Math.sin(x * 0.09 + ph[0]) + 0.3 * Math.sin(x * 0.23 + ph[1]) + 0.15 * Math.sin(x * 0.51 + ph[2]));
    pts.push(new THREE.Vector2(x, Math.max(0.4, y)));
  }
  pts.push(new THREE.Vector2(width / 2, -1), new THREE.Vector2(-width / 2, -1));
  return pts;
};

const HILLS = [
  { o: hillOutline(110, 4.2, 2.6, 1), z: -27, c: "#1c2b55", st: "#3d4f86" },
  { o: hillOutline(100, 2.6, 2.0, 2), z: -20, c: "#1a3448", st: "#3f6077" },
  { o: hillOutline(90, 1.2, 1.1, 3), z: -14, c: "#1f3d33", st: "#3f6a58" },
];

const leafOutline = (() => {
  const pts: THREE.Vector2[] = [];
  const L = 1.9;
  const n = 14;
  // right edge up with a fringe, then left edge down
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.26 + 0.02;
    pts.push(new THREE.Vector2(w * (i % 2 ? 0.75 : 1), t * L));
  }
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    const w = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.26 + 0.02;
    pts.push(new THREE.Vector2(-w * (i % 2 ? 0.75 : 1), t * L));
  }
  return pts;
})();
const LEAF_MIDRIB = line([0, 0.1, 0.05], [0, 1.7, 0.05], 2);

const PALMS: { p: [number, number, number]; h: number; lean: number; dir: number; s: number }[] = [
  { p: [-8.2, 0, -5.5], h: 5.6, lean: 0.8, dir: 0.6, s: 1 },
  { p: [-6.4, 0, -8.6], h: 6.4, lean: 0.5, dir: -0.4, s: 1.05 },
  { p: [7.8, 0, -6.6], h: 5.8, lean: 0.9, dir: 2.6, s: 1 },
  { p: [10.5, 0, -9.5], h: 6.6, lean: 0.4, dir: 2.0, s: 1.1 },
  { p: [-1.6, 0, -9.8], h: 6.2, lean: 0.5, dir: 1.2, s: 1 },
  { p: [2.6, 0, -11.5], h: 7.0, lean: 0.7, dir: 2.2, s: 1.1 },
  { p: [-12, 0, -2], h: 6.0, lean: 0.9, dir: 0.2, s: 1 },
  { p: [13, 0, -3], h: 6.2, lean: 0.8, dir: 3.0, s: 1 },
];

const Palm: React.FC<{ readonly palm: (typeof PALMS)[number]; readonly wind: number; readonly frame: number; readonly seed: number }> = ({
  palm,
  wind,
  frame,
  seed,
}) => {
  const { top, geo, rings } = useMemo(() => {
    const d = new THREE.Vector3(Math.cos(palm.dir), 0, Math.sin(palm.dir));
    const pts = [0, 0.33, 0.66, 1].map((t) =>
      new THREE.Vector3(0, t * palm.h, 0).addScaledVector(d, palm.lean * t * t),
    );
    const c = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(c, 24, 0.14, 8, false);
    const rs = Array.from({ length: 9 }, (_, i) => {
      const t = 0.08 + i * 0.1;
      const p = c.getPointAt(t);
      const tan = c.getTangentAt(t);
      return { p, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan) };
    });
    return { top: c.getPointAt(1), geo: g, rings: rs };
  }, [palm]);
  const sway = wind * Math.sin(frame * 0.09 + seed) * 0.12 + Math.sin(frame * 0.02 + seed) * 0.03;
  return (
    <group position={palm.p} scale={palm.s}>
      <mesh geometry={geo} material={felt("#6e5236", { repeat: [1, 6] })} castShadow />
      {rings.map((r, i) => (
        <mesh key={i} position={r.p} quaternion={r.q} material={felt("#4e3a26")}>
          <torusGeometry args={[0.15, 0.025, 6, 16]} />
        </mesh>
      ))}
      <group position={top} rotation={[sway * 0.5, 0, sway]}>
        {Array.from({ length: 8 }).map((_, i) => (
          <group key={i} rotation={[0, (i / 8) * Math.PI * 2 + seed, 0]}>
            <Cutout
              outline={leafOutline}
              color={i % 2 ? "#2c5c33" : "#33693a"}
              depth={0.02}
              bevel={0.02}
              stitch={false}
              rotation={[-(Math.PI / 2 + 0.35 + (i % 3) * 0.18 + sway * (i % 2 ? 1 : -1)), 0, 0]}
            >
              <Stitches points={LEAF_MIDRIB} closed={false} spacing={0.1} dash={0.06} radius={0.01} color="#9ac48e" />
            </Cutout>
          </group>
        ))}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 0.18, -0.15, Math.sin(i * 2.1) * 0.18]} material={felt("#5c4126")} castShadow>
            <sphereGeometry args={[0.14, 12, 10]} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const FENCE_POST = new THREE.CylinderGeometry(0.05, 0.055, 1.1, 8);
const FENCE = (() => {
  const r = rng(12);
  const out: THREE.Matrix4[] = [];
  for (let x = -13; x <= 13; x += 0.42) {
    if (x > -2.2 && x < -1.2) continue; // the gate
    const h = 0.9 + r() * 0.25;
    out.push(mtx([x, h * 0.5, -6.6 + r() * 0.06], [r() * 0.06 - 0.03, 0, r() * 0.08 - 0.04], [1, h / 1.1, 1]));
  }
  return out;
})();

const TUFT = new THREE.ConeGeometry(0.05, 0.24, 6);
const TUFTS = (() => {
  const r = rng(21);
  const out: THREE.Matrix4[] = [];
  for (let i = 0; i < 170; i++) {
    const a = r() * Math.PI * 2;
    const d = 4.2 + r() * 11;
    const x = Math.cos(a) * d * 1.2;
    const z = -1 + Math.sin(a) * d * 0.8;
    if (z > 8) continue;
    for (let k = 0; k < 3; k++) {
      out.push(mtx([x + (k - 1) * 0.05, 0.1, z + (r() - 0.5) * 0.06], [(r() - 0.5) * 0.5, 0, (k - 1) * 0.35], 0.8 + r() * 0.6));
    }
  }
  return out;
})();

const BUSHES: [number, number, number, number][] = [
  [-9, 0, -5.8, 1.1],
  [-3.4, 0, -6.0, 0.9],
  [1.2, 0, -6.1, 1.0],
  [6.5, 0, -5.9, 1.2],
  [9.5, 0, -5.2, 1.0],
  [-7.4, 0, 0.8, 0.8],
  [7.2, 0, -1.2, 0.9],
  [5.6, 0, 1.6, 0.7],
];

/* ------------------------------------------------------------------ house */

const House: React.FC<{ readonly env: EnvState }> = ({ env }) => {
  const lampMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffb04a" }), []);
  lampMat.color.set("#2a1608").lerp(new THREE.Color("#ffb04a"), env.lamp);
  const glow = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#ffa84a",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  glow.opacity = 0.55 * env.lamp;

  const stilts: [number, number][] = [];
  for (const x of [-1.6, -0.55, 0.55, 1.6]) for (const z of [-1.15, 0, 1.15]) stilts.push([x, z]);
  const planks = useMemo(
    () => [1.8, 2.1, 2.4, 2.7, 3.0].map((y) => line([-WALL_W / 2 + 0.1, y, FRONT + 0.006], [WALL_W / 2 - 0.1, y, FRONT + 0.006], 2)),
    [],
  );
  const roofAngle = 0.62;
  const slab = 2.35;
  const wallTop = FLOOR_Y + 0.07 + WALL_H;
  const ridgeY = wallTop + Math.sin(roofAngle) * slab * 0.92;
  const gable = useMemo(
    () => [new THREE.Vector2(-WALL_W / 2 - 0.05, 0), new THREE.Vector2(WALL_W / 2 + 0.05, 0), new THREE.Vector2(0, ridgeY - wallTop)],
    [ridgeY, wallTop],
  );
  const tiers = useMemo(
    () =>
      [0.3, 0.6, 0.9].map((y) => {
        const h = ridgeY - wallTop;
        const w = (WALL_W / 2) * (1 - y / h) - 0.15;
        return line([-w, y, 0.11], [w, y, 0.11], 2);
      }),
    [ridgeY, wallTop],
  );
  const winOutline = useMemo(
    () => [new THREE.Vector2(0.42, 0.36), new THREE.Vector2(-0.42, 0.36), new THREE.Vector2(-0.42, -0.36), new THREE.Vector2(0.42, -0.36)],
    [],
  );
  const shutterOutline = useMemo(
    () => [new THREE.Vector2(0, -0.38), new THREE.Vector2(0.44, -0.38), new THREE.Vector2(0.44, 0.38), new THREE.Vector2(0, 0.38)],
    [],
  );
  const doorOutline = useMemo(
    () => [new THREE.Vector2(0, 0), new THREE.Vector2(0.66, 0), new THREE.Vector2(0.66, 1.15), new THREE.Vector2(0, 1.15)],
    [],
  );
  const ladderLen = LADDER_TOP.distanceTo(LADDER_BOTTOM);
  const ladderAng = -Math.atan2(LADDER_BOTTOM.z - LADDER_TOP.z, LADDER_TOP.y - LADDER_BOTTOM.y);
  const winX = -0.75;
  const winY = FLOOR_Y + 0.07 + 0.85;
  const doorY = FLOOR_Y + 0.07;

  return (
    <group position={HOUSE_POS} rotation={[0, HOUSE_ROT, 0]}>
      {stilts.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, FLOOR_Y / 2, z]} material={felt("#5a3a24", { repeat: [1, 2] })} castShadow receiveShadow>
          <cylinderGeometry args={[0.08, 0.09, FLOOR_Y, 10]} />
        </mesh>
      ))}
      {/* stones under the stilts */}
      {stilts.map(([x, z]) => (
        <mesh key={`s${x}${z}`} position={[x, 0.04, z]} scale={[1, 0.45, 1]} material={felt("#7d7a72")} receiveShadow>
          <sphereGeometry args={[0.16, 12, 8]} />
        </mesh>
      ))}
      <mesh position={[0, FLOOR_Y, 0]} material={felt("#6b4a2e", { repeat: 2 })} castShadow receiveShadow>
        <boxGeometry args={[WALL_W + 0.4, 0.14, WALL_D + 0.35]} />
      </mesh>
      <mesh position={[0, FLOOR_Y + 0.07 + WALL_H / 2, 0]} material={felt("#c79b5f", { repeat: 2 })} castShadow receiveShadow>
        <boxGeometry args={[WALL_W, WALL_H, WALL_D]} />
      </mesh>
      {planks.map((p, i) => (
        <Stitches key={i} points={p} closed={false} spacing={0.12} dash={0.075} radius={0.011} color="#7a5530" />
      ))}

      {/* front gable with the stacked tiers of a Bugis house */}
      <Cutout outline={gable} color="#a8743d" position={[0, wallTop, FRONT - 0.1]} depth={0.08} bevel={0.03} stitch="#f0d9a8" inset={0.12}>
        {tiers.map((t, i) => (
          <Stitches key={i} points={t} closed={false} spacing={0.1} dash={0.065} radius={0.012} color="#5a3a1c" />
        ))}
      </Cutout>
      {/* roof */}
      {[1, -1].map((s) => (
        <group key={s} position={[0, ridgeY, 0]} rotation={[0, 0, s * -roofAngle]}>
          <mesh position={[s * slab / 2, 0, 0]} material={felt("#4a3424", { repeat: [3, 3] })} castShadow receiveShadow>
            <boxGeometry args={[slab, 0.16, WALL_D + 0.9]} />
          </mesh>
          <Stitches points={line([s * 0.15, 0.085, (WALL_D + 0.9) / 2 - 0.08], [s * (slab - 0.1), 0.085, (WALL_D + 0.9) / 2 - 0.08], 2)} closed={false} spacing={0.12} dash={0.07} radius={0.012} color="#c9a46a" />
        </group>
      ))}
      {/* crossed horns at the ridge ends */}
      {[1, -1].map((end) => (
        <group key={end} position={[0, ridgeY + 0.05, end * ((WALL_D + 0.9) / 2 - 0.05)]}>
          {[1, -1].map((s) => (
            <mesh key={s} position={[s * -0.18, 0.22, 0]} rotation={[0, 0, s * 0.62]} material={felt("#3b2616")} castShadow>
              <boxGeometry args={[0.07, 0.75, 0.07]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* window: warm lamp light, mother, shutters */}
      <group position={[winX, winY, FRONT]}>
        <sprite position={[0, 0, 0.35]} scale={[2.2, 2.0, 1]} material={glow} />
        <Cutout outline={winOutline} color="#5a3a24" depth={0.02} bevel={0.03} stitch="#e8cf9a" inset={0.05} stitchSpacing={0.07} castShadow={false}>
          <mesh position={[0, 0, 0.056]} material={lampMat}>
            <planeGeometry args={[0.72, 0.6]} />
          </mesh>
        </Cutout>
        <group position={[0, 0, 0.08]}>
          <Mother amount={env.mother} mouth={env.motherMouth} frame={env.frame} clipY={winY - 0.3} />
        </group>
        {[1, -1].map((s) => (
          <group key={s} position={[s * 0.44, 0, 0.07]} rotation={[0, s * (1 - env.shutter) * 1.75, 0]} scale={[-s, 1, 1]}>
            <Cutout outline={shutterOutline} color="#7a4a28" depth={0.03} bevel={0.02} stitch="#e8cf9a" inset={0.05} stitchSpacing={0.07} />
          </group>
        ))}
      </group>

      {/* door */}
      <group position={[DOOR_X, doorY, FRONT]}>
        <mesh position={[0, 0.575, 0.012]} material={lampMat}>
          <planeGeometry args={[0.62, 1.1]} />
        </mesh>
        <group position={[-0.33, 0, 0.03]} rotation={[0, -env.door * 1.9, 0]}>
          <Cutout outline={doorOutline} color="#6a3f22" depth={0.03} bevel={0.02} stitch="#e8cf9a" inset={0.06} stitchSpacing={0.08} />
        </group>
      </group>

      {/* bamboo ladder */}
      <group position={LADDER_BOTTOM} rotation={[ladderAng, 0, 0]}>
        {[1, -1].map((s) => (
          <mesh key={s} position={[s * 0.27, ladderLen / 2, 0]} material={felt("#c8a96a", { repeat: [1, 3] })} castShadow>
            <cylinderGeometry args={[0.04, 0.04, ladderLen + 0.15, 8]} />
          </mesh>
        ))}
        {[0.2, 0.48, 0.76, 1.04, 1.32, 1.6].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} material={felt("#b8955a")} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.6, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** Mother in the window: a felt bust in a pink baju bodo, hair in a bun. */
const Mother: React.FC<{ readonly amount: number; readonly mouth: number; readonly frame: number; readonly clipY: number }> = ({
  amount,
  mouth,
  frame,
  clipY,
}) => {
  // Her own materials, clipped at the window sill so she seems to stand inside.
  const m = useMemo(() => {
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -clipY);
    const mk = (c: string, repeat: number | [number, number] = 1) => {
      const mat = makeFelt(c, { repeat });
      mat.clippingPlanes = [plane];
      return mat;
    };
    const eye = buttonMat.clone();
    eye.clippingPlanes = [plane];
    return { baju: mk("#d85a83", [2, 1]), skin: mk("#b37a52", [2, 1]), hair: mk("#1a1412", [2, 1]), lip: mk("#5a1a1f"), eye };
  }, [clipY]);
  if (amount <= 0.01) return null;
  const bob = Math.sin(frame * 0.15) * 0.01;
  return (
    <group position={[0, -0.55 + amount * 0.33 + bob, -0.02]} scale={0.95}>
      <mesh position={[0, 0.05, 0]} scale={[1.25, 0.7, 0.5]} material={m.baju}>
        <sphereGeometry args={[0.22, 16, 12]} />
      </mesh>
      <group position={[0, 0.36, 0.02]} rotation={[0, Math.sin(frame * 0.08) * 0.15, 0]}>
        <mesh material={m.skin}>
          <sphereGeometry args={[0.17, 20, 14]} />
        </mesh>
        <mesh rotation={[-0.5, 0, 0]} material={m.hair}>
          <sphereGeometry args={[0.18, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        </mesh>
        <mesh position={[0, 0.07, -0.17]} material={m.hair}>
          <sphereGeometry args={[0.08, 12, 10]} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} position={[s * 0.055, 0.01, 0.155]} material={m.eye}>
            <sphereGeometry args={[0.022, 10, 8]} />
          </mesh>
        ))}
        <mesh position={[0, -0.07, 0.15]} scale={[1, 0.3 + mouth * 0.9, 0.4]} material={m.lip}>
          <sphereGeometry args={[0.035, 10, 8]} />
        </mesh>
      </group>
      <group position={[0.2, 0.1, 0.05]} rotation={[0, 0, -0.9 - Math.sin(frame * 0.3) * 0.3 * mouth]}>
        <mesh position={[0, 0.12, 0]} material={m.baju}>
          <capsuleGeometry args={[0.045, 0.16, 4, 8]} />
        </mesh>
        <mesh position={[0, 0.25, 0]} material={m.skin}>
          <sphereGeometry args={[0.045, 10, 8]} />
        </mesh>
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ banyan tree */

const CANOPY: [number, number, number, number, string][] = [
  [0, 4.6, 0, 1.6, "#2d6b3d"],
  [-1.5, 4.1, 0.3, 1.2, "#367a45"],
  [1.6, 4.2, -0.2, 1.3, "#2a6338"],
  [-0.6, 5.4, -0.4, 1.2, "#3d854b"],
  [0.9, 5.3, 0.5, 1.1, "#367a45"],
  [-2.4, 3.6, -0.6, 0.9, "#2d6b3d"],
  [2.5, 3.7, 0.3, 0.95, "#3d854b"],
  [0.2, 3.8, 1.1, 1.05, "#3d854b"],
  [-0.4, 4.0, -1.3, 1.2, "#2a6338"],
];
const CANOPY_SEAMS = CANOPY.map(([, , , r]) => ring(r * 1.004, -r * 0.1, 64).map((p) => p.applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.35)));
const AERIAL = (() => {
  const r = rng(44);
  return Array.from({ length: 14 }, () => ({
    x: (r() - 0.5) * 4.6,
    z: (r() - 0.5) * 2.2 + 0.2,
    top: 3.4 + r() * 0.4,
    len: 1.2 + r() * 1.6,
    seed: r() * 10,
  })).filter((a) => Math.abs(a.x) > 0.75 || a.z > 0.9);
})();
const BARK = [0.4, 1.3, 2.2, 3.3, 4.4, 5.4].map((a) =>
  Array.from({ length: 2 }, (_, i) => {
    const y = 0.35 + i * 2.6;
    const rad = 0.6 - (y / 3.4) * 0.2 + 0.012;
    return new THREE.Vector3(Math.sin(a) * rad, y, Math.cos(a) * rad);
  }),
);

const Banyan: React.FC<{ readonly env: EnvState }> = ({ env }) => (
  <group position={TREE_POS}>
    <mesh position={[0, 1.7, 0]} material={felt("#4a3324", { repeat: [3, 2] })} castShadow receiveShadow>
      <cylinderGeometry args={[0.4, 0.62, 3.4, 24, 4]} />
    </mesh>
    {BARK.map((b, i) => (
      <Stitches key={i} points={b} closed={false} spacing={0.14} dash={0.08} radius={0.013} color="#2a1c12" />
    ))}
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      return (
        <mesh key={i} position={[Math.sin(a) * 0.62, 0.12, Math.cos(a) * 0.62]} rotation={[Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2]} material={felt("#47301f")} castShadow>
          <capsuleGeometry args={[0.13, 0.5, 4, 8]} />
        </mesh>
      );
    })}
    {[[-1, 0.4], [1, 0.6], [0.2, -1]].map(([dx, dz], i) => (
      <mesh key={i} position={[dx * 0.6, 3.3, dz * 0.4]} rotation={[dz * 0.7, 0, -dx * 0.7]} material={felt("#4a3324")} castShadow>
        <capsuleGeometry args={[0.16, 1.1, 4, 8]} />
      </mesh>
    ))}
    {CANOPY.map(([x, y, z, r, c], i) => (
      <group key={i} position={[x, y, z]} scale={[1, 0.78, 1]}>
        <mesh material={felt(c, { repeat: [4, 2] })} castShadow receiveShadow>
          <sphereGeometry args={[r, 24, 16]} />
        </mesh>
        <Stitches points={CANOPY_SEAMS[i]} spacing={0.16} dash={0.1} radius={0.014} color="#9fcf8f" />
      </group>
    ))}
    {AERIAL.map((a, i) => (
      <group key={i} position={[a.x, a.top, a.z]} rotation={[Math.sin(env.frame * 0.06 + a.seed) * 0.05 * env.wind, 0, Math.sin(env.frame * 0.05 + a.seed) * 0.06 * (0.3 + env.wind)]}>
        <mesh position={[0, -a.len / 2, 0]} material={felt("#5b4231")}>
          <cylinderGeometry args={[0.018, 0.025, a.len, 6]} />
        </mesh>
      </group>
    ))}
  </group>
);

/* ------------------------------------------------------------------ props */

const JAR_GEO = new THREE.LatheGeometry(
  [
    [0.001, 0],
    [0.22, 0.0],
    [0.33, 0.15],
    [0.38, 0.36],
    [0.33, 0.58],
    [0.22, 0.72],
    [0.25, 0.78],
    [0.001, 0.79],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  32,
);
const JAR_RINGS = [ring(0.385, 0.34, 48), ring(0.345, 0.55, 44)];

const Jar: React.FC = () => (
  <group position={JAR_POS}>
    <mesh geometry={JAR_GEO} material={felt("#9b4f2c", { repeat: [3, 1] })} castShadow receiveShadow />
    {JAR_RINGS.map((r, i) => (
      <Stitches key={i} points={r} spacing={0.07} dash={0.045} radius={0.009} color="#f0c49a" />
    ))}
    <mesh position={[0, 0.81, 0]} material={felt("#6e4a2c")} castShadow>
      <cylinderGeometry args={[0.27, 0.27, 0.05, 24]} />
    </mesh>
    <mesh position={[0.08, 0.86, 0.02]} rotation={[Math.PI, 0, 0]} material={felt("#5c3d22")} castShadow>
      <sphereGeometry args={[0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
    </mesh>
  </group>
);

const FLAME_GEO = new THREE.LatheGeometry(
  Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    return new THREE.Vector2(Math.sin(Math.PI * t) * (1 - t) ** 0.6 * 0.12 + 0.001, t * 0.36);
  }),
  16,
);

const Torch: React.FC<{ readonly env: EnvState }> = ({ env }) => {
  const mats = useMemo(
    () =>
      ["#ff5a14", "#ffa02a", "#fff0a0"].map((c) => {
        const m = makeFelt(c, { emissive: c });
        m.emissiveIntensity = 1.6;
        return m;
      }),
    [],
  );
  const glow = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#ff9a40",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const f = onTwosT(env.frame);
  const flick = 1 + 0.12 * noise1(3, f * 0.35) + 0.06 * noise1(9, f * 0.9);
  const s = Math.max(0.05, env.torch) * flick;
  const bend = env.wind * (0.5 + 0.3 * noise1(5, f * 0.2));
  glow.opacity = 0.7 * env.torch;
  return (
    <group position={TORCH_POS}>
      <mesh position={[0, 0.68, 0]} material={felt("#c8a86a", { repeat: [1, 3] })} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.36, 8]} />
      </mesh>
      {[0.3, 0.7, 1.1].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={felt("#8a6a3a")}>
          <torusGeometry args={[0.048, 0.014, 6, 12]} />
        </mesh>
      ))}
      <mesh position={[0, 1.38, 0]} material={felt("#5a3a20")} castShadow>
        <cylinderGeometry args={[0.08, 0.06, 0.1, 12]} />
      </mesh>
      <group position={[0, 1.42, 0]} rotation={[bend * 0.4, 0, -bend]}>
        {mats.map((m, i) => (
          <mesh
            key={i}
            geometry={FLAME_GEO}
            material={m}
            position={[0, i * 0.02, i * 0.012]}
            scale={[(1 - i * 0.28) * s * (1 + 0.08 * noise1(i + 20, f * 0.6)), (1 - i * 0.22) * s * (1 + 0.15 * noise1(i + 30, f * 0.5)), (1 - i * 0.28) * s]}
          />
        ))}
        <sprite position={[0, 0.15, 0]} scale={[1.6 * s, 1.8 * s, 1]} material={glow} />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ fireflies and mist */

const FLIES = (() => {
  const r = rng(77);
  return Array.from({ length: 22 }, () => ({
    base: new THREE.Vector3((r() - 0.5) * 16, 0.4 + r() * 2.2, -6 + r() * 7),
    seed: r() * 100,
  }));
})();

const Fireflies: React.FC<{ readonly env: EnvState }> = ({ env }) => {
  const mat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#d8ff70",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  mat.opacity = env.fireflies;
  if (env.fireflies <= 0.01) return null;
  const f = onTwosT(env.frame);
  return (
    <group>
      {FLIES.map((fl, i) => {
        const blink = Math.max(0, noise1(fl.seed, f * 0.05));
        return (
          <sprite
            key={i}
            material={mat}
            position={[fl.base.x + noise1(fl.seed + 1, f * 0.01) * 1.2, fl.base.y + noise1(fl.seed + 2, f * 0.012) * 0.5, fl.base.z + noise1(fl.seed + 3, f * 0.01) * 1.2]}
            scale={0.05 + blink * 0.22}
          />
        );
      })}
    </group>
  );
};

const PUFFS = (() => {
  const r = rng(91);
  return Array.from({ length: 16 }, () => ({
    x: (r() - 0.5) * 18,
    z: -5 + r() * 9,
    s: 3 + r() * 3,
    seed: r() * 10,
  }));
})();

const Mist: React.FC<{ readonly env: EnvState }> = ({ env }) => {
  const mat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#a9c8c0",
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  mat.opacity = 0.22 * env.mist;
  if (env.mist <= 0.01) return null;
  return (
    <group>
      {PUFFS.map((p, i) => (
        <sprite
          key={i}
          material={mat}
          position={[p.x + Math.sin(env.frame * 0.008 + p.seed) * 1.5, 0.35, p.z]}
          scale={[p.s, p.s * 0.35, 1]}
        />
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ the whole village */

export const World: React.FC<{ readonly env: EnvState }> = ({ env }) => {
  const yard = useMemo(() => blob(5.2, 3.6, 17, 0.07, 64), []);
  const stones = useMemo(
    () => [0.2, 0.45, 0.7].map((t) => TORCH_POS.clone().lerp(housePoint(DOOR_X, 0, FRONT + 1.4), t)),
    [],
  );
  const bushMats = useMemo(() => ["#22482a", "#2b5733", "#1f4026"], []);
  return (
    <group>
      <Sky env={env} />
      {HILLS.map((h, i) => (
        <Cutout key={i} outline={h.o} color={h.c} position={[0, 0, h.z]} depth={0.4} bevel={0.2} inset={0.35} stitchSpacing={0.4} stitch={h.st} castShadow={false} />
      ))}
      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={felt("#2c4d2f", { repeat: 40, sheen: 0.12 })}>
        <planeGeometry args={[88, 88]} />
      </mesh>
      <Cutout outline={yard} color="#7a5b40" opts={{ sheen: 0.15 }} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, -1]} depth={0.01} bevel={0.02} inset={0.2} stitchSpacing={0.18} stitch="#d8bf94" castShadow={false} />
      {stones.map((p, i) => (
        <mesh key={i} position={[p.x, 0.04, p.z]} scale={[1.3, 0.35, 1]} material={felt("#8c877d")} receiveShadow castShadow>
          <sphereGeometry args={[0.2, 14, 8]} />
        </mesh>
      ))}
      <Instanced geometry={TUFT} material={felt("#3d6b3a")} matrices={TUFTS} castShadow={false} />
      <Instanced geometry={FENCE_POST} material={felt("#b39256", { repeat: [1, 2] })} matrices={FENCE} />
      {[0.35, 0.8].map((y) => (
        <mesh key={y} position={[0, y, -6.52]} rotation={[0, 0, Math.PI / 2]} material={felt("#9d7d45", { repeat: [1, 20] })} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 26, 8]} />
        </mesh>
      ))}
      {BUSHES.map(([x, y, z, s], i) => (
        <group key={i} position={[x, y, z]} scale={s}>
          {[[-0.4, 0.35, 0, 0.5], [0.35, 0.4, 0.1, 0.55], [0, 0.6, -0.1, 0.6]].map(([bx, by, bz, br], k) => (
            <mesh key={k} position={[bx, by, bz]} material={felt(bushMats[(i + k) % 3], { repeat: [2, 1] })} castShadow receiveShadow>
              <sphereGeometry args={[br, 16, 12]} />
            </mesh>
          ))}
        </group>
      ))}
      {PALMS.map((p, i) => (
        <Palm key={i} palm={p} wind={env.wind} frame={env.frame} seed={i * 1.7} />
      ))}
      <House env={env} />
      <Banyan env={env} />
      <Jar />
      <Torch env={env} />
      <Fireflies env={env} />
      <Mist env={env} />
    </group>
  );
};
