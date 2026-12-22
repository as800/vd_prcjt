import React from "react";
import { Audio } from "@remotion/media";
import { interpolate, staticFile } from "remotion";
import type { Timeline } from "./timeline";
import type { Sounds } from "./types";

/** Everything you hear in a book: music, page turns, narration, ambience and cued sounds. */
export const BookAudio: React.FC<{
  readonly book: {
    readonly pages: readonly (Sounds & { readonly id: string })[];
    readonly tl: Timeline;
    readonly audioDir: string;
    readonly music: { readonly src: string; readonly name: string; readonly volume: number };
  };
}> = ({ book }) => {
  const { tl } = book;
  const total = tl.total;
  const audio = (name: string) => staticFile(`${book.audioDir}/${name}.mp3`);
  return (
    <>
      <Audio
        name={book.music.name}
        src={audio(book.music.src)}
        durationInFrames={total}
        volume={(f) =>
          interpolate(f, [0, 40, total - 70, total], [0, book.music.volume, book.music.volume, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />

      {tl.segments.map((seg) => {
        const page = book.pages[seg.index];
        const cue = tl.cueFor(seg);
        const length = seg.leave - seg.show;
        return (
          <React.Fragment key={page.id}>
            {seg.index > 0 ? (
              <Audio
                name={`Balik halaman ${page.id}`}
                from={seg.show}
                src={audio(seg.index === 1 ? "sfx_buka" : "sfx_flip")}
                volume={0.85}
              />
            ) : null}
            <Audio name={`Narasi ${page.id}`} from={seg.narr} src={audio(`narasi_${page.id}`)} />
            {page.ambience ? (
              <Audio
                name={`Suasana ${page.id}`}
                from={seg.show}
                durationInFrames={length + 20}
                src={audio(page.ambience.src)}
                loop
                volume={(f) =>
                  interpolate(f, [0, 24, length - 10, length + 20], [0, 1, 1, 0], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }) * (page.ambience?.volume ?? 0)
                }
              />
            ) : null}
            {(page.sounds ?? []).map((s, i) => (
              <Audio
                key={i}
                name={`${s.src} ${page.id}`}
                from={seg.show + (s.at === "page" ? seg.settle - seg.show : cue(s.at)) + (s.offset ?? 0)}
                src={audio(s.src)}
                volume={s.volume ?? 1}
              />
            ))}
          </React.Fragment>
        );
      })}
    </>
  );
};

/** The picture goes black over the last frames. */
export const fadeOutAt = (frame: number, total: number, length: number) =>
  interpolate(frame, [total - length, total - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
