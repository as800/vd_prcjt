// Renders the three parts of the LangitKeempat Shorts (portrait, about a
// minute each) into out/langit-keempat/shorts/, with and without music.
//
// Usage: node scripts/render_langit_keempat_shorts.mjs [part ...]
import { readFileSync } from "node:fs";
import { computeTimeline } from "../src/DuaHakim/plan.ts";
import { splitShortParts } from "../src/DuaHakim/shorts.ts";
import { SCENES } from "../src/LangitKeempat/plan.ts";
import { renderShorts } from "./shorts_render.mjs";

const audio = JSON.parse(
  readFileSync(
    new URL("../src/LangitKeempat/audio-data.json", import.meta.url),
  ),
);
await renderShorts({
  id: "LangitKeempatShort",
  name: "LangitKeempat",
  dir: "langit-keempat",
  parts: splitShortParts(computeTimeline(audio, 30, SCENES), audio, 3),
});
