import * as THREE from "three";
import { CREAM, cut, layer, line, vgrad } from "./paper";
import { starPath } from "./places";
import { at, ease, lerp } from "./time";

export type VerseSetting = {
  /** Paper size in art units (1/10 world unit). */
  w: number;
  h: number;
  size: number;
  lines: string[];
  /** Baseline of the first line, line spacing, and height of the source line. */
  top: number;
  step: number;
  foot: number;
  /** Half width of the ornament line beside the source. */
  tail: number;
};

/** A verse on a scroll that unrolls above the book at the beat "ayat". */
export class Verse {
  group = new THREE.Group();
  private sheet: THREE.Mesh;
  private rolls: THREE.Mesh[] = [];

  constructor(private s: VerseSetting, source: string, private lift = 0, private gap = 25) {
    const { w: W, h: H } = s;
    this.sheet = cut({ box: [-W / 2, -H / 2, W, H], pivot: [0, 0], unit: 0.1, px: 13, rim: 0.3, depth: 0.05, detail: 160, shadow: true }, (g) => {
      layer(g, `M${-W / 2} ${-H / 2} H${W / 2} V${H / 2} H${-W / 2}Z`, vgrad(g, -H / 2, H / 2, "#fff8e4", "#f9eac6"), 0);
      g.strokeStyle = "#c08a35";
      g.lineWidth = 0.5;
      g.strokeRect(-W / 2 + 5, -H / 2 + 2.6, W - 10, H - 5.2);
      g.lineWidth = 0.2;
      g.strokeRect(-W / 2 + 6.2, -H / 2 + 3.8, W - 12.4, H - 7.6);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#6a3516";
      g.font = `700 ${s.size}px 'Aref Ruqaa', 'Amiri', serif`;
      s.lines.forEach((l, i) => g.fillText(l, 0, s.top + i * s.step));
      g.font = "500 5.2px 'Alegreya', 'Amiri', serif";
      g.fillStyle = "#a06a24";
      g.fillText(source, 0, s.foot);
      for (const k of [-1, 1]) {
        g.fill(new Path2D(starPath(k * this.gap, s.foot - 0.2, 1.5, 8, 0.6)));
        line(g, `M${k * (this.gap + 4)} ${s.foot - 0.2} H${k * s.tail}`, "#c08a35", 0.35);
      }
    });
    this.group.add(this.sheet);
    for (const side of [-1, 1]) {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, H / 10 + 0.3, 18), new THREE.MeshLambertMaterial({ color: CREAM }));
      const knob = new THREE.MeshLambertMaterial({ color: "#b67a2c" });
      for (const e of [-1, 1]) {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), knob);
        k.position.y = e * (H / 20 + 0.3);
        roll.add(k);
      }
      roll.castShadow = true;
      roll.position.z = 0.1;
      roll.userData.side = side;
      this.group.add(roll);
      this.rolls.push(roll);
    }
    // Drawn after every glow, so no light washes over the verse.
    this.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.renderOrder = 9;
      const own = (m: THREE.Material) => Object.assign(m.clone(), { transparent: true });
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    });
  }

  move(t: number) {
    const u = ease(t, at("ayat") - 0.2, at("ayat") + 1.5);
    this.group.visible = u > 0;
    // The paper unrolls; the writing itself is uncovered, not stretched.
    const w = Math.max(0.02, u);
    this.sheet.scale.x = w;
    const map = (this.sheet.material as THREE.MeshLambertMaterial[])[0].map as THREE.Texture;
    map.repeat.x = w;
    map.offset.x = (1 - w) / 2;
    this.rolls.forEach((r) => {
      r.position.x = r.userData.side * ((this.s.w / 20) * u + 0.18);
      r.rotation.y = r.userData.side * u * 9;
    });
    this.group.position.set(0, lerp(1.2, 4.3, ease(t, at("ayat") - 0.4, at("ayat") + 1.0)) + Math.sin(t * 1.1) * 0.05 + this.lift, 4.2);
    this.group.scale.setScalar(lerp(0.5, 1, ease(t, at("ayat") - 0.2, at("ayat") + 1.0)));
  }

  face(cam: THREE.Camera) {
    this.group.quaternion.copy(cam.quaternion);
  }
}
