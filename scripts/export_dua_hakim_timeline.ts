// Writes public/dua-hakim/timeline.json (for the music and ducking in
// make_audio_dua_hakim.py) and out/dua-hakim/DuaHakim.srt (subtitles for YouTube),
// both computed from the same scene plan the video uses.
//
// Usage: node scripts/export_dua_hakim_timeline.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { computeTimeline, type AudioData } from "../src/DuaHakim/plan.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fps = 30;
const audio: AudioData = JSON.parse(
  readFileSync(join(root, "src/DuaHakim/audio-data.json"), "utf8"),
);
const tl = computeTimeline(audio, fps);

const marks: Record<string, number> = {};
const lines: { id: string; start: number; dur: number }[] = [];
for (const s of tl.scenes) {
  marks[s.id] = s.from / fps;
  for (const [k, v] of Object.entries(s.marks)) {
    marks[`${s.id}:${k}`] = (s.from + v) / fps;
  }
  for (const l of s.lines) {
    lines.push({
      id: l.id,
      start: (s.from + l.from) / fps,
      dur: audio[l.id].speech,
    });
  }
}
const duration = tl.durationInFrames / fps;
writeFileSync(
  join(root, "public/dua-hakim/timeline.json"),
  JSON.stringify({ duration, marks, lines }, null, 1),
);

const NAMES: Record<string, string> = {
  dawud: "Nabi Dawud",
  sulaiman: "Nabi Sulaiman",
  hamid: "Pak Hamid",
  yusuf: "Pak Yusuf",
};
const stamp = (sec: number) => {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
};
let n = 0;
const srt: string[] = [];
for (const l of lines) {
  const data = audio[l.id];
  const name = NAMES[data.who];
  data.segs.forEach((seg, i) => {
    n += 1;
    const label = name && i === 0 ? `${name}: ` : "";
    srt.push(
      `${n}\n${stamp(l.start + seg.t0)} --> ${stamp(l.start + seg.t1)}\n${label}${seg.text}\n`,
    );
  });
}
mkdirSync(join(root, "out/dua-hakim"), { recursive: true });
writeFileSync(join(root, "out/dua-hakim/DuaHakim.srt"), srt.join("\n"));
console.log(
  `duration ${duration.toFixed(1)} s (${tl.durationInFrames} frames), ${tl.scenes.length} scenes, ${n} subtitles`,
);
for (const s of tl.scenes) {
  console.log(
    `  ${s.id.padEnd(10)} from ${(s.from / fps).toFixed(1).padStart(6)} s  length ${(s.durationInFrames / fps).toFixed(1)} s`,
  );
}
