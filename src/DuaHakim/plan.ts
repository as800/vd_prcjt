/**
 * The scene plan: which voice lines play in each scene, and the silent visual
 * beats between them. Timing is worked out from the real length of each
 * recorded line (audio-data.json), so the picture always follows the voices.
 *
 * Kept free of imports so `node scripts/export_dua_hakim_timeline.ts` can use it too.
 */

export type LineData = {
  readonly who: string;
  readonly dur: number;
  readonly speech: number;
  readonly segs: readonly {
    readonly s: number;
    readonly text: string;
    readonly t0: number;
    readonly t1: number;
  }[];
  readonly env?: readonly number[];
};
export type AudioData = Record<string, LineData>;

/** A voice line, then a pause (s); or a silent visual beat with a name and a length (s). */
export type Beat =
  | { readonly line: string; readonly gap?: number }
  | { readonly mark: string; readonly hold: number };

export type ScenePlan = {
  readonly id: string;
  readonly beats: readonly Beat[];
};

export const SCENES: readonly ScenePlan[] = [
  {
    id: "judul",
    beats: [
      { mark: "buka", hold: 1.6 },
      { line: "n00_judul", gap: 2.4 },
    ],
  },
  {
    id: "kebun",
    beats: [
      { mark: "subur", hold: 1.6 },
      { line: "n01_kebun", gap: 0.6 },
      { mark: "rusak", hold: 2.6 },
      { line: "n02_rusak", gap: 0.4 },
      { mark: "berlutut", hold: 1.4 },
      { line: "d01_hamid", gap: 0.6 },
      { mark: "jejak", hold: 3.6 },
      { mark: "kawanan", hold: 4.2 },
    ],
  },
  {
    id: "istana",
    beats: [
      { mark: "buka", hold: 2.4 },
      { line: "n03_istana", gap: 0.8 },
      { line: "d02_yusuf", gap: 0.8 },
      { line: "d03_dawud", gap: 0.5 },
      { mark: "ukur", hold: 5.0 },
    ],
  },
  {
    id: "putusan",
    beats: [
      { mark: "buka", hold: 1.8 },
      { line: "d04_dawud", gap: 0.8 },
      { line: "d05_hamid", gap: 0.6 },
      { mark: "serah", hold: 4.2 },
      { mark: "ragu", hold: 0.3 },
      { line: "n04_sulaiman", gap: 1.2 },
    ],
  },
  {
    id: "sulaiman",
    beats: [
      { mark: "maju", hold: 1.8 },
      { line: "d06_sulaiman", gap: 0.6 },
      { mark: "angguk", hold: 1.6 },
      { mark: "usul", hold: 0.2 },
      { line: "d07_sulaiman", gap: 1.6 },
      { mark: "renung", hold: 0.2 },
      { line: "n05_hikmah", gap: 1.6 },
    ],
  },
  {
    id: "keputusan",
    beats: [
      { mark: "berdiri", hold: 1.8 },
      { line: "d08_dawud", gap: 0.8 },
      { line: "d09_hamid", gap: 0.6 },
      { line: "d10_yusuf", gap: 0.4 },
      { mark: "jabat", hold: 4.0 },
    ],
  },
  {
    id: "pulih",
    beats: [
      { mark: "buka", hold: 1.6 },
      { line: "n06_waktu", gap: 0.2 },
      { mark: "tumbuh", hold: 6.5 },
      { line: "n07_kembali", gap: 0.4 },
      { mark: "pulang", hold: 3.0 },
      { mark: "berbagi", hold: 2.4 },
      { line: "n08_pelajaran", gap: 1.6 },
    ],
  },
  {
    id: "penutup",
    beats: [
      { mark: "senja", hold: 2.0 },
      { line: "n09_penutup", gap: 1.0 },
      { mark: "ayat", hold: 10.0 },
      { mark: "gelap", hold: 2.6 },
    ],
  },
];

/** Frames two neighbouring scenes overlap while one fades into the next. */
export const TRANSITION_FRAMES = 24;

export type SceneTiming = {
  readonly id: string;
  /** Absolute start frame in the whole video. */
  readonly from: number;
  readonly durationInFrames: number;
  /** Local start frame of each line, and of each mark (lines are marks too). */
  readonly marks: Record<string, number>;
  readonly lines: readonly {
    readonly id: string;
    readonly from: number;
    readonly dur: number;
  }[];
};

export type Timeline = {
  readonly fps: number;
  readonly durationInFrames: number;
  readonly scenes: readonly SceneTiming[];
};

export const computeTimeline = (
  audio: AudioData,
  fps: number,
  plans: readonly ScenePlan[] = SCENES,
): Timeline => {
  const scenes: SceneTiming[] = [];
  let from = 0;
  for (const plan of plans) {
    let t = 0;
    const marks: Record<string, number> = {};
    const lines: { id: string; from: number; dur: number }[] = [];
    for (const beat of plan.beats) {
      if ("line" in beat) {
        const data = audio[beat.line];
        if (!data) {
          throw new Error(`No audio for line ${beat.line}`);
        }
        const start = Math.round(t * fps);
        marks[beat.line] = start;
        const dur = Math.ceil(data.dur * fps);
        lines.push({ id: beat.line, from: start, dur });
        // The next beat follows the end of the words; the echo tail may overlap it.
        t += data.speech + (beat.gap ?? 0.6);
      } else {
        marks[beat.mark] = Math.round(t * fps);
        t += beat.hold;
      }
    }
    const durationInFrames = Math.ceil(t * fps);
    marks.end = durationInFrames;
    scenes.push({ id: plan.id, from, durationInFrames, marks, lines });
    from += durationInFrames - TRANSITION_FRAMES;
  }
  const last = scenes[scenes.length - 1];
  return {
    fps,
    durationInFrames: last.from + last.durationInFrames,
    scenes,
  };
};
