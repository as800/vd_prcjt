// Renders every part of the DuaHakim Shorts (portrait, max. 20 s each) into
// out/dua-hakim/shorts/, twice: with music and without. The video is rendered
// once per part without music; the music version mixes the score back in with
// ffmpeg (at the composition's level, 0.5) so the two never drift apart.
// Both are normalized to -14 LUFS.
//
// Usage: node scripts/render_dua_hakim_shorts.mjs [part ...]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { computeTimeline } from "../src/DuaHakim/plan.ts";
import { splitShortParts } from "../src/DuaHakim/shorts.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fps = 30;
const audio = JSON.parse(
  readFileSync(join(root, "src/DuaHakim/audio-data.json"), "utf8"),
);
const parts = splitShortParts(computeTimeline(audio, fps), audio);
const only = process.argv.slice(2).map(Number);
const todo = only.length ? parts.filter((p) => only.includes(p.n)) : parts;

const outDir = join(root, "out/dua-hakim/shorts");
mkdirSync(outDir, { recursive: true });
const browserExecutable = process.env.REMOTION_BROWSER ?? undefined;

const ffmpeg = (args) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-y", ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.status !== 0) {
    throw new Error(r.stderr.slice(-2000));
  }
  return r.stderr;
};

/** Two-pass loudnorm of `filter`'s output to -14 LUFS, video copied. */
const finish = (video, inputs, filter, out) => {
  const target = "I=-14:TP=-1.5:LRA=11";
  const probe = ffmpeg([
    ...inputs,
    "-filter_complex",
    `${filter},loudnorm=${target}:print_format=json[a]`,
    "-map",
    "[a]",
    "-f",
    "null",
    "-",
  ]);
  const m = JSON.parse(probe.slice(probe.lastIndexOf("{")));
  const measured =
    `measured_I=${m.input_i}:measured_TP=${m.input_tp}:` +
    `measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:` +
    `offset=${m.target_offset}:linear=true`;
  ffmpeg([
    ...inputs,
    "-filter_complex",
    `${filter},loudnorm=${target}:${measured},aresample=48000[a]`,
    "-map",
    `${video}:v`,
    "-map",
    "[a]",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    out,
  ]);
};

const serveUrl = await bundle({
  entryPoint: join(root, "src/index.ts"),
  publicDir: join(root, "public"),
});

for (const p of todo) {
  const nn = String(p.n).padStart(2, "0");
  const raw = join(outDir, `raw-${nn}.mp4`);
  const inputProps = { part: p.n, musik: false };
  const composition = await selectComposition({
    serveUrl,
    id: "DuaHakimShort",
    inputProps,
    browserExecutable,
  });
  const t0 = Date.now();
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: "h264",
    crf: 20,
    jpegQuality: 92,
    concurrency: 4,
    browserExecutable,
    outputLocation: raw,
  });
  const secs = p.durationInFrames / fps;
  const fadeIn = p.n === 1 ? "" : "afade=t=in:d=0.2,";
  const fadeOut = `afade=t=out:st=${(secs - 0.9).toFixed(3)}:d=0.9`;
  finish(
    0,
    ["-i", raw],
    `[0:a]${fadeIn}${fadeOut}`,
    join(outDir, `DuaHakim-short-${nn}-tanpa-musik.mp4`),
  );
  finish(
    0,
    [
      "-i",
      raw,
      "-ss",
      (p.from / fps).toFixed(3),
      "-t",
      secs.toFixed(3),
      "-i",
      join(root, "public/dua-hakim/musik.mp3"),
    ],
    `[1:a]volume=0.5,apad[m];[0:a][m]amix=inputs=2:duration=first:normalize=0,` +
      `${fadeIn}${fadeOut}`,
    join(outDir, `DuaHakim-short-${nn}.mp4`),
  );
  rmSync(raw);
  console.log(
    `part ${nn}: ${secs.toFixed(1)} s, rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`,
  );
}
