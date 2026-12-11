import React from "react";
import * as THREE from "three";
import { Stitches, buttonMat, felt, ring, spherePoint } from "./felt3d";

export type KidLook = {
  readonly shirt: string;
  readonly bottom: string;
  readonly hair: string;
  readonly skin: string;
  readonly style: "peci" | "ponytail" | "spiky";
  /** long sarong-dress (girl) or shorts */
  readonly dress?: boolean;
};

export type KidPose = {
  readonly pos: readonly [number, number, number];
  readonly rotY: number;
  /** walk cycle phase (radians) */
  readonly phase: number;
  /** 0 standing, 1 running */
  readonly run: number;
  /** 0..1 hands over the eyes */
  readonly cover: number;
  /** 0..1 hands up, cheering */
  readonly cheer: number;
  /** 0..1 crouched down, hiding */
  readonly crouch: number;
  /** 0..1 wide eyes, open mouth, trembling */
  readonly scared: number;
  readonly headYaw: number;
  readonly headPitch: number;
  /** 0..1 lip sync */
  readonly mouth: number;
  /** extra lift off the ground (jumps, ladder) */
  readonly lift: number;
  readonly visible: boolean;
  readonly frame: number;
};

const HEAD_R = 0.27;
const ARM = 0.27; // shoulder to hand centre

const HEM = ring(0.185, -0.1, 40);
const SHIRT_HEM = ring(0.163, 0.07, 40, 0.86);
const PECI_BAND = ring(0.212, -0.05, 44, 0.87);
const HAIRLINE = Array.from({ length: 56 }, (_, i) => {
  const lon = (i / 56) * Math.PI * 2;
  // lower at the back, higher over the forehead
  const lat = 1.5 - 0.62 * Math.max(0, Math.cos(lon)) ** 1.5;
  return spherePoint(HEAD_R * 1.055, lat, lon);
});

const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const q = (euler: [number, number, number]) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...euler));

/** Quaternion turning an arm (hanging along -y) to point from shoulder to target. */
const aim = (from: THREE.Vector3, to: THREE.Vector3) =>
  new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), to.clone().sub(from).normalize());

const Arm: React.FC<{
  readonly side: 1 | -1;
  readonly shoulder: THREE.Vector3;
  readonly quat: THREE.Quaternion;
  readonly stretch: number;
  readonly sleeve: string;
  readonly skin: string;
}> = ({ side, shoulder, quat, stretch, sleeve, skin }) => (
  <group position={shoulder} quaternion={quat}>
    <group scale={[1, stretch, 1]}>
      <mesh position={[0, -0.09, 0]} material={felt(sleeve, { repeat: [1, 1] })} castShadow>
        <capsuleGeometry args={[0.058, 0.08, 4, 10]} />
      </mesh>
      <mesh position={[0, -0.19, 0]} material={felt(skin)} castShadow>
        <capsuleGeometry args={[0.042, 0.08, 4, 10]} />
      </mesh>
    </group>
    <mesh position={[side * 0.004, -ARM * stretch, 0]} material={felt(skin)} castShadow>
      <sphereGeometry args={[0.052, 14, 10]} />
    </mesh>
  </group>
);

/** A felt plush child, about 1 unit tall. Face is +z. */
export const Kid: React.FC<{ readonly look: KidLook; readonly pose: KidPose }> = ({ look, pose }) => {
  const { run, phase, cover, cheer, crouch, scared, frame } = pose;
  const bob = Math.abs(Math.sin(phase)) * 0.06 * run;
  const hipY = 0.3 - crouch * 0.15;
  const lean = 0.28 * run + crouch * 0.35;
  const tremble = scared * Math.sin(frame * 1.7) * 0.025;

  // Arm poses (kid-local coordinates, torso lean ignored: small).
  const arms = ([1, -1] as const).map((side) => {
    const shoulder = v3(side * 0.17, hipY + 0.31, 0.0);
    const swing = Math.sin(phase + (side > 0 ? 0 : Math.PI)) * 0.9 * run;
    const rest = q([-swing - crouch * 0.6, 0, side * (0.12 + 0.2 * scared)]);
    const eyes = v3(side * 0.05, hipY + 0.53, 0.3);
    const up = v3(side * 0.32, hipY + 0.78 + Math.sin(frame * 0.5 + side) * 0.04, 0.05);
    let quat = rest.clone();
    let stretch = 1;
    if (cover > 0) {
      quat = quat.slerp(aim(shoulder, eyes), cover);
      stretch = 1 + (shoulder.distanceTo(eyes) / ARM - 1) * cover;
    }
    if (cheer > 0) quat = quat.slerp(aim(shoulder, up), cheer);
    if (scared > 0.5 && run < 0.2) quat = quat.slerp(q([-1.2, 0, side * 0.9]), (scared - 0.5) * 1.6);
    return { side, shoulder, quat, stretch };
  });

  const eyeWhite = scared;
  const open = Math.max(pose.mouth, scared * 0.85);
  const hairMat = felt(look.hair, { repeat: [2, 1] });

  if (!pose.visible) return null;

  return (
    <group position={[pose.pos[0], pose.pos[1] + bob + pose.lift, pose.pos[2]]} rotation={[0, pose.rotY, 0]}>
      {/* legs */}
      {([1, -1] as const).map((side) => (
        <group
          key={side}
          position={[side * 0.075, hipY, 0]}
          rotation={[Math.sin(phase + (side > 0 ? Math.PI : 0)) * 0.8 * run - crouch * 1.3, 0, 0]}
        >
          <mesh position={[0, -0.13, 0]} material={felt(look.skin)} castShadow>
            <capsuleGeometry args={[0.055, 0.12, 4, 10]} />
          </mesh>
          <mesh position={[0, -0.25, 0.04]} scale={[1, 0.6, 1.5]} material={felt("#3b2a20")} castShadow>
            <sphereGeometry args={[0.06, 12, 8]} />
          </mesh>
        </group>
      ))}

      <group position={[tremble, hipY, 0]} rotation={[lean, 0, 0]}>
        {/* shorts / sarong */}
        <mesh
          position={[0, look.dress ? -0.04 : 0.0, 0]}
          material={felt(look.bottom, { repeat: [2, 1] })}
          castShadow
        >
          <cylinderGeometry args={[0.15, look.dress ? 0.2 : 0.17, look.dress ? 0.2 : 0.12, 20]} />
        </mesh>
        {look.dress ? (
          <Stitches points={HEM} spacing={0.05} dash={0.03} radius={0.006} color="#ffd86b" />
        ) : null}
        {/* body */}
        <mesh position={[0, 0.17, 0]} scale={[1, 1, 0.85]} material={felt(look.shirt, { repeat: [2, 1] })} castShadow>
          <capsuleGeometry args={[0.16, 0.12, 6, 16]} />
        </mesh>
        <Stitches points={SHIRT_HEM} spacing={0.05} dash={0.03} radius={0.006} />
        {/* collar */}
        <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]} material={felt(look.shirt)}>
          <torusGeometry args={[0.075, 0.025, 8, 20]} />
        </mesh>

        {/* head */}
        <group
          position={[0, 0.36, 0]}
          rotation={[pose.headPitch - lean * 0.8 + crouch * 0.2, pose.headYaw, tremble * 2]}
        >
          <group position={[0, HEAD_R - 0.02, 0]}>
            <mesh material={felt(look.skin, { repeat: [2, 1] })} castShadow>
              <sphereGeometry args={[HEAD_R, 32, 24]} />
            </mesh>
            {/* ears */}
            {[1, -1].map((s) => (
              <mesh key={s} position={[s * HEAD_R * 0.97, -0.02, 0]} scale={[0.5, 1, 0.8]} material={felt(look.skin)}>
                <sphereGeometry args={[0.06, 12, 8]} />
              </mesh>
            ))}
            {/* hair cap */}
            <mesh rotation={[-0.62, 0, 0]} material={hairMat} castShadow>
              <sphereGeometry args={[HEAD_R * 1.05, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            </mesh>
            <Stitches points={HAIRLINE} spacing={0.045} dash={0.028} radius={0.005} color="#9a8a78" />
            {/* fringe */}
            {[-0.1, 0, 0.1].map((x, i) => (
              <mesh
                key={x}
                position={[x, 0.17 - Math.abs(x) * 0.3, 0.19]}
                rotation={[0.5, 0, x * 2]}
                scale={[1, 0.55, 0.5]}
                material={hairMat}
              >
                <sphereGeometry args={[0.075 + (i === 1 ? 0.01 : 0), 12, 8]} />
              </mesh>
            ))}

            {look.style === "peci" ? (
              <group position={[0, 0.2, -0.02]} rotation={[-0.25, 0, 0]}>
                <mesh scale={[1, 1, 0.86]} material={felt("#17171c", { repeat: [2, 1] })} castShadow>
                  <cylinderGeometry args={[0.2, 0.215, 0.15, 28]} />
                </mesh>
                <Stitches points={PECI_BAND} spacing={0.04} dash={0.024} radius={0.005} color="#d9b54a" />
              </group>
            ) : null}
            {look.style === "ponytail" ? (
              <group position={[0, 0.14, -0.24]}>
                <mesh material={hairMat}>
                  <sphereGeometry args={[0.09, 12, 10]} />
                </mesh>
                <mesh position={[0, -0.13, -0.06]} rotation={[0.35 + Math.sin(frame * 0.25) * 0.15 * (run + 0.2), 0, 0]} material={hairMat}>
                  <capsuleGeometry args={[0.065, 0.16, 4, 10]} />
                </mesh>
                {[1, -1].map((s) => (
                  <mesh key={s} position={[s * 0.07, 0.03, 0.01]} rotation={[0, 0, s * -Math.PI / 2]} material={felt("#d23c3c")}>
                    <coneGeometry args={[0.05, 0.1, 10]} />
                  </mesh>
                ))}
              </group>
            ) : null}
            {look.style === "spiky"
              ? [-0.12, -0.04, 0.05, 0.13].map((x, i) => (
                  <mesh
                    key={x}
                    position={[x, 0.27 - Math.abs(x) * 0.4, -0.02 - i * 0.015]}
                    rotation={[-0.3, 0, -x * 2.4]}
                    material={hairMat}
                  >
                    <coneGeometry args={[0.055, 0.14, 10]} />
                  </mesh>
                ))
              : null}

            {/* face */}
            {[1, -1].map((s) => (
              <group key={s} position={[s * 0.088, 0.015, HEAD_R * 0.9]}>
                <mesh scale={[eyeWhite, eyeWhite * 1.2, eyeWhite * 0.4]} material={felt("#f6f1e4")}>
                  <sphereGeometry args={[0.058, 14, 10]} />
                </mesh>
                <mesh position={[0, 0, 0.02]} scale={1 - scared * 0.4} material={buttonMat}>
                  <sphereGeometry args={[0.036, 14, 10]} />
                </mesh>
                <mesh position={[0.01, 0.014, 0.05 - scared * 0.012]} material={felt("#ffffff")}>
                  <sphereGeometry args={[0.009, 6, 4]} />
                </mesh>
                {/* brow */}
                <mesh
                  position={[0, 0.08 + scared * 0.025, 0.02]}
                  rotation={[0, 0, s * (0.1 + scared * 0.5)]}
                  material={hairMat}
                >
                  <capsuleGeometry args={[0.012, 0.05, 2, 6]} />
                </mesh>
                {/* cheek */}
                <mesh position={[s * 0.06, -0.075, -0.015]} scale={[1, 0.7, 0.35]} material={felt("#e9877a")}>
                  <sphereGeometry args={[0.045, 12, 8]} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, -0.03, HEAD_R * 0.99]} material={felt(look.skin)}>
              <sphereGeometry args={[0.025, 10, 8]} />
            </mesh>
            {open > 0.06 ? (
              <mesh position={[0, -0.1, HEAD_R * 0.9]} scale={[0.8 + 0.3 * scared, 0.25 + open * 0.75, 0.4]} material={felt("#5a1a1f")}>
                <sphereGeometry args={[0.055, 14, 10]} />
              </mesh>
            ) : (
              <mesh position={[0, -0.075, HEAD_R * 0.93]} rotation={[0.2, 0, Math.PI]} material={felt("#5a1a1f")}>
                <torusGeometry args={[0.04, 0.011, 6, 14, Math.PI]} />
              </mesh>
            )}
          </group>
        </group>

        {/* arms are positioned in body space */}
        <group position={[0, -hipY, 0]}>
          {arms.map((a) => (
            <Arm key={a.side} side={a.side} shoulder={a.shoulder} quat={a.quat} stretch={a.stretch} sleeve={look.shirt} skin={look.skin} />
          ))}
        </group>
      </group>
    </group>
  );
};
