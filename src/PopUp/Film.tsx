import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AbsoluteFill,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { z } from "zod";
import { activate, ease, end, ramp, Timeline } from "./time";
import { Story, World } from "./world";

export const filmSchema = z.object({
  /** The full film, or the condensed cut for Shorts, Reels and TikTok. */
  versi: z.enum(["panjang", "short"]),
  /** Subtitles at the bottom of the picture. */
  teks: z.boolean(),
});

const fonts = () =>
  Promise.all([
    loadFont({ family: "Aref Ruqaa", url: staticFile("fonts/aref-ruqaa-latin-700-normal.woff2"), weight: "700" }),
    loadFont({ family: "Alegreya", url: staticFile("fonts/alegreya-latin-500-normal.woff2"), weight: "500" }),
    loadFont({ family: "Alegreya", url: staticFile("fonts/alegreya-latin-500-italic.woff2"), weight: "500", style: "italic" }),
    loadFont({ family: "Alegreya", url: staticFile("fonts/alegreya-latin-700-normal.woff2"), weight: "700" }),
    loadFont({ family: "Amiri", url: staticFile("fonts/amiri-arabic-400-normal.woff2") }),
  ]);

const Subtitle: React.FC<{ t: number; tl: Timeline; tall: boolean; speakers: Story["speakers"] }> = ({ t, tl, tall, speakers }) => {
  const c = tl.captions.find((q) => t >= q.start && t < q.end);
  if (!c) return null;
  const who = speakers[c.who];
  // A call in Arabic: the words themselves, and below them what they mean.
  const [text, meaning] = c.text.split("\n");
  const o = Math.min(ramp(t, c.start, c.start + 0.14), 1 - ramp(t, c.end - 0.12, c.end));
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: tall ? 430 : 54 }}>
      <div
        style={{
          opacity: o,
          fontFamily: "Alegreya, Amiri, serif",
          fontWeight: 500,
          fontStyle: who ? "italic" : "normal",
          fontSize: tall ? 64 : 50,
          lineHeight: tall ? 1.16 : 1.25,
          color: "#fff8e6",
          textAlign: "center",
          maxWidth: tall ? 860 : 1500,
          textWrap: "balance",
          textShadow: "0 2px 3px rgba(20,8,0,.95), 0 0 16px rgba(20,8,0,.85), 0 0 34px rgba(20,8,0,.6)",
        }}
      >
        {who ? (
          <div style={{ fontStyle: "normal", fontWeight: 700, fontSize: tall ? 40 : 32, color: who.color, marginBottom: tall ? 6 : 2 }}>
            {who.name}
          </div>
        ) : null}
        {meaning ? (
          <>
            <div lang="ar" dir="rtl" style={{ fontFamily: "Amiri, serif", fontStyle: "normal", fontSize: tall ? 84 : 72, lineHeight: 1.6, marginTop: 10, color: "#ffe9ae" }}>
              {text}
            </div>
            {meaning}
          </>
        ) : text}
      </div>
    </AbsoluteFill>
  );
};

/** One film: the story, drawn frame by frame, with its subtitles and sound. */
const Film: React.FC<z.infer<typeof filmSchema> & { story: Story }> = ({ story, versi, teks }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Menyiapkan buku", { timeoutInMilliseconds: 240000 }));
  const canvas = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const t = frame / fps;
  const tl = story.timelines[versi];
  const tall = height > width;
  activate(tl);

  useEffect(() => {
    fonts()
      .then(() => {
        const ratio = Math.min(1, window.devicePixelRatio || 1);
        setWorld(new World(canvas.current as HTMLCanvasElement, width, height, ratio, story, versi));
      })
      .catch((e) => cancelRender(e));
  }, [width, height, story, versi, cancelRender]);

  useLayoutEffect(() => {
    if (!world) return;
    world.render(t);
    continueRender(handle);
  }, [world, t, handle, continueRender]);

  const black = Math.max(
    1 - ease(t, 0.1, 1.6),
    ease(t, end("ayat") + 0.6, tl.duration - 0.7),
  );
  const edge = story.edge?.(t) ?? 0.5;
  return (
    <AbsoluteFill style={{ backgroundColor: "#120b0a" }}>
      <canvas ref={canvas} width={width} height={height} style={{ width: "100%", height: "100%" }} />
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 78% 82% at 50% 48%, rgba(0,0,0,0) 55%, rgba(10,4,6,${edge}) 100%)`,
        }}
      />
      {teks ? (
        <>
          <AbsoluteFill style={{ background: tall ? "linear-gradient(to top, rgba(12,5,3,.6), rgba(12,5,3,.42) 24%, rgba(12,5,3,0) 42%)" : "linear-gradient(to top, rgba(12,5,3,.55), rgba(12,5,3,0) 24%)" }} />
          <Subtitle t={t} tl={tl} tall={tall} speakers={story.speakers} />
        </>
      ) : null}
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: black }} />
      <Audio name="Suara, musik, efek" src={staticFile(`${story.id}/${versi === "short" ? "audio-short" : "audio"}.mp3`)} />
    </AbsoluteFill>
  );
};

export const popUpFilm = (story: Story): React.FC<z.infer<typeof filmSchema>> =>
  function PopUpFilm(props) {
    return <Film story={story} {...props} />;
  };
