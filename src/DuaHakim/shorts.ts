import type { AudioData, Timeline } from "./plan";

// Kept free of value imports so a node script can use it too.

/** Longest a Short may run, in frames (20 s at 30 fps). */
export const SHORT_MAX = 600;
/** The frozen "to be continued" tail added to every part but the last. */
export const SHORT_TAIL = 36;

export type ShortPart = {
  /** 1-based part number. */
  readonly n: number;
  /** First frame of the main video in this part. */
  readonly from: number;
  /** Frame of the main video where this part stops (exclusive). */
  readonly to: number;
  /** Frames of the part, the frozen tail included. */
  readonly durationInFrames: number;
};

/** All voice lines on the main timeline, absolute frames. */
const allLines = (tl: Timeline, audio: AudioData) =>
  tl.scenes.flatMap((s) =>
    s.lines.map((l) => ({
      from: s.from + l.from,
      speechEnd: s.from + l.from + Math.ceil(audio[l.id].speech * tl.fps),
      /** The room's echo included. */
      end: s.from + l.from + Math.ceil(audio[l.id].dur * tl.fps),
    })),
  );

/**
 * Splits the story into parts that each fit in a Short. Cuts only fall where
 * nobody speaks, and the parts are kept about the same length.
 */
export const splitShortParts = (
  tl: Timeline,
  audio: AudioData,
  /** Split into exactly this many parts instead of 20 s pieces. */
  partCount?: number,
): ShortPart[] => {
  const lines = allLines(tl, audio);
  /** A cut may not fall while someone speaks (nor just before or after). */
  const isQuiet = (f: number) =>
    lines.every((l) => f < l.from - 10 || f > l.speechEnd + 5);
  const total = tl.durationInFrames;
  if (partCount !== undefined) {
    // These cuts may also fall later than 20 s, so let every echo ring out.
    return splitEvenly(total, partCount, (f) =>
      lines.every((l) => f < l.from - 10 || f > l.end + 2),
    );
  }
  const room = SHORT_MAX - SHORT_TAIL;
  const count = Math.ceil(total / room);
  const parts: ShortPart[] = [];
  let start = 0;
  for (let n = 1; n <= count + 4; n++) {
    const last = total - start <= SHORT_MAX;
    if (last) {
      parts.push({
        n,
        from: start,
        to: total,
        durationInFrames: total - start,
      });
      break;
    }
    const left = Math.max(1, Math.ceil((total - start) / room));
    const target = start + Math.min(room, Math.round((total - start) / left));
    let best = -1;
    for (let f = start + 150; f <= start + room; f++) {
      if (
        isQuiet(f) &&
        (best < 0 || Math.abs(f - target) <= Math.abs(best - target))
      ) {
        best = f;
      }
    }
    if (best < 0) {
      throw new Error(`No quiet cut after frame ${start}`);
    }
    parts.push({
      n,
      from: start,
      to: best,
      durationInFrames: best - start + SHORT_TAIL,
    });
    start = best;
  }
  return parts;
};

/**
 * Cuts the story into `count` parts of about the same length, the frozen
 * tails counted, each cut at the quiet frame nearest its ideal place.
 */
const splitEvenly = (
  total: number,
  count: number,
  isQuiet: (f: number) => boolean,
): ShortPart[] => {
  const each = (total + (count - 1) * SHORT_TAIL) / count;
  const cuts = [0];
  for (let k = 1; k < count; k++) {
    const target = Math.round(k * each - (k - 1) * SHORT_TAIL - SHORT_TAIL);
    let best = -1;
    for (let f = cuts[k - 1] + 150; f < total - 150; f++) {
      if (
        isQuiet(f) &&
        (best < 0 || Math.abs(f - target) < Math.abs(best - target))
      ) {
        best = f;
      }
    }
    if (best < 0) {
      throw new Error(`No quiet cut for part ${k}`);
    }
    cuts.push(best);
  }
  cuts.push(total);
  return cuts.slice(1).map((to, i) => {
    const from = cuts[i];
    const last = i === count - 1;
    return {
      n: i + 1,
      from,
      to,
      durationInFrames: to - from + (last ? 0 : SHORT_TAIL),
    };
  });
};
