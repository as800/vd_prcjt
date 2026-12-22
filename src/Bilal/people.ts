import * as THREE from "three";
import { Mood, person } from "../PopUp/people";
import { rock } from "../PopUp/places";
import { chain, cuff } from "./props";

/** Paper figure -> world: up the body, and out of its front. */
const lay = (up: THREE.Vector3, front: THREE.Vector3) => {
  const x = new THREE.Vector3().crossVectors(up, front).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up.clone().normalize(), front.clone().normalize()));
};

/** Bilal on his back on the sand, head to the left, a rock on his chest, his wrists chained to pegs. */
export const lyingBilal = (size = 1, turn = 0.22) => {
  const root = new THREE.Group();
  const p = person("bilal", { moods: ["up", "ahad", "tired"], px: 3.4 });
  const body = new THREE.Group();
  // Slightly raised on the far side, so the face is turned to the sky and to us.
  const front = new THREE.Vector3(0, 0.90, 0.44).normalize();
  const up = new THREE.Vector3(-Math.cos(turn), 0, -Math.sin(turn));
  up.addScaledVector(front, -up.dot(front)).normalize();
  body.quaternion.copy(lay(up, front));
  body.scale.setScalar(size);
  body.position.set(1.55 * size * Math.cos(turn), 0.62 * size, 1.55 * size * Math.sin(turn));
  body.add(p.root);
  root.add(body);
  p.armL.rotation.z = -0.95;
  p.armR.rotation.z = 0.95;
  const stone = rock(0.62 * size, 21, ["#6d5a50", "#a08a78", "#d6c2a8"], 0.8);
  stone.position.copy(new THREE.Vector3(0, 1.62, 0.52).multiplyScalar(size).applyQuaternion(body.quaternion)).add(body.position);
  root.add(stone);
  const rest = stone.position.clone();
  const chains = [-1, 1].map((s) => {
    const wrist = new THREE.Vector3(s * 1.02, 1.80, 0.2).multiplyScalar(size).applyQuaternion(body.quaternion).add(body.position);
    const peg = wrist.clone().add(new THREE.Vector3(0.45 * s, 0, s * 0.55));
    peg.y = 0.1;
    const ring = cuff();
    ring.position.copy(wrist);
    ring.rotation.set(0.3, 0.9, 0);
    const c = chain(7);
    const mid = wrist.clone().lerp(peg, 0.5);
    mid.y = 0.12;
    c.lay(new THREE.QuadraticBezierCurve3(wrist, mid, peg));
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.5, 8), new THREE.MeshLambertMaterial({ color: "#5a4030" }));
    pin.position.copy(peg).setY(0.14);
    pin.castShadow = true;
    root.add(ring, c.g, pin);
    return { ring, c: c.g };
  });
  /** Chest and stone rise together with each breath. */
  const breathe = (t: number, k = 1) => {
    const b = Math.sin(t * 2.3) * 0.5 + 0.5;
    stone.position.y = rest.y + b * 0.045 * k;
    p.tilt.scale.x = 1 + b * 0.012 * k;
  };
  return { root, p, stone, rest, chains, breathe, mouth: new THREE.Vector3(0, 2.42, 0.4).multiplyScalar(size).applyQuaternion(body.quaternion).add(body.position), setMood: (m: Mood) => p.setMood(m) };
};
