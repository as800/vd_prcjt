import React from "react";
import { PopupBook } from "../buku/PopupBook";
import { GIGO_BOOK } from "./story";

/**
 * "Gigo Sakit Gigi": a pop-up book lying on a table. Timo the monkey, Nila the hippo and Gigo the
 * crocodile stand up out of its pages while the story is read aloud.
 */
export const BukuGigo: React.FC = () => <PopupBook book={GIGO_BOOK} />;

/** The same story in portrait (1080 × 1920), for Shorts. */
export const BukuGigoShorts: React.FC = () => <PopupBook book={GIGO_BOOK} tall />;

export const GIGO_FRAMES = GIGO_BOOK.tl.total;
