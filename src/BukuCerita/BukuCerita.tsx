import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Backdrop, Book } from "./Book";
import { PAGES } from "./story";
import { cueFor, FADE_OUT, SEGMENTS, TOTAL_FRAMES } from "./timeline";

const audio = (name: string) => staticFile(`buku/audio/${name}.mp3`);

const FadeOut: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        opacity: interpolate(frame, [TOTAL_FRAMES - FADE_OUT, TOTAL_FRAMES - 1], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    />
  );
};

/**
 * "Kuku dan Layang-Layang Daun": an animated picture book.
 * The book opens, its pages turn, the pictures move, and a narrator reads each page
 * while the word being read is highlighted.
 */
export const BukuCerita: React.FC = () => {
  return (
    <AbsoluteFill>
      <Backdrop />
      <Book />
      <FadeOut />

      <Audio
        name="Musik kalimba"
        src={audio("musik_kalimba")}
        durationInFrames={TOTAL_FRAMES}
        volume={(f) =>
          interpolate(f, [0, 40, TOTAL_FRAMES - 70, TOTAL_FRAMES], [0, 0.17, 0.17, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />

      {SEGMENTS.map((seg) => {
        const page = PAGES[seg.index];
        const cue = cueFor(seg);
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
                from={
                  seg.show +
                  (s.at === "page" ? seg.settle - seg.show : cue(s.at)) +
                  (s.offset ?? 0)
                }
                src={audio(s.src)}
                volume={s.volume ?? 1}
              />
            ))}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
