import React, { createContext } from "react";
import { interpolate } from "remotion";
import { noise, pop } from "./anim";
import { PageText } from "./PageText";
import { FPS, type Timeline } from "./timeline";
import type { Timing } from "./types";

/*
 * The portrait version of a book (1080 × 1920, for Shorts): the camera goes from shot to shot,
 * following the action, and the text is shown large above the book instead of on its pages.
 */

/** True while a book is drawn in portrait. */
export const TallCtx = createContext(false);

/** When something starts on a page. */
export type Moment = {
  /** "turn": while the page is turned onto; "page": when it has landed; or a word of the text. */
  readonly at: "turn" | "page" | number;
  readonly offset?: number;
};

/** A piece of the page text: from this word to the next piece, or [from, to) two given words. */
export type Piece = number | readonly [number, number];

type ShotBook<S> = { readonly tl: Timeline; readonly pages: readonly { readonly shots?: readonly S[] }[] };

/** The shot at a frame, before smoothing. */
const shotAt = <S extends Moment>(book: ShotBook<S>, frame: number): S => {
  const { k } = book.tl.stateAt(Math.max(0, frame));
  const seg = book.tl.segments[k];
  const cue = book.tl.cueFor(seg);
  const shots = book.pages[k].shots;
  if (!shots?.length) throw new Error(`Page ${k} has no shots for the portrait version.`);
  let now = shots[0];
  for (const s of shots) {
    const at = s.at === "turn" ? 0 : s.at === "page" ? seg.settle - seg.show : cue(s.at);
    if (frame - seg.show >= at + (s.offset ?? 0)) now = s;
  }
  return now;
};

/** The camera glides between shots: each value is an average over the shots around this frame. */
export const glide = <S extends Moment>(book: ShotBook<S>, frame: number, reach = 17) => {
  const around = Array.from({ length: 2 * reach + 1 }, (_, i) => ({
    s: shotAt(book, frame + i - reach),
    w: Math.cos((Math.PI * (i - reach)) / (2 * reach + 2)) ** 2,
  }));
  const total = around.reduce((sum, a) => sum + a.w, 0);
  return (value: (shot: S) => number) => around.reduce((sum, a) => sum + a.w * value(a.s), 0) / total;
};

type CaptionBook = {
  readonly tl: Timeline;
  readonly timings: Readonly<Record<string, Timing>>;
  readonly pages: readonly { readonly id: string; readonly text: string; readonly captions?: readonly Piece[] }[];
};

/** The piece of text being read, on a paper card above the book, clear of the buttons of Shorts. */
export const Captions: React.FC<{ readonly book: CaptionBook; readonly frame: number }> = ({ book, frame }) => {
  const { k } = book.tl.stateAt(frame);
  const seg = book.tl.segments[k];
  const page = book.pages[k];
  const words = book.timings[page.id].words;
  const cue = book.tl.cueFor(seg);
  const f = frame - seg.show;
  const last = k === book.pages.length - 1;
  const pieces = page.captions ?? [];
  const first = (p: Piece) => (typeof p === "number" ? p : p[0]);
  const starts = pieces.map((p, i) => (i === 0 ? seg.settle - seg.show + 4 : cue(first(p)) - 7));
  return (
    <>
      {pieces.map((piece, i) => {
        // each card floats away while the next one pops up; the last one goes before the page turns
        const start = starts[i];
        const next = starts[i + 1];
        const [a, b] = next !== undefined ? [next - 5, next + 2] : last ? [1e8, 1e9] : [seg.leave - seg.show - 9, seg.leave - seg.show - 1];
        const away = interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (f < start || away >= 1) return null;
        const from = first(piece);
        const to = typeof piece === "number" ? (i + 1 < pieces.length ? first(pieces[i + 1]) : words.length) : piece[1];
        // "Tamat." alone at the very end is a title, without a card
        const title = last && next === undefined && to - from === 1;
        const p = pop(f, start, 190, 17);
        return (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 232, height: 330, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div
              style={{
                padding: title ? 0 : "20px 44px 26px",
                borderRadius: "44px 52px 42px 56px",
                backgroundColor: title ? undefined : "#fff9e8",
                border: title ? undefined : "5px solid rgba(214,178,110,0.75)",
                boxShadow: title ? undefined : "0 14px 34px rgba(40,20,5,0.38)",
                opacity: Math.min(1, p * 1.6) * (1 - away),
                transform: `translateY(${(1 - p) * 34 - away * 40}px) scale(${0.86 + 0.14 * p}) rotate(${(i % 2 ? 0.7 : -0.7) + 0.4 * noise(frame, 5)}deg)`,
              }}
            >
              <PageText
                flow
                text={page.text}
                words={words}
                box={{ x: 0, y: 0, w: title ? 900 : 800, from, to, size: title ? 170 : 60, align: "center", title }}
                t={(frame - seg.narr) / FPS}
                titleColor="#ffd75e"
                titleAccent="#ffd75e"
              />
            </div>
          </div>
        );
      })}
    </>
  );
};
