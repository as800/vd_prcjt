// Writes public/langit-keempat/timeline.json (for the music and ducking in
// make_audio_langit_keempat.py) and out/langit-keempat/LangitKeempat.srt.
//
// Usage: node scripts/export_langit_keempat_timeline.ts
import { SCENES } from "../src/LangitKeempat/plan.ts";
import { exportTimeline } from "./timeline_export.ts";

exportTimeline({
  src: "LangitKeempat",
  pub: "langit-keempat",
  srt: "out/langit-keempat/LangitKeempat.srt",
  scenes: SCENES,
  names: { idris: "Nabi Idris", malaikat: "Malaikat" },
});
