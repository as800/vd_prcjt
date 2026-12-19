import React from "react";
import { PictureBook } from "../buku/PictureBook";
import { PENGUIN } from "./story";

/**
 * "Penguin di Padang Pasir": an animated picture book for small children about Piko, a little
 * penguin who drifts to a desert beach, and Bara, the kind camel who becomes his friend.
 */
export const BukuPenguin: React.FC = () => <PictureBook book={PENGUIN} />;

export const PENGUIN_FRAMES = PENGUIN.tl.total;
