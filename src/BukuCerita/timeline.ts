import timings from "./timings.json";
import { PAGES } from "./story";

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

const build = (): Segment[] => {
  const out: Segment[] = [];
  PAGES.forEach((p, index) => {
    const dur = toFrames(timings[p.id].duration);
    if (index === 0) {
      const narr = COVER_LEAD;
      out.push({ index, show: 0, settle: 0, narr, narrEnd: narr + dur, leave: narr + dur + 24 });
      return;
    }
    const show = out[index - 1].leave;
    const settle = show + (index === 1 ? OPEN : TURN);
    const narr = settle + LEAD;
    const narrEnd = narr + dur;
    const last = index === PAGES.length - 1;
    out.push({ index, show, settle, narr, narrEnd, leave: narrEnd + (last ? END_HOLD : TAIL) });
  });
  return out;
};

export const SEGMENTS = build();
export const TOTAL_FRAMES = SEGMENTS[SEGMENTS.length - 1].leave;

/** Frame (relative to the segment's `show`) at which the narrator starts word i. */
export const cueFor = (seg: Segment) => (word: number) => {
  const words = timings[PAGES[seg.index].id].words;
  const w = words[Math.max(0, Math.min(words.length - 1, word))];
  return seg.narr - seg.show + toFrames(w[0]);
};

/** Which page is showing at a frame, and how far a page turn onto it has got (1 = done). */
export const stateAt = (frame: number) => {
  let k = 0;
  for (let i = 0; i < SEGMENTS.length; i++) {
    if (frame >= SEGMENTS[i].show) k = i;
  }
  const seg = SEGMENTS[k];
  const turn = k === 0 ? 1 : Math.min(1, (frame - seg.show) / (seg.settle - seg.show));
  return { k, turn };
};
