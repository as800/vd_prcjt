import type { BookDef, Timing } from "./types";

export const FPS = 30;

/** The rhythm of a book, in frames. */
export type Pace = {
  /** Turning one page, and opening the cover. */
  readonly turn: number;
  readonly open: number;
  /** Pause after a page lands before reading, and after reading before turning. */
  readonly lead: number;
  readonly tail: number;
  /** Before the title is read, after it, and after the last word of the book. */
  readonly coverLead: number;
  readonly coverTail: number;
  readonly endHold: number;
};

const PACE: Pace = { turn: 46, open: 52, lead: 12, tail: 36, coverLead: 26, coverTail: 24, endHold: 96 };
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
export const makeTimeline = ({
  pages,
  timings,
  pace,
}: {
  readonly pages: readonly { readonly id: string; readonly text: string }[];
  readonly timings: Readonly<Record<string, Timing>>;
  readonly pace?: Partial<Pace>;
}): Timeline => {
  const { turn, open, lead, tail, coverLead, coverTail, endHold } = { ...PACE, ...pace };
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
      const narr = coverLead;
      segments.push({ index, show: 0, settle: 0, narr, narrEnd: narr + dur, leave: narr + dur + coverTail });
      return;
    }
    const show = segments[index - 1].leave;
    const settle = show + (index === 1 ? open : turn);
    const narr = settle + lead;
    const narrEnd = narr + dur;
    const last = index === pages.length - 1;
    segments.push({ index, show, settle, narr, narrEnd, leave: narrEnd + (last ? endHold : tail) });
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
    return { k, turn: k === 0 ? 1 : Math.min(1, (frame - seg.show) / (seg.settle - seg.show)) };
  };

  return { segments, total: segments[segments.length - 1].leave, cueFor, stateAt };
};

/** A book ready to show: its definition and its timeline. */
export const defineBook = (def: BookDef) => ({ ...def, tl: makeTimeline(def) });
export type Buku = ReturnType<typeof defineBook>;
