// Shared by the export_*_timeline.ts scripts: writes a film's timeline.json (for
// the music and its ducking in the Python audio scripts) and its .srt subtitles,
// both from the same scene plan the video uses.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeTimeline,
  type AudioData,
  type ScenePlan,
} from "../src/DuaHakim/plan.ts";

export const exportTimeline = (opts: {
  /** Folder in src/ with audio-data.json, e.g. "DuaHakim". */
  readonly src: string;
  /** Folder in public/ for timeline.json, e.g. "dua-hakim". */
  readonly pub: string;
  /** Subtitle file, relative to the project root. */
  readonly srt: string;
  readonly scenes?: readonly ScenePlan[];
  /** Speaker labels in the subtitles. */
  readonly names: Record<string, string>;
}) => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const fps = 30;
  const audio: AudioData = JSON.parse(
    readFileSync(join(root, "src", opts.src, "audio-data.json"), "utf8"),
  );
  const tl = computeTimeline(audio, fps, opts.scenes);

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
    join(root, "public", opts.pub, "timeline.json"),
    JSON.stringify({ duration, marks, lines }, null, 1),
  );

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
    const name = opts.names[data.who];
    data.segs.forEach((seg, i) => {
      n += 1;
      const label = name && i === 0 ? `${name}: ` : "";
      srt.push(
        `${n}\n${stamp(l.start + seg.t0)} --> ${stamp(l.start + seg.t1)}\n${label}${seg.text}\n`,
      );
    });
  }
  mkdirSync(dirname(join(root, opts.srt)), { recursive: true });
  writeFileSync(join(root, opts.srt), srt.join("\n"));
  console.log(
    `duration ${duration.toFixed(1)} s (${tl.durationInFrames} frames), ${tl.scenes.length} scenes, ${n} subtitles`,
  );
  for (const s of tl.scenes) {
    console.log(
      `  ${s.id.padEnd(10)} from ${(s.from / fps).toFixed(1).padStart(6)} s  length ${(s.durationInFrames / fps).toFixed(1)} s`,
    );
  }
};
