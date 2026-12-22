import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { noise, pop } from "./anim";
import { BookAudio, fadeOutAt } from "./BookAudio";
import { CurlPage, PAGE_W, rad, Shade, stripAngles } from "./curl";
import { PageText } from "./PageText";
import { FLOOR_H, FLOOR_W, PopCtx, type PopMode } from "./popup";
import { FADE_OUT, FPS, makeTimeline, type Pace, type Segment } from "./timeline";
import type { SceneProps, Sounds, TextBox, Timing } from "./types";

/*
 * A pop-up book lying flat on a table. The camera looks across it at a low angle and slowly moves
 * around it; the pictures are painted on the pages like a floor, and the animals, trees and
 * props stand up from it (see popup.tsx).
 */

/** How the camera sees the book: pitch 0 = straight from above, 90 = level with the table. */
export type Pose = {
  readonly pitch: number;
  readonly yaw: number;
  readonly zoom: number;
  /** The point of the page the camera looks at, and where that point is on the screen (y). */
  readonly fx: number;
  readonly fy: number;
  readonly sy: number;
};

/** A camera position for the portrait version, held from a word (or a moment) on. */
export type Shot = Pose & {
  /** "turn": while the page is turned onto; "page": when it has landed; or a word of the text. */
  readonly at: "turn" | "page" | number;
  readonly offset?: number;
};

/** The light in the room around the book. */
export type Room = {
  readonly wall: readonly [string, string];
  readonly table: string;
  /** Colour multiplied over everything (night), or none. */
  readonly dim?: string;
};

export type PopupPage = Sounds & {
  readonly id: string;
  /** Printed and read aloud word for word: keep it in sync with the book's audio script. */
  readonly text: string;
  /** Text labels pasted on the page; h is the height of the label. */
  readonly boxes: readonly (TextBox & { readonly h?: number })[];
  /** Painted on the paper, 1600 × 900. */
  readonly Ground: React.FC<SceneProps> | null;
  /** Standing cards. */
  readonly Pops: React.FC<SceneProps> | null;
  readonly from: Pose;
  readonly to: Pose;
  readonly room: Room;
  /** Portrait version (Shorts): the camera goes from shot to shot, following the action… */
  readonly shots: readonly Shot[];
  /** …and the text appears above the book, in pieces that start at these words. */
  readonly captions: readonly number[];
  /** Shaking of the whole book at a frame, in pixels. */
  readonly shake?: (f: number, cue: (word: number) => number) => number;
};

export type PopupDef = {
  readonly pages: readonly PopupPage[];
  readonly timings: Readonly<Record<string, Timing>>;
  readonly envelopes: Readonly<Record<string, readonly number[]>>;
  /** The printed cover, 800 × 900. */
  readonly Cover: React.FC<{ readonly f: number }>;
  readonly audioDir: string;
  readonly music: { readonly src: string; readonly name: string; readonly volume: number };
  readonly boardColor: string;
  readonly coverLabel: string;
  readonly titleColor: string;
  readonly titleAccent: string;
  readonly pace?: Partial<Pace>;
};

export const definePopupBook = (def: PopupDef) => ({ ...def, tl: makeTimeline(def) });
export type PopupBuku = ReturnType<typeof definePopupBook>;

const Ctx = createContext<PopupBuku | null>(null);
/** Portrait: the text is shown above the book instead of on the page. */
const TallCtx = createContext(false);
const useBook = () => {
  const book = useContext(Ctx);
  if (!book) throw new Error("A pop-up book part was drawn outside its provider.");
  return book;
};

const W = PAGE_W;
const H = FLOOR_H;
const BOARD = 16;
/** Thickness of the paper block and of the cover board; the table lies below both. */
const BLOCK = 30;
const COVER = 9;
const TABLE_Z = -(BLOCK + COVER) - 1;
const PERSPECTIVE = 2600;
/** The low angle squeezes the lines of text: they are printed taller to make up for it. */
const STRETCH = 1.24;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
  pitch: mix(a.pitch, b.pitch, t),
  yaw: mix(a.yaw, b.yaw, t),
  zoom: mix(a.zoom, b.zoom, t),
  fx: mix(a.fx, b.fx, t),
  fy: mix(a.fy, b.fy, t),
  sy: mix(a.sy, b.sy, t),
});

const poseAt = (book: PopupBuku, frame: number): Pose => {
  const { k, turn } = book.tl.stateAt(frame);
  const seg = book.tl.segments[k];
  const page = book.pages[k];
  if (k > 0 && turn < 1) {
    const pose = mixPose(book.pages[k - 1].to, page.from, Easing.inOut(Easing.cubic)(turn));
    // step back a little, so the raised page (and even more the cover) stays in the picture
    const away = Math.sin(Math.PI * turn) ** 2;
    return { ...pose, zoom: pose.zoom * (1 - (k === 1 ? 0.2 : 0.05) * away), sy: pose.sy + (k === 1 ? 60 : 0) * away };
  }
  const q = Math.max(0, Math.min(1, (frame - seg.settle) / (seg.leave - seg.settle)));
  return mixPose(page.from, page.to, Easing.inOut(Easing.sin)(q));
};

/** The shot at a frame, before smoothing. */
const shotAt = (book: PopupBuku, frame: number): Pose => {
  const { k } = book.tl.stateAt(Math.max(0, frame));
  const seg = book.tl.segments[k];
  const cue = book.tl.cueFor(seg);
  const { shots } = book.pages[k];
  let now = shots[0];
  for (const s of shots) {
    const at = s.at === "turn" ? 0 : s.at === "page" ? seg.settle - seg.show : cue(s.at);
    if (frame - seg.show >= at + (s.offset ?? 0)) now = s;
  }
  return now;
};

/** The portrait camera glides between shots: an average of the shots around this frame. */
const GLIDE = 17;
const tallPoseAt = (book: PopupBuku, frame: number): Pose => {
  let sum: Pose = { pitch: 0, yaw: 0, zoom: 0, fx: 0, fy: 0, sy: 0 };
  let total = 0;
  for (let j = -GLIDE; j <= GLIDE; j++) {
    const w = Math.cos((Math.PI * j) / (2 * GLIDE + 2)) ** 2;
    const s = shotAt(book, frame + j);
    sum = {
      pitch: sum.pitch + w * s.pitch,
      yaw: sum.yaw + w * s.yaw,
      zoom: sum.zoom + w * s.zoom,
      fx: sum.fx + w * s.fx,
      fy: sum.fy + w * s.fy,
      sy: sum.sy + w * s.sy,
    };
    total += w;
  }
  return {
    pitch: sum.pitch / total,
    yaw: sum.yaw / total,
    // breathing in and out a little, so a held shot is never frozen
    zoom: (sum.zoom / total) * (1 + 0.012 * noise(frame, 12)),
    fx: sum.fx / total + 8 * noise(frame, 15),
    fy: sum.fy / total,
    sy: sum.sy / total,
  };
};

const sceneProps = (book: PopupBuku, seg: Segment, frame: number): SceneProps => {
  const env = book.envelopes[book.pages[seg.index].id] ?? [];
  const narrOffset = seg.narr - seg.show;
  // softened over five frames: big jaws and arms follow the voice without snapping
  const voice = (lf: number) => {
    const i = Math.round(lf - narrOffset);
    return Math.min(1, [1, 2, 3, 2, 1].reduce((sum, w, j) => sum + (w / 8) * (env[i + j - 2] ?? 0), 0));
  };
  return { f: frame - seg.show, cue: book.tl.cueFor(seg), voice };
};

// ------------------------------------------------------------------ printed pages

const Texts: React.FC<{ readonly index: number; readonly frame: number }> = ({ index, frame }) => {
  const book = useBook();
  const page = book.pages[index];
  const t = (frame - book.tl.segments[index].narr) / FPS;
  if (useContext(TallCtx) && index > 0) return null;
  return (
    <>
      {page.boxes.map((box, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: box.x,
            top: box.y,
            width: box.w,
            height: box.h,
            transform: `scaleY(${index === 0 ? 1 : STRETCH})`,
            transformOrigin: "0 0",
          }}
        >
          {box.h ? (
            <div
              style={{
                position: "absolute",
                inset: "-16px -26px",
                borderRadius: "26px 34px 24px 36px",
                backgroundColor: "#fff9e8",
                border: "3px solid rgba(214,178,110,0.55)",
                boxShadow: "0 3px 8px rgba(60,40,10,0.22)",
              }}
            />
          ) : null}
          <PageText
            text={page.text}
            words={book.timings[page.id].words}
            box={{ ...box, x: 0, y: 0 }}
            t={t}
            titleColor={book.titleColor}
            titleAccent={book.titleAccent}
          />
        </div>
      ))}
    </>
  );
};

const paperOverlay: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  mixBlendMode: "multiply",
  opacity: 0.5,
  objectFit: "cover",
};

/** The left or right page of a spread: its painted floor, its text and the shade at the spine. */
const PageHalf: React.FC<{ readonly index: number; readonly side: "left" | "right"; readonly frame: number }> = ({
  index,
  side,
  frame,
}) => {
  const book = useBook();
  const Ground = book.pages[index].Ground;
  const props = sceneProps(book, book.tl.segments[index], frame);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: W,
        height: H,
        overflow: "hidden",
        backgroundColor: "#fbf6ea",
        borderRadius: side === "left" ? "6px 0 0 6px" : "0 6px 6px 0",
      }}
    >
      <div style={{ position: "absolute", top: 0, left: side === "right" ? -W : 0, width: FLOOR_W, height: H }}>
        {Ground ? <Ground {...props} /> : null}
        <Texts index={index} frame={frame} />
      </div>
      <Img src={staticFile("buku/kertas.png")} style={{ ...paperOverlay, objectPosition: side }} />
      <Shade
        css={
          side === "left"
            ? "linear-gradient(to left, rgba(60,40,20,0.42) 0px, rgba(60,40,20,0.13) 24px, rgba(0,0,0,0) 84px)"
            : "linear-gradient(to right, rgba(60,40,20,0.42) 0px, rgba(60,40,20,0.13) 24px, rgba(0,0,0,0) 84px)"
        }
      />
    </div>
  );
};

const CoverFace: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const book = useBook();
  const Cover = book.Cover;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        borderRadius: "4px 14px 14px 4px",
        overflow: "hidden",
        backgroundColor: book.boardColor,
        boxShadow: "inset 10px 0 14px rgba(0,0,0,0.25)",
      }}
    >
      <div style={{ position: "absolute", left: BOARD, top: BOARD, width: W - BOARD, height: H, borderRadius: 10, overflow: "hidden" }}>
        <PopCtx.Provider value={{ mode: "flat", f: frame, settle: 0, leave: 1e9 }}>
          <Cover f={frame} />
        </PopCtx.Provider>
        <Texts index={0} frame={frame} />
        <Img src={staticFile("buku/kertas.png")} style={paperOverlay} />
        <div style={{ position: "absolute", inset: 12, borderRadius: 12, border: "3px dashed rgba(255,255,255,0.7)" }} />
        <div
          style={{
            position: "absolute",
            right: 34,
            bottom: 30,
            fontFamily: "Andika",
            fontSize: 22,
            color: "#5b4a33",
            backgroundColor: "rgba(255,250,235,0.9)",
            padding: "4px 16px",
            borderRadius: 16,
          }}
        >
          {book.coverLabel}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 11, background: "rgba(0,0,0,0.18)" }} />
    </div>
  );
};

// ------------------------------------------------------------------ the book as a solid thing

const PAPER_LINES = "repeating-linear-gradient(to bottom, #f3ead6 0px, #f3ead6 3px, #d5c8ab 3px, #d5c8ab 4px)";
const PAPER_LINES_V = "repeating-linear-gradient(to right, #eadfc8 0px, #eadfc8 3px, #c9bb9c 3px, #c9bb9c 4px)";

/** Paper block and cover board under one page, with their front and outer edges. */
const Block: React.FC<{ readonly side: "left" | "right" }> = ({ side }) => {
  const { boardColor } = useBook();
  const x0 = side === "left" ? 0 : W;
  const outer = side === "left" ? 0 : FLOOR_W;
  const boardX = side === "left" ? -BOARD : W;
  return (
    <>
      {/* board: top face, front edge, outer edge */}
      <div
        style={{
          position: "absolute",
          left: boardX,
          top: -BOARD,
          width: W + BOARD,
          height: H + BOARD * 2,
          backgroundColor: boardColor,
          borderRadius: side === "left" ? "12px 0 0 12px" : "0 12px 12px 0",
          transform: `translateZ(${-BLOCK}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: boardX + (side === "left" ? 8 : 0),
          top: H + BOARD,
          width: W + BOARD - 8,
          height: COVER,
          backgroundColor: boardColor,
          backgroundImage: "linear-gradient(rgba(0,0,0,0.18), rgba(0,0,0,0.45))",
          transformOrigin: "50% 0",
          transform: `translateZ(${-BLOCK}px) rotateX(-90deg)`,
        }}
      />
      {/* paper: front edge, outer edge */}
      <div
        style={{
          position: "absolute",
          left: x0,
          top: H,
          width: W,
          height: BLOCK,
          background: PAPER_LINES,
          transformOrigin: "50% 0",
          transform: "rotateX(-90deg)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: outer,
          top: 0,
          width: BLOCK,
          height: H,
          background: PAPER_LINES_V,
          transformOrigin: "0 50%",
          transform: "rotateY(90deg)",
        }}
      />
    </>
  );
};

/** The cards of the open spread, in one of their two forms. */
const Pops: React.FC<{ readonly index: number; readonly frame: number; readonly mode: PopMode }> = ({ index, frame, mode }) => {
  const book = useBook();
  const seg = book.tl.segments[index];
  const Scene = book.pages[index].Pops;
  if (!Scene) return null;
  // the last spread stays up while the picture fades out
  const last = index === book.pages.length - 1;
  return (
    <PopCtx.Provider value={{ mode, f: frame - seg.show, settle: seg.settle - seg.show, leave: last ? 1e9 : seg.leave - seg.show }}>
      <Scene {...sceneProps(book, seg, frame)} />
    </PopCtx.Provider>
  );
};

const BookSolid: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const { tl, boardColor } = useBook();
  const { k, turn } = tl.stateAt(frame);
  const turning = k > 0 && turn < 1;
  const opening = k === 1 && turning;
  const closed = k === 0;
  const p = opening ? Easing.bezier(0.5, 0, 0.25, 1)(turn) : turn;
  const angles = turning && !opening ? stripAngles(turn) : [];
  const angle = opening ? 180 * p : angles.length ? angles.reduce((s, a) => s + a, 0) / angles.length : 0;
  const sin = Math.sin(rad(angle));
  const cos = Math.cos(rad(angle));
  const leftOpen = !closed && !opening;
  // the cover comes to rest on the table with a stack of paper on it, level with the right page
  const stack = opening ? BLOCK * Easing.inOut(Easing.quad)(p) : 0;
  const hinge = opening ? mix(COVER, -(BLOCK + COVER), p) : COVER;
  return (
    <>
      <Block side="right" />
      {leftOpen ? <Block side="left" /> : null}

      {leftOpen ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H }}>
          <PageHalf index={turning ? k - 1 : k} side="left" frame={frame} />
          {turning && angle > 90 ? (
            <Shade css={`linear-gradient(to left, rgba(0,0,0,${0.36 * sin}) 0px, rgba(0,0,0,0) ${Math.abs(cos) * W * 1.1 + 40}px)`} />
          ) : null}
        </div>
      ) : null}
      {closed ? null : (
        <div style={{ position: "absolute", left: W, top: 0, width: W, height: H }}>
          <PageHalf index={k} side="right" frame={frame} />
          {turning && angle < 90 ? (
            <Shade css={`linear-gradient(to right, rgba(0,0,0,${0.36 * sin}) 0px, rgba(0,0,0,0) ${cos * W * 1.1 + 40}px)`} />
          ) : null}
        </div>
      )}

      {/* shadows of the standing cards, lying on the paper */}
      {closed || opening ? null : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            clipPath: turning && angle < 90 ? `inset(0 0 0 ${W + cos * W}px)` : turning ? `inset(0 0 0 ${W + cos * W}px)` : undefined,
            transform: "translateZ(0.6px)",
          }}
        >
          <div style={{ position: "absolute", inset: 0, filter: "brightness(0) blur(5px)", opacity: 0.32 }}>
            <Pops index={k} frame={frame} mode="shadow" />
          </div>
        </div>
      )}

      {closed || opening ? (
        <div
          style={{
            position: "absolute",
            left: W,
            top: -BOARD,
            width: W + BOARD,
            height: H + BOARD * 2,
            transformOrigin: "left center",
            transformStyle: "preserve-3d",
            transform: `translateZ(${hinge}px) rotateY(${-angle}deg)`,
          }}
        >
          <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden" }}>
            <CoverFace frame={frame} />
            {opening ? <Shade css={`rgba(0,0,0,${0.3 * sin})`} /> : null}
          </div>
          {/* the cover board has thickness too */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: H + BOARD * 2,
              width: W + BOARD - 8,
              height: COVER - 1,
              backgroundColor: boardColor,
              backgroundImage: "linear-gradient(rgba(0,0,0,0.12), rgba(0,0,0,0.4))",
              transformOrigin: "50% 0",
              transform: "rotateX(-90deg)",
            }}
          />
          {opening ? (
            <>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backfaceVisibility: "hidden",
                  transform: `translateZ(${-(COVER - 1)}px) rotateY(180deg)`,
                  backgroundColor: boardColor,
                  borderRadius: "14px 4px 4px 14px",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: BOARD,
                  width: W,
                  height: H,
                  backfaceVisibility: "hidden",
                  transform: `translateZ(${-(COVER + stack)}px) rotateY(180deg)`,
                }}
              >
                <PageHalf index={1} side="left" frame={frame} />
                <Shade css={`rgba(0,0,0,${0.3 * sin})`} />
              </div>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: BOARD + H,
                  width: W,
                  height: stack,
                  background: PAPER_LINES,
                  transformOrigin: "50% 0",
                  transform: `translateZ(${-COVER}px) rotateX(-90deg)`,
                }}
              />
            </>
          ) : null}
        </div>
      ) : null}

      {turning && !opening ? (
        <CurlPage
          angles={angles}
          h={H}
          front={<PageHalf index={k - 1} side="right" frame={frame} />}
          back={<PageHalf index={k} side="left" frame={frame} />}
        />
      ) : null}

      {closed ? null : <Pops index={k} frame={frame} mode="stand" />}
    </>
  );
};

// ------------------------------------------------------------------ room and table

const Table: React.FC<{ readonly closed: number; readonly tall: boolean }> = ({ closed, tall }) => (
  <div
    style={{
      position: "absolute",
      left: -2200,
      top: -1500,
      width: 6000,
      height: 3500,
      transform: `translateZ(${TABLE_Z}px)`,
      maskImage: tall
        ? "linear-gradient(to bottom, transparent 4%, #000 32%)"
        : "radial-gradient(ellipse 48% 48% at 50% 56%, #000 45%, transparent 100%)",
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#9a6a43",
        backgroundImage: [
          "repeating-linear-gradient(to right, rgba(50,24,8,0) 0px, rgba(50,24,8,0) 318px, rgba(40,18,6,0.55) 320px, rgba(50,24,8,0) 324px)",
          "repeating-linear-gradient(to right, rgba(255,220,170,0.10) 0px, rgba(80,40,14,0.12) 70px, rgba(255,210,150,0.06) 130px, rgba(70,34,12,0.14) 210px, rgba(255,220,170,0.08) 320px)",
          "repeating-linear-gradient(to right, rgba(60,28,8,0.10) 0px, rgba(60,28,8,0) 9px, rgba(60,28,8,0.08) 17px, rgba(60,28,8,0) 29px)",
        ].join(", "),
      }}
    />
    {/* the book's own shadow on the wood */}
    <div
      style={{
        position: "absolute",
        left: 2200 + W * closed - 24,
        top: 1500 - 70,
        width: FLOOR_W - W * closed + 110,
        height: H + 110,
        borderRadius: 40,
        backgroundColor: "rgba(20,8,0,0.62)",
        filter: "blur(26px)",
      }}
    />
  </div>
);

const hexMix = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${Math.round(t * 100)}%, ${a})`;

const Wall: React.FC<{ readonly room: Room; readonly frame: number; readonly width: number }> = ({ room, frame, width }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${room.wall[0]}, ${room.wall[1]} 62%)` }}>
    {Array.from({ length: 13 }, (_, i) => {
      const x = (i * 377 + 90) % width;
      const y = 40 + ((i * 193) % 420);
      const r = 46 + ((i * 71) % 80);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x - r + 14 * noise(frame, i),
            top: y - r + 10 * noise(frame, i + 20),
            width: 2 * r,
            height: 2 * r,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(255,244,214,0.16) 0%, rgba(255,244,214,0.13) 82%, rgba(255,244,214,0) 100%)",
          }}
        />
      );
    })}
  </AbsoluteFill>
);

// ------------------------------------------------------------------ text above the book (portrait)

/** The piece of text being read, on a paper card above the book, clear of the buttons of Shorts. */
const Caption: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const book = useBook();
  const { k } = book.tl.stateAt(frame);
  const seg = book.tl.segments[k];
  const page = book.pages[k];
  const cue = book.tl.cueFor(seg);
  const f = frame - seg.show;
  const starts = page.captions.map((w, i) => (i === 0 ? seg.settle - seg.show + 4 : cue(w) - 7));
  const last = k === book.pages.length - 1;
  return (
    <>
      {starts.map((start, i) => {
        // each card floats away while the next one pops up; the last one goes before the page turns
        const next = starts[i + 1];
        const [a, b] = next !== undefined ? [next - 5, next + 2] : last ? [1e8, 1e9] : [seg.leave - seg.show - 9, seg.leave - seg.show - 1];
        const away = interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (f < start || away >= 1) return null;
        const title = last && next === undefined;
        const p = pop(f, start, 190, 17);
        return (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 232, height: 330, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div
              style={{
                padding: title ? 0 : "20px 44px 26px",
                borderRadius: "44px 52px 42px 56px",
                backgroundColor: title ? undefined : "#fff9e8",
                border: title ? undefined : "5px solid rgba(214,178,110,0.75)",
                boxShadow: title ? undefined : "0 14px 34px rgba(40,20,5,0.38)",
                opacity: Math.min(1, p * 1.6) * (1 - away),
                transform: `translateY(${(1 - p) * 34 - away * 40}px) scale(${0.86 + 0.14 * p}) rotate(${(i % 2 ? 0.7 : -0.7) + 0.4 * noise(frame, 5)}deg)`,
              }}
            >
              <PageText
                flow
                text={page.text}
                words={book.timings[page.id].words}
                box={{ x: 0, y: 0, w: title ? 900 : 800, from: page.captions[i], to: page.captions[i + 1] ?? book.timings[page.id].words.length, size: title ? 170 : 60, align: "center", title }}
                t={(frame - seg.narr) / FPS}
                titleColor="#ffd75e"
                titleAccent="#ffd75e"
              />
            </div>
          </div>
        );
      })}
    </>
  );
};

// ------------------------------------------------------------------ everything together

/**
 * An animated pop-up book on a table. Same reading, music and sounds as the upright PictureBook.
 * tall: the portrait version for Shorts, with its own camera and large text above the book.
 */
export const PopupBook: React.FC<{ readonly book: PopupBuku; readonly tall?: boolean }> = ({ book, tall = false }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const { tl, pages } = book;
  const { k, turn } = tl.stateAt(frame);
  const seg = tl.segments[k];
  const pose = tall ? tallPoseAt(book, frame) : poseAt(book, frame);
  const intro = interpolate(frame, [0, 26], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const shake = pages[k].shake?.(frame - seg.show, tl.cueFor(seg)) ?? 0;
  const jx = shake * Math.sin(frame * 2.1);
  const jy = shake * Math.cos(frame * 2.7);
  const pitch = pose.pitch + 0.8 * noise(frame, 3);
  const yaw = pose.yaw + 0.9 * noise(frame, 8);
  // while the cover is closed only the right half of the book is there
  const root = `translate(${width / 2 + jx}px, ${pose.sy + jy + (1 - intro) * 60}px) scale(${pose.zoom * (0.94 + 0.06 * intro)}) rotateX(${pitch}deg) rotateZ(${yaw}deg) translate(${-pose.fx}px, ${-pose.fy}px)`;
  const solid: React.CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
    width: FLOOR_W,
    height: H,
    transformOrigin: "0 0",
    transformStyle: "preserve-3d",
    transform: root,
  };
  const lens: React.CSSProperties = { perspective: PERSPECTIVE, perspectiveOrigin: tall ? "50% 52%" : "50% 45%" };
  const room = pages[k].room;
  const prev = pages[Math.max(0, k - 1)].room;
  const now: Room = {
    wall: [hexMix(prev.wall[0], room.wall[0], turn), hexMix(prev.wall[1], room.wall[1], turn)],
    table: hexMix(prev.table, room.table, turn),
  };
  const dim = hexMix(prev.dim ?? "#ffffff", room.dim ?? "#ffffff", turn);
  const closed = k === 0 ? 1 : k === 1 ? 1 - Easing.inOut(Easing.quad)(Math.min(1, turn * 1.1)) : 0;
  const view = (
      <AbsoluteFill style={{ backgroundColor: "#1b1a22", overflow: "hidden" }}>
        <Wall room={now} frame={frame} width={width} />
        <AbsoluteFill style={lens}>
          <div style={solid}>
            <Table closed={closed} tall={tall} />
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{ backgroundColor: now.table, mixBlendMode: "multiply" }} />
        <AbsoluteFill style={{ ...lens, opacity: intro }}>
          <div style={solid}>
            <BookSolid frame={frame} />
          </div>
        </AbsoluteFill>
        {room.dim || (turn < 1 && prev.dim) ? <AbsoluteFill style={{ backgroundColor: dim, mixBlendMode: "multiply" }} /> : null}
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 56%, rgba(0,0,0,0) 52%, rgba(12,8,16,0.5) 100%)" }} />
        {tall ? <Caption frame={frame} /> : null}
        <AbsoluteFill style={{ backgroundColor: "#000", opacity: fadeOutAt(frame, tl.total, FADE_OUT) }} />
        <BookAudio book={book} />
      </AbsoluteFill>
  );
  return (
    <Ctx.Provider value={book}>
      <TallCtx.Provider value={tall}>{view}</TallCtx.Provider>
    </Ctx.Provider>
  );
};
