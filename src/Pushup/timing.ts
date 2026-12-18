import { Easing, interpolate } from "remotion";

// One repetition at 30 fps: 1.5 s down, 0.3 s hold, 0.8 s up, 0.4 s at the top
export const REP_FRAMES = 90;
export const DOWN_END = 45;
export const HOLD_END = 54;
export const UP_END = 78;

export type Phase = "siap" | "turun" | "tahan" | "naik" | "selesai";

export type RepState = {
  // 0 = arms straight (top), 1 = chest near the floor (bottom)
  readonly progress: number;
  readonly completed: number;
  readonly phase: Phase;
};

export const repState = (frame: number, reps: number): RepState => {
  if (frame < 0) {
    return { progress: 0, completed: 0, phase: "siap" };
  }
  const rep = Math.floor(frame / REP_FRAMES);
  if (rep >= reps) {
    return { progress: 0, completed: reps, phase: "selesai" };
  }
  const t = frame % REP_FRAMES;
  if (t < DOWN_END) {
    return {
      progress: interpolate(t, [0, DOWN_END], [0, 1], {
        easing: Easing.inOut(Easing.sin),
      }),
      completed: rep,
      phase: "turun",
    };
  }
  if (t < HOLD_END) {
    return { progress: 1, completed: rep, phase: "tahan" };
  }
  if (t < UP_END) {
    return {
      progress: interpolate(t, [HOLD_END, UP_END], [1, 0], {
        easing: Easing.inOut(Easing.quad),
      }),
      completed: rep,
      phase: "naik",
    };
  }
  return { progress: 0, completed: rep + 1, phase: "siap" };
};
