import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Backdrop, Book, BookCtx } from "./Book";
import { BookAudio, fadeOutAt } from "./BookAudio";
import { Captions, TallCtx } from "./shorts";
import { type Buku, FADE_OUT } from "./timeline";

/**
 * An animated picture book: the book opens, its pages turn, the pictures move, and a narrator
 * reads each page while the word being read is highlighted. Music, page-turn sounds,
 * each page's ambience and its cued sounds play along.
 * tall: the portrait version for Shorts, with its own camera and large text above the book.
 */
export const PictureBook: React.FC<{ readonly book: Buku; readonly tall?: boolean }> = ({ book, tall = false }) => {
  const frame = useCurrentFrame();
  return (
    <BookCtx.Provider value={book}>
      <TallCtx.Provider value={tall}>
        <Backdrop />
        <Book />
        {tall ? <Captions book={book} frame={frame} /> : null}
        <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeOutAt(frame, book.tl.total, FADE_OUT) }} />
        <BookAudio book={book} />
      </TallCtx.Provider>
    </BookCtx.Provider>
  );
};
