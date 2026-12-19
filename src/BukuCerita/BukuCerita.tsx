import React from "react";
import { PictureBook } from "../buku/PictureBook";
import { KUKU } from "./story";

/**
 * "Kuku dan Layang-Layang Daun": an animated picture book about a slow little turtle
 * who builds a kite from leaves.
 */
export const BukuCerita: React.FC = () => <PictureBook book={KUKU} />;

export const BUKU_FRAMES = KUKU.tl.total;
