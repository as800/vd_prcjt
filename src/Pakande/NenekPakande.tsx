import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Kid } from "./Kid";
import type { KidLook } from "./Kid";
import { Nenek } from "./Nenek";
import { World } from "./World";
import { cameraAt, envState, horror, kidPoses, nenekPose, peekEyes } from "./story";
import { CUE, LINES, len, ramp } from "./timeline";
import { glowTexture, noise1 } from "./felt3d";
import { Overlay } from "./Overlay";

const LOOKS: Record<"baco" | "becce" | "ancu", KidLook> = {
  baco: { shirt: "#d6453d", bottom: "#2f3a6b", hair: "#1c1512", skin: "#b9805a", style: "peci" },
  becce: { shirt: "#f2c23a", bottom: "#b8324a", hair: "#221814", skin: "#c48d64", style: "ponytail", dress: true },
  ancu: { shirt: "#3d9a6a", bottom: "#6b4a2e", hair: "#1a1310", skin: "#a87450", style: "spiky" },
};

/** Moves the camera every frame (before the frame is drawn). */
const CameraRig: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const { pos, target, fov } = cameraAt(frame);
    camera.position.copy(pos);
    camera.fov = fov;
    camera.near = 0.1;
    camera.far = 120;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
  }, [camera, frame]);
  return null;
};

/** Fog that turns cold and close when Nenek Pakande is near. */
const Atmosphere: React.FC<{ readonly h: number }> = ({ h }) => {
  const scene = useThree((s) => s.scene);
  const fog = useMemo(() => new THREE.Fog("#0e1631", 12, 48), []);
  useLayoutEffect(() => {
    fog.color.set("#0e1631").lerp(new THREE.Color("#0c211d"), h);
    fog.near = 12 - 5 * h;
    fog.far = 48 - 14 * h;
    scene.fog = fog;
    scene.background = fog.color;
  }, [fog, h, scene]);
  return null;
};

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const env = envState(frame);
  const kids = kidPoses(frame);
  const nenek = nenekPose(frame, kids.baco.pos);
  const h = Math.max(0, Math.min(1, horror(frame)));
  const moon = Math.max(0, 1 - 0.75 * Math.min(1, env.cover) + 0.75 * Math.max(0, env.cover - 1));
  const flick = 1 + 0.15 * noise1(7, Math.floor(frame / 2) * 0.4);
  const sky = new THREE.Color("#5d74b8").lerp(new THREE.Color("#3e7468"), h);
  const nenekChest = new THREE.Vector3(nenek.pos[0], 1.5, nenek.pos[2]).add(
    new THREE.Vector3(Math.sin(nenek.rotY), 0, Math.cos(nenek.rotY)).multiplyScalar(0.6),
  );

  return (
    <>
      <CameraRig frame={frame} />
      <Atmosphere h={h} />
      <hemisphereLight args={[sky, "#1b2a1c", 1.1 - 0.45 * h]} />
      <directionalLight
        position={[10, 13.5, -14]}
        intensity={2.4 * moon}
        color="#b4c6ff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-11}
        shadow-camera-right={11}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={45}
      />
      {/* cool rim light from behind, so silhouettes read against the dark */}
      <directionalLight position={[-6, 5, -10]} intensity={0.6} color="#7f9bff" />
      {/* soft fill from the audience side, so faces read */}
      <directionalLight position={[2, 4, 12]} intensity={0.55 - 0.2 * h} color="#9fb2e8" />
      <pointLight position={[0.3, 1.75, -0.5]} intensity={9 * env.torch * flick} distance={9} decay={1.6} color="#ff9440" />
      <pointLight position={[-3.7, 2.3, -0.4]} intensity={5 * env.lamp} distance={7} decay={1.6} color="#ffad55" />
      <pointLight position={nenekChest} intensity={2.2 * (nenek.glow * nenek.opacity)} distance={4.5} decay={1.6} color="#8dff9e" />
      <GhostEyes frame={frame} />
      <World env={env} />
      <Kid look={LOOKS.baco} pose={kids.baco} />
      <Kid look={LOOKS.becce} pose={kids.becce} />
      <Kid look={LOOKS.ancu} pose={kids.ancu} />
      <Nenek pose={nenek} />
    </>
  );
};

/** Two glowing eyes in the dark at the edge of the banyan trunk. */
const GhostEyes: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const { pos, amount, blink } = peekEyes(frame);
  const mats = useMemo(
    () => ({
      eye: new THREE.MeshBasicMaterial({ color: "#e4ff6a", transparent: true }),
      halo: new THREE.SpriteMaterial({
        map: glowTexture(),
        color: "#b8ff5a",
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    }),
    [],
  );
  mats.eye.opacity = amount;
  mats.halo.opacity = 0.9 * amount;
  if (amount <= 0.01) return null;
  const across = new THREE.Vector3(0.926, 0, 0.379).multiplyScalar(0.07);
  return (
    <group>
      {[1, -1].map((s) => (
        <group key={s} position={pos.clone().addScaledVector(across, s)}>
          <mesh scale={[1, blink, 1]} material={mats.eye}>
            <sphereGeometry args={[0.022, 10, 8]} />
          </mesh>
          <sprite scale={0.22 * blink} material={mats.halo} />
        </group>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ sound */

const A: React.FC<{
  readonly src: string;
  readonly from: number;
  readonly volume?: number | ((f: number) => number);
  readonly loop?: boolean;
  readonly until?: number;
  readonly name?: string;
}> = ({ src, from, volume = 1, loop, until, name }) => (
  <Sequence from={from} durationInFrames={until ? until - from : loop ? CUE.total - from : len(src) + 2} layout="none" name={name ?? src}>
    <Audio src={staticFile(`pakande/${src}.mp3`)} volume={volume} loop={loop} />
  </Sequence>
);

const Sound: React.FC = () => (
  <>
    {/* bed: night, torch, music */}
    <A
      src="amb_night"
      from={0}
      loop
      name="Malam (jangkrik)"
      volume={(f) => 0.55 * (1 - ramp(f, CUE.eyes - 20, CUE.eyes + 10)) + 0.5 * ramp(f, CUE.n04, CUE.n04 + 60)}
    />
    <A src="sfx_fire" from={0} loop name="Obor" volume={(f) => Math.max(0.15, envState(f).torch)} />
    <A src="music_kecapi" from={0} name="Musik kecapi" volume={(f) => 0.45 - 0.3 * ramp(f, CUE.n02, CUE.d04a)} />
    <A
      src="music_dark"
      from={CUE.wind}
      name="Musik seram"
      volume={(f) => {
        const g = f + CUE.wind;
        const v = 0.2 * ramp(g, CUE.wind, CUE.wind + 90) + 0.08 * ramp(g, CUE.emerge, CUE.d05) - 0.1 * ramp(g, CUE.run, CUE.run + 30);
        return Math.max(0, v * (1 - ramp(g, CUE.vanish, CUE.n04 + 30)));
      }}
    />
    <A src="music_kecapi" from={CUE.n04 - 20} name="Kecapi penutup" volume={0.32} />

    {/* effects */}
    <A src="sfx_wind" from={CUE.wind} volume={0.55} />
    <A src="sfx_owl" from={CUE.owl} volume={0.4} />
    <A src="sfx_heartbeat" from={CUE.d04b + 10} volume={0.3} />
    <A src="sfx_ghost" from={CUE.emerge - 6} volume={0.5} name="Nenek muncul" />
    <A src="sfx_wind" from={CUE.emerge} volume={0.4} />
    <A src="sfx_heartbeat" from={CUE.d05 + 20} volume={0.22} />
    <A src="sfx_riser" from={CUE.d06 - 90} volume={0.35} />
    <A src="sfx_stinger" from={CUE.d06 - 4} volume={0.5} />
    <A src="sfx_run" from={CUE.run + 6} volume={0.5} />
    <A src="sfx_door" from={CUE.door - 1} volume={0.75} />
    <A src="sfx_shutter" from={CUE.shutter - 1} volume={0.5} />
    <A src="sfx_ghost" from={CUE.vanish} volume={0.6} name="Nenek menghilang" />
    <A src="sfx_wind" from={CUE.vanish - 10} volume={0.35} />
    <A src="sfx_chime" from={CUE.end} volume={0.5} />

    {/* voices */}
    {LINES.map((l) => (
      <A key={l.id} src={l.id} from={l.at} volume={1} name={`Suara ${l.who}`} />
    ))}
  </>
);

/* ------------------------------------------------------------------ composition */

export const NenekPakande: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0e1631" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{ position: [0, 6, 14], fov: 40, near: 0.1, far: 120 }}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
          gl.toneMappingExposure = 1.15;
        }}
      >
        <Scene />
      </ThreeCanvas>
      <Overlay />
      <Sound />
    </AbsoluteFill>
  );
};
