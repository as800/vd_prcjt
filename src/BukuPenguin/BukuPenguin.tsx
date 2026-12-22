import React from "react";
import { PictureBook } from "../buku/PictureBook";
import { PENGUIN } from "./story";

/**
 * "Penguin di Padang Pasir": an animated picture book for small children about Piko, a little
 * penguin who drifts to a desert beach, and Bara, the kind camel who becomes his friend.
 */
export const BukuPenguin: React.FC = () => <PictureBook book={PENGUIN} />;

/** The same story in portrait (1080 × 1920), for Shorts. */
export const BukuPenguinShorts: React.FC = () => <PictureBook book={PENGUIN} tall />;

export const PENGUIN_FRAMES = PENGUIN.tl.total;
