import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Backdrop, Book, BookCtx } from "./Book";
import { BookAudio, fadeOutAt } from "./BookAudio";
import { type Buku, FADE_OUT } from "./timeline";

/**
 * An animated picture book: the book opens, its pages turn, the pictures move, and a narrator
 * reads each page while the word being read is highlighted. Music, page-turn sounds,
 * each page's ambience and its cued sounds play along.
 */
export const PictureBook: React.FC<{ readonly book: Buku }> = ({ book }) => {
  const frame = useCurrentFrame();
  return (
    <BookCtx.Provider value={book}>
      <AbsoluteFill>
        <Backdrop />
        <Book />
        <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeOutAt(frame, book.tl.total, FADE_OUT) }} />
        <BookAudio book={book} />
      </AbsoluteFill>
    </BookCtx.Provider>
  );
};
