// Renders every part of the DuaHakim Shorts (portrait, max. 20 s each) into
// out/dua-hakim/shorts/, with and without music.
//
// Usage: node scripts/render_dua_hakim_shorts.mjs [part ...]
import { readFileSync } from "node:fs";
import { computeTimeline } from "../src/DuaHakim/plan.ts";
import { splitShortParts } from "../src/DuaHakim/shorts.ts";
import { renderShorts } from "./shorts_render.mjs";

const audio = JSON.parse(
  readFileSync(new URL("../src/DuaHakim/audio-data.json", import.meta.url)),
);
await renderShorts({
  id: "DuaHakimShort",
  name: "DuaHakim",
  dir: "dua-hakim",
  parts: splitShortParts(computeTimeline(audio, 30), audio),
});
