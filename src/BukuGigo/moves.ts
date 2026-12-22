import { ramp } from "../buku/anim";
import type { SceneProps } from "../buku/types";

/** A place on the page: x, y and the height above it. */
export type Spot = { readonly x: number; readonly y: number; readonly lift: number };
export type Leap = Spot & {
  /** Frame at which the leap towards this spot starts. */
  readonly at: number;
  /** Extra height of the arc, and its length in frames. */
  readonly high?: number;
  readonly len?: number;
};

/**
 * Leaping from spot to spot: crouch, stretch, fly in an arc, land with a squash.
 * air: 0 on the ground, 1 in the middle of a leap; dir: -1 left, 1 right; land: 0..1 bump on landing.
 */
export const leaping = (f: number, start: Spot, leaps: readonly Leap[]) => {
  let from: Spot = start;
  let last: Leap | null = null;
  for (const l of leaps) {
    const len = l.len ?? 20;
    const k = (f - l.at) / len;
    if (k < 0) {
      const crouch = Math.max(0, 1 + (f - l.at) / 7);
      const sinceLanding = last ? f - last.at - (last.len ?? 20) : 1e9;
      const land = sinceLanding < 12 ? Math.sin((Math.PI * sinceLanding) / 12) * (1 - sinceLanding / 16) : 0;
      return { ...pick(from), squash: 1 - 0.16 * Math.sin((Math.PI * crouch) / 2) - 0.2 * land, air: 0, dir: Math.sign(l.x - from.x), land, index: leaps.indexOf(l) };
    }
    if (k <= 1) {
      const high = l.high ?? 110;
      return {
        x: from.x + (l.x - from.x) * k,
        y: from.y + (l.y - from.y) * k,
        lift: from.lift + (l.lift - from.lift) * k + high * 4 * k * (1 - k),
        // from the crouch into the stretch within a few frames, and out of it again for the landing
        squash: 1 + 0.14 * Math.abs(1 - 2 * k) * Math.min(1, (l.at + len - f) / 2) * Math.min(1, (f - l.at) / 3) - 0.16 * (1 - Math.min(1, (f - l.at) / 3)),
        air: Math.sin(Math.PI * k),
        dir: Math.sign(l.x - from.x),
        land: 0,
        index: leaps.indexOf(l) + 1,
      };
    }
    from = l;
    last = l;
  }
  const since = last ? f - last.at - (last.len ?? 20) : 1e9;
  const land = since < 12 ? Math.sin((Math.PI * since) / 12) * (1 - since / 16) : 0;
  return { ...pick(from), squash: 1 - 0.2 * land, air: 0, dir: 0, land, index: leaps.length };
};

const pick = ({ x, y, lift }: Spot) => ({ x, y, lift });

/** Up at a, held, and down again at b, both eased over `len` frames. */
export const hold = (f: number, a: number, b: number, len = 10) => ramp(f, a, a + len) * (1 - ramp(f, b, b + len));

/** Repeated little happy hops from frame a, for as many whole hops as fit before b. */
export const hops = (f: number, a: number, b: number, height: number, period = 18) => {
  if (f < a || f >= a + Math.floor((b - a) / period) * period) return { lift: 0, squash: 1 };
  const u = ((f - a) % period) / period;
  if (u < 0.2) return { lift: 0, squash: 1 - 0.13 * Math.sin((Math.PI * u) / 0.2) };
  const k = (u - 0.2) / 0.8;
  return { lift: height * 4 * k * (1 - k), squash: 1 + 0.07 * Math.abs(Math.sin(2 * Math.PI * k)) };
};

/** Mouth opening while words [from, to) are read as this character's line; opens and shuts softly. */
export const talking = ({ f, cue, voice }: SceneProps, from: number, to: number) =>
  voice(f) * ramp(f, cue(from) - 3, cue(from) + 3) * (1 - ramp(f, cue(to) - 3, cue(to) + 3));

/** 1 while something is under way (0 < t < 1), fading in and out at both ends. */
export const during = (t: number) => Math.max(0, Math.min(1, t * 8, (1 - t) * 8));
