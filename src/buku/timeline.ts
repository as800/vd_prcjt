import type { BookDef } from "./types";

export const FPS = 30;
/** Frames for turning one page, and for opening the cover. */
export const TURN = 46;
export const OPEN = 52;
/** Pause after a page lands before reading, and after reading before turning. */
const LEAD = 12;
const TAIL = 36;
const COVER_LEAD = 26;
const END_HOLD = 96;
export const FADE_OUT = 36;

const toFrames = (s: number) => Math.round(s * FPS);

export type Segment = {
  readonly index: number;
  /** First frame the page is seen: the start of the turn onto it (0 for the cover). */
  readonly show: number;
  /** The turn has finished; the page lies open. */
  readonly settle: number;
  /** Narration starts / ends. */
  readonly narr: number;
  readonly narrEnd: number;
  /** The next page starts turning (end of this one). */
  readonly leave: number;
};

export type Timeline = {
  readonly segments: readonly Segment[];
  readonly total: number;
  /** Frame (relative to the segment's `show`) at which the narrator starts word i. */
  readonly cueFor: (seg: Segment) => (word: number) => number;
  /** Which page is showing at a frame, and how far a page turn onto it has got (1 = done). */
  readonly stateAt: (frame: number) => { readonly k: number; readonly turn: number };
};

/** Lays the pages out in time from the narration lengths. */
export const makeTimeline = ({ pages, timings }: Pick<BookDef, "pages" | "timings">): Timeline => {
  // The narration is generated from the same text: catch any drift early.
  for (const p of pages) {
    const n = p.text.split(/\s+/).length;
    const m = timings[p.id]?.words.length;
    if (n !== m) {
      throw new Error(`Page ${p.id}: ${n} printed words but ${m} timed words. Re-run the audio script.`);
    }
  }

  const segments: Segment[] = [];
  pages.forEach((p, index) => {
    const dur = toFrames(timings[p.id].duration);
    if (index === 0) {
      const narr = COVER_LEAD;
      segments.push({ index, show: 0, settle: 0, narr, narrEnd: narr + dur, leave: narr + dur + 24 });
      return;
    }
    const show = segments[index - 1].leave;
    const settle = show + (index === 1 ? OPEN : TURN);
    const narr = settle + LEAD;
    const narrEnd = narr + dur;
    const last = index === pages.length - 1;
    segments.push({ index, show, settle, narr, narrEnd, leave: narrEnd + (last ? END_HOLD : TAIL) });
  });

  const cueFor = (seg: Segment) => (word: number) => {
    const words = timings[pages[seg.index].id].words;
    const w = words[Math.max(0, Math.min(words.length - 1, word))];
    return seg.narr - seg.show + toFrames(w[0]);
  };

  const stateAt = (frame: number) => {
    let k = 0;
    for (let i = 0; i < segments.length; i++) {
      if (frame >= segments[i].show) k = i;
    }
    const seg = segments[k];
    const turn = k === 0 ? 1 : Math.min(1, (frame - seg.show) / (seg.settle - seg.show));
    return { k, turn };
  };

  return { segments, total: segments[segments.length - 1].leave, cueFor, stateAt };
};

/** A book ready to show: its definition and its timeline. */
export const defineBook = (def: BookDef) => ({ ...def, tl: makeTimeline(def) });
export type Buku = ReturnType<typeof defineBook>;
