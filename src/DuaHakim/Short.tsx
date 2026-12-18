import React from "react";
import { DuaHakim } from "./DuaHakim";
import { splitShortParts } from "./shorts";
import { ShortFrame, shortMetadata } from "./ShortFrame";
import type { ShortProps } from "./ShortFrame";
import { audioData, TIMELINE } from "./timeline";

export const SHORT_PARTS = splitShortParts(TIMELINE, audioData);

export type DuaHakimShortProps = ShortProps;

export const calculateShortMetadata = shortMetadata(SHORT_PARTS);

const TITLE = {
  a: "Dua Hakim,",
  b: "Satu Kebijaksanaan",
  colorA: "#7a4a22",
  colorB: "#3f6f5a",
};

/** One part of the story as a portrait Short (max. 20 s). */
export const DuaHakimShort: React.FC<DuaHakimShortProps> = ({
  part,
  musik,
}) => (
  <ShortFrame parts={SHORT_PARTS} part={part} title={TITLE}>
    <DuaHakim musik={musik} />
  </ShortFrame>
);
