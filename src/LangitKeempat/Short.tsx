import React from "react";
import { splitShortParts } from "../DuaHakim/shorts";
import { ShortFrame, shortMetadata } from "../DuaHakim/ShortFrame";
import type { ShortProps } from "../DuaHakim/ShortFrame";
import { LangitKeempat } from "./LangitKeempat";
import { audioData, TIMELINE } from "./timeline";

/** Three parts of about a minute each. */
export const SHORT_PARTS = splitShortParts(TIMELINE, audioData, 3);

export const calculateLangitShortMetadata = shortMetadata(SHORT_PARTS);

const TITLE = {
  a: "Cahaya di",
  b: "Langit Keempat",
  colorA: "#4b3a7a",
  colorB: "#b0782a",
};

export const LangitKeempatShort: React.FC<ShortProps> = ({ part, musik }) => (
  <ShortFrame parts={SHORT_PARTS} part={part} title={TITLE}>
    <LangitKeempat musik={musik} />
  </ShortFrame>
);
