import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Stitches, glowTexture, makeFelt, rng, ring, spherePoint } from "./felt3d";

export type NenekPose = {
  readonly pos: readonly [number, number, number];
  readonly rotY: number;
  /** extra forward hunch, radians */
  readonly lean: number;
  readonly headYaw: number;
  readonly headPitch: number;
  /** 0..1 right arm reaching out, claws spread */
  readonly reach: number;
  /** 0..1 both arms raised, looming */
  readonly loom: number;
  readonly mouth: number;
  /** 0..1 eye glow and green aura */
  readonly glow: number;
  /** 0..1, for the final vanishing */
  readonly opacity: number;
  /** hair sway amount */
  readonly wind: number;
  readonly frame: number;
};

const HEAD_R = 0.22;
const HAIR_SEGS = 4;
const SEG = 0.2;

type Strand = { root: THREE.Vector3; quat: THREE.Quaternion; color: number; seed: number; segs: number };

const strands: Strand[] = (() => {
  const r = rng(31);
  const out: Strand[] = [];
  const down = new THREE.Vector3(0, -1, 0);
  for (let i = 0; i < 34; i++) {
    // Back and sides of the head; four strands fall in front of the shoulders.
    const front = i < 4;
    const lon = front ? (i % 2 ? 1 : -1) * (0.85 + r() * 0.2) : 1.15 + ((i - 4) / 29) * (Math.PI * 2 - 2.3) + (r() - 0.5) * 0.1;
    const lat = front ? 0.45 + r() * 0.2 : 0.25 + r() * 0.95;
    const root = spherePoint(HEAD_R * 0.98, lat, lon).add(new THREE.Vector3(0, 0.02, -0.01));
    const n = root.clone().normalize();
    const dir = n.clone().multiplyScalar(0.18).add(down).normalize();
    // Flat felt strip: wide along the head's surface, thin along its normal.
    const y = dir.clone().negate();
    const z = n.clone().addScaledVector(y, -n.dot(y)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    out.push({
      root,
      quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)),
      color: Math.floor(r() * 3),
      seed: r() * 100,
      segs: front ? 3 : HAIR_SEGS - (r() < 0.3 ? 1 : 0),
    });
  }
  return out;
})();

const STRAND_GEO = new THREE.CapsuleGeometry(0.03, SEG, 3, 8).scale(1.7, 1, 0.45);
const SKIRT_GEO = new THREE.LatheGeometry(
  [
    [0.001, 0.98],
    [0.24, 0.97],
    [0.27, 0.8],
    [0.32, 0.45],
    [0.4, 0.12],
    [0.47, 0.0],
    [0.001, 0.0],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  36,
);
const BANDS = [0.16, 0.3].map((y) => ring(0.4 - (y - 0.12) * 0.25, y, 56));
const KEBAYA_HEM = ring(0.245, 0.12, 44, 0.8);
const BROWS = [0, 1, 2].map((k) =>
  Array.from({ length: 9 }, (_, i) => spherePoint(HEAD_R * 1.005, 0.62 + k * 0.1, -0.5 + (i / 8) * 1.0)),
);

/** The ghost grandmother: tall, hunched, long white hair, glowing eyes, long nails. Face is +z. */
export const Nenek: React.FC<{ readonly pose: NenekPose }> = ({ pose }) => {
  const { frame } = pose;
  // Her own materials, so she can fade away and her eyes can glow.
  const m = useMemo(() => {
    const mk = (c: string, repeat: number | [number, number] = 1) => {
      const mat = makeFelt(c, { repeat });
      mat.transparent = true;
      return mat;
    };
    return {
      skin: mk("#a3b096", [2, 1]),
      skinDark: mk("#6f7a64"),
      kebaya: mk("#4a3658", [2, 1]),
      sarong: mk("#3a2a22", [3, 1]),
      band: mk("#7a2c2c", [3, 1]),
      nail: mk("#d8c67a"),
      socket: mk("#120d0b"),
      mouth: mk("#240a0c"),
      tooth: mk("#e6dcb8"),
      hair: [mk("#e2ded3", [1, 2]), mk("#c9c5bb", [1, 2]), mk("#a8a49b", [1, 2])],
      eye: new THREE.MeshBasicMaterial({ color: "#e8ff6e", transparent: true }),
      halo: new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#b8ff5a",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      aura: new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#6dff8f",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    };
  }, []);

  useLayoutEffect(() => {
    const all = [m.skin, m.skinDark, m.kebaya, m.sarong, m.band, m.nail, m.socket, m.mouth, m.tooth, ...m.hair];
    for (const mat of all) {
      mat.opacity = pose.opacity;
      mat.emissive.set("#1d3a22");
      mat.emissiveIntensity = 0.6 * pose.glow;
      mat.depthWrite = pose.opacity > 0.95;
    }
    m.eye.opacity = pose.opacity;
    m.eye.color.set("#d9ff5c").multiplyScalar(0.7 + pose.glow * 0.45);
    m.halo.opacity = 0.8 * pose.glow * pose.opacity;
    m.aura.opacity = 0.12 * pose.glow * pose.opacity;
  }, [m, pose.opacity, pose.glow]);

  if (pose.opacity <= 0.01) return null;

  // Thread does not fade: hide the stitches once she turns see-through.
  const solid = pose.opacity > 0.6;
  const hover = 0.08 + Math.sin(frame * 0.07) * 0.04;
  const hunch = 0.45 + pose.lean;
  const breathe = Math.sin(frame * 0.09) * 0.02;

  const armRot = (side: 1 | -1): [number, number, number] => {
    const reach = side === -1 ? pose.reach : pose.reach * 0.25;
    const x = -hunch - 0.3 - reach * 1.1 - pose.loom * 1.9 + Math.sin(frame * 0.11 + side) * 0.05;
    return [x, 0, side * (0.2 + pose.loom * 0.55 - reach * 0.15)];
  };

  return (
    <group position={[pose.pos[0], pose.pos[1] + hover, pose.pos[2]]} rotation={[0, pose.rotY, 0]}>
      {/* aura */}
      <sprite position={[0, 1.2, -0.3]} scale={[2.6, 3.2, 1]} material={m.aura} />
      {/* long sarong, hem fading into mist */}
      <mesh geometry={SKIRT_GEO} material={m.sarong} castShadow />
      {solid
        ? BANDS.map((b, i) => <Stitches key={i} points={b} spacing={0.06} dash={0.035} radius={0.007} color="#d6a84a" />)
        : null}
      <mesh position={[0, 0.23, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.band}>
        <torusGeometry args={[0.36, 0.035, 8, 40]} />
      </mesh>

      {/* torso, hunched forward */}
      <group position={[0, 0.92, 0]} rotation={[hunch + breathe, 0, Math.sin(frame * 0.05) * 0.03]}>
        <mesh position={[0, 0.32, 0]} scale={[1, 1, 0.82]} material={m.kebaya} castShadow>
          <capsuleGeometry args={[0.24, 0.36, 6, 16]} />
        </mesh>
        <mesh position={[0, 0.5, -0.12]} material={m.kebaya} castShadow>
          <sphereGeometry args={[0.2, 16, 12]} />
        </mesh>
        {solid ? <Stitches points={KEBAYA_HEM} spacing={0.05} dash={0.03} radius={0.006} color="#c9a0d8" /> : null}
        {/* brooch buttons down the front */}
        {[0.2, 0.32, 0.44].map((y) => (
          <mesh key={y} position={[0, y, 0.2]} material={m.nail}>
            <sphereGeometry args={[0.018, 8, 6]} />
          </mesh>
        ))}

        {/* arms */}
        {([1, -1] as const).map((side) => {
          const reach = side === -1 ? pose.reach : 0;
          const curl = 0.6 - reach * 0.5 + Math.sin(frame * 0.2 + side) * 0.1;
          return (
            <group key={side} position={[side * 0.25, 0.55, 0.02]} rotation={armRot(side)}>
              <mesh position={[0, -0.21, 0]} material={m.kebaya} castShadow>
                <capsuleGeometry args={[0.06, 0.3, 4, 10]} />
              </mesh>
              <group position={[0, -0.42, 0]} rotation={[-0.35 - reach * -0.25, 0, 0]}>
                <mesh position={[0, -0.18, 0]} material={m.skin} castShadow>
                  <capsuleGeometry args={[0.042, 0.3, 4, 10]} />
                </mesh>
                {/* hand */}
                <group position={[0, -0.39, 0]}>
                  <mesh scale={[1, 1.1, 0.55]} material={m.skin}>
                    <sphereGeometry args={[0.065, 12, 10]} />
                  </mesh>
                  {[-1.5, -0.5, 0.5, 1.5].map((k) => (
                    <group key={k} position={[k * 0.027, -0.05, 0]} rotation={[curl, 0, k * 0.12]}>
                      <mesh position={[0, -0.08, 0]} material={m.skin}>
                        <capsuleGeometry args={[0.014, 0.12, 2, 6]} />
                      </mesh>
                      <mesh position={[0, -0.19, 0.008]} rotation={[Math.PI, 0, 0]} material={m.nail}>
                        <coneGeometry args={[0.014, 0.08, 6]} />
                      </mesh>
                    </group>
                  ))}
                </group>
              </group>
            </group>
          );
        })}

        {/* head: the neck turns back up so she stares ahead */}
        <group position={[0, 0.7, 0.1]} rotation={[-hunch + pose.headPitch, pose.headYaw, 0]}>
          <mesh position={[0, 0.05, 0]} material={m.skin}>
            <capsuleGeometry args={[0.07, 0.08, 4, 8]} />
          </mesh>
          <group position={[0, 0.24, 0.02]}>
            <mesh scale={[0.92, 1.06, 0.95]} material={m.skin} castShadow>
              <sphereGeometry args={[HEAD_R, 32, 24]} />
            </mesh>
            {/* sunken eye sockets with glowing pupils */}
            {[1, -1].map((s) => (
              <group key={s} position={[s * 0.075, 0.035, HEAD_R * 0.84]}>
                <mesh scale={[1, 0.85, 0.45]} material={m.socket}>
                  <sphereGeometry args={[0.06, 14, 10]} />
                </mesh>
                <mesh position={[0, 0, 0.022]} material={m.eye}>
                  <sphereGeometry args={[0.016 + pose.glow * 0.004, 10, 8]} />
                </mesh>
                <sprite position={[0, 0, 0.05]} scale={0.16} material={m.halo} />
                <mesh position={[s * 0.012, 0.075, 0.0]} rotation={[0, 0, s * -0.5]} material={m.hair[1]}>
                  <capsuleGeometry args={[0.014, 0.06, 2, 6]} />
                </mesh>
              </group>
            ))}
            {/* hooked nose with a wart */}
            <group position={[0, -0.01, HEAD_R * 0.9]} rotation={[1.95, 0, 0]}>
              <mesh position={[0, 0.07, 0]} material={m.skin}>
                <coneGeometry args={[0.04, 0.17, 12]} />
              </mesh>
            </group>
            <mesh position={[0.05, -0.03, HEAD_R * 0.93]} material={m.skinDark}>
              <sphereGeometry args={[0.014, 8, 6]} />
            </mesh>
            {/* hollow cheeks */}
            {[1, -1].map((s) => (
              <mesh key={s} position={[s * 0.12, -0.06, HEAD_R * 0.72]} scale={[0.6, 1, 0.3]} material={m.skinDark}>
                <sphereGeometry args={[0.06, 10, 8]} />
              </mesh>
            ))}
            {/* mouth, two crooked teeth */}
            <mesh position={[0, -0.11, HEAD_R * 0.85]} scale={[1.1, 0.25 + pose.mouth * 0.95, 0.4]} material={m.mouth}>
              <sphereGeometry args={[0.055, 14, 10]} />
            </mesh>
            {[-0.025, 0.03].map((x) => (
              <mesh key={x} position={[x, -0.1, HEAD_R * 0.93]} rotation={[Math.PI, 0, x * 3]} material={m.tooth}>
                <coneGeometry args={[0.012, 0.035, 6]} />
              </mesh>
            ))}
            {/* stitched wrinkles */}
            {solid
              ? BROWS.map((b, i) => (
                  <Stitches key={i} points={b} closed={false} spacing={0.035} dash={0.022} radius={0.004} color="#5d6653" />
                ))
              : null}
            {/* ears */}
            {[1, -1].map((s) => (
              <mesh key={s} position={[s * HEAD_R * 0.9, 0, -0.01]} scale={[0.45, 1.2, 0.8]} material={m.skin}>
                <sphereGeometry args={[0.06, 10, 8]} />
              </mesh>
            ))}
            {/* scalp cap and long white hair */}
            <mesh position={[0, 0.02, -0.01]} rotation={[-0.4, 0, 0]} material={m.hair[0]}>
              <sphereGeometry args={[HEAD_R * 1.03, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            </mesh>
            {strands.map((st, i) => (
              <group key={i} position={st.root} quaternion={st.quat}>
                {Array.from({ length: st.segs }).reduceRight<React.ReactNode>(
                  (child, _, k) => (
                    <group
                      position={[0, k === 0 ? 0 : -SEG, 0]}
                      rotation={[
                        Math.sin(frame * 0.13 + st.seed + k * 0.6) * pose.wind * 0.05 * (k + 1) + (k ? 0.04 : 0),
                        0,
                        Math.sin(frame * 0.1 + st.seed * 1.3 + k * 0.5) * pose.wind * 0.045 * (k + 1),
                      ]}
                    >
                      <mesh position={[0, -SEG / 2, 0]} geometry={STRAND_GEO} material={m.hair[st.color]} castShadow={k < 2} />
                      {child}
                    </group>
                  ),
                  null,
                )}
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
};
