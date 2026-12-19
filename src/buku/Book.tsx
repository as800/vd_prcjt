import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CameraCtx } from "./camera";
import { SPREAD_H, SPREAD_W } from "./kit";
import { PageText } from "./PageText";
import { type Buku, FPS } from "./timeline";

export const W = SPREAD_W / 2;
export const H = SPREAD_H;
const BOARD = 14;
const BOOK_LEFT = (1920 - SPREAD_W) / 2;
const BOOK_TOP = (1080 - SPREAD_H) / 2 + 6;
/** A turning page is drawn as vertical strips hinged together, so it can curl. */
const STRIPS = 10;
const SW = W / STRIPS;

/** The book being shown: its pages, timings and look. */
export const BookCtx = createContext<Buku | null>(null);

const useBook = () => {
  const book = useContext(BookCtx);
  if (!book) throw new Error("A picture book part was drawn outside <BookCtx.Provider>.");
  return book;
};

// ------------------------------------------------------------------ page content

/** The full illustration of a spread (or the cover) with its text, at a given frame. */
const SpreadContent: React.FC<{
  readonly index: number;
  readonly frame: number;
  readonly withText?: boolean;
}> = ({ index, frame, withText = true }) => {
  const book = useBook();
  const seg = book.tl.segments[index];
  const page = book.pages[index];
  const f = frame - seg.show;
  const t = (frame - seg.narr) / FPS;
  const Scene = page.Scene;
  const Cover = book.Cover;
  const env = book.envelopes[page.id] ?? [];
  const narrOffset = seg.narr - seg.show;
  const voice = (lf: number) => env[Math.round(lf - narrOffset)] ?? 0;
  const q = Easing.inOut(Easing.sin)(
    Math.max(0, Math.min(1, (frame - seg.show) / (seg.leave - seg.show))),
  );
  return (
    <>
      <CameraCtx.Provider value={{ q, fx: page.focus.x, fy: page.focus.y }}>
        {Scene ? <Scene f={f} cue={book.tl.cueFor(seg)} voice={voice} /> : <Cover f={f} />}
      </CameraCtx.Provider>
      {withText
        ? page.boxes.map((box, i) => (
            <PageText
              key={i}
              text={page.text}
              words={book.timings[page.id].words}
              box={box}
              t={t}
              titleColor={book.titleColor}
              titleAccent={book.titleAccent}
            />
          ))
        : null}
    </>
  );
};

const paperOverlay: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  mixBlendMode: "multiply",
  opacity: 0.55,
  pointerEvents: "none",
};

/** One printed page: the left or right half of a spread, with paper grain and gutter shade. */
const PageHalf: React.FC<{
  readonly index: number;
  readonly side: "left" | "right";
  readonly frame: number;
}> = ({ index, side, frame }) => (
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
    <div style={{ position: "absolute", top: 0, left: side === "right" ? -W : 0, width: SPREAD_W, height: SPREAD_H }}>
      <SpreadContent index={index} frame={frame} />
    </div>
    <Img src={staticFile("buku/kertas.png")} style={{ ...paperOverlay, objectFit: "cover", objectPosition: side }} />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          side === "left"
            ? "linear-gradient(to left, rgba(70,45,20,0.34) 0px, rgba(70,45,20,0.12) 26px, rgba(0,0,0,0) 90px), linear-gradient(to right, rgba(255,255,255,0.18), rgba(255,255,255,0) 40px)"
            : "linear-gradient(to right, rgba(70,45,20,0.34) 0px, rgba(70,45,20,0.12) 26px, rgba(0,0,0,0) 90px), linear-gradient(to left, rgba(0,0,0,0.08), rgba(0,0,0,0) 40px)",
      }}
    />
  </div>
);

/** The printed hardcover: cover art on a board slightly larger than the pages. */
const CoverFace: React.FC<{ readonly frame: number }> = ({ frame }) => {
  const book = useBook();
  return (
  <div
    style={{
      position: "absolute",
      inset: 0,
      borderRadius: "4px 12px 12px 4px",
      overflow: "hidden",
      backgroundColor: book.boardColor,
      boxShadow: "inset 10px 0 14px rgba(0,0,0,0.25)",
    }}
  >
    <div style={{ position: "absolute", left: BOARD - 2, top: BOARD - 4, width: W, height: H }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 8, overflow: "hidden" }}>
        <SpreadContent index={0} frame={frame} />
        <Img src={staticFile("buku/kertas.png")} style={{ ...paperOverlay, objectFit: "cover" }} />
      </div>
      <div style={{ position: "absolute", inset: 10, borderRadius: 10, border: "3px dashed rgba(255,255,255,0.65)" }} />
    </div>
    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 10, background: "rgba(0,0,0,0.18)" }} />
    <div
      style={{
        position: "absolute",
        right: 34,
        bottom: 30,
        fontFamily: "Andika",
        fontSize: 20,
        color: "#5b4a33",
        backgroundColor: "rgba(255,250,235,0.85)",
        padding: "4px 14px",
        borderRadius: 14,
      }}
    >
      {book.coverLabel}
    </div>
  </div>
  );
};

// ------------------------------------------------------------------ book parts

const Board: React.FC<{ readonly side: "left" | "right" }> = ({ side }) => {
  const { boardColor } = useBook();
  return (
    <div
      style={{
        position: "absolute",
        left: side === "right" ? W : -BOARD,
        top: -BOARD,
        width: W + BOARD,
        height: H + BOARD * 2 + 8,
        backgroundColor: boardColor,
        borderRadius: side === "right" ? "0 12px 12px 0" : "12px 0 0 12px",
        boxShadow: "inset 0 -8px 0 rgba(0,0,0,0.25)",
      }}
    />
  );
};

/** Edges of the stacked pages, peeking out under the top page. */
const PageBlock: React.FC<{ readonly side: "left" | "right" }> = ({ side }) => (
  <div
    style={{
      position: "absolute",
      left: side === "right" ? W : 2,
      top: 5,
      width: W - 2,
      height: H + 4,
      borderRadius: side === "right" ? "0 6px 6px 0" : "6px 0 0 6px",
      background: "repeating-linear-gradient(to bottom, #efe5cf 0px, #efe5cf 2px, #d8ccb2 2px, #d8ccb2 3px)",
    }}
  />
);

const Shade: React.FC<{ readonly css: string }> = ({ css }) => (
  <div style={{ position: "absolute", inset: 0, background: css, pointerEvents: "none" }} />
);

const face: React.CSSProperties = {
  position: "absolute",
  top: 0,
  left: 0,
  height: H,
  width: SW + 1.5,
  overflow: "hidden",
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Angle of each strip while a page turns (0 = lying right, 180 = lying left).
 * The free edge leads and the part near the spine follows, so the paper bends.
 */
const stripAngles = (turn: number) =>
  Array.from({ length: STRIPS }, (_, i) => {
    const s = (i + 0.5) / STRIPS;
    const lag = 0.3;
    const local = Math.max(0, Math.min(1, (turn - (1 - s) * lag) / (1 - lag)));
    return 180 * Easing.inOut(Easing.sin)(local);
  });

/** A curling page: strip i hangs on strip i-1, each turned a little more. */
const CurlStrip: React.FC<{
  readonly i: number;
  readonly angles: readonly number[];
  readonly front: number;
  readonly back: number;
  readonly frame: number;
}> = ({ i, angles, front, back, frame }) => {
  const a = angles[i];
  const delta = a - (i === 0 ? 0 : angles[i - 1]);
  // shade each strip with a gradient between the angles at its two edges, so the curve looks smooth
  const n = angles.length;
  const edgeL = i === 0 ? a - (angles[1] - a) / 2 : (angles[i - 1] + a) / 2;
  const edgeR = i === n - 1 ? a + (a - angles[i - 1]) / 2 : (a + angles[i + 1]) / 2;
  const dark = (deg: number) => (0.34 * Math.abs(Math.sin(rad(deg))) ** 1.4).toFixed(3);
  const sheen = (deg: number) => (Math.max(0, Math.sin(rad(2 * deg))) * 0.12).toFixed(3);
  const frontShade = `linear-gradient(to right, rgba(255,255,255,${sheen(edgeL)}), rgba(255,255,255,${sheen(edgeR)})), linear-gradient(to right, rgba(0,0,0,${dark(edgeL)}), rgba(0,0,0,${dark(edgeR)}))`;
  const backShade = `linear-gradient(to left, rgba(0,0,0,${dark(edgeL)}), rgba(0,0,0,${dark(edgeR)}))`;
  return (
    <div
      style={{
        position: "absolute",
        left: i === 0 ? 0 : SW,
        top: 0,
        width: SW,
        height: H,
        transformOrigin: "left center",
        transformStyle: "preserve-3d",
        transform: `rotateY(${-delta}deg)`,
      }}
    >
      <div style={face}>
        <div style={{ position: "absolute", left: -i * SW, top: 0, width: W, height: H }}>
          <PageHalf index={front} side="right" frame={frame} />
        </div>
        <Shade css={frontShade} />
      </div>
      <div style={{ ...face, transform: "rotateY(180deg)" }}>
        <div style={{ position: "absolute", left: -(W - (i + 1) * SW), top: 0, width: W, height: H }}>
          <PageHalf index={back} side="left" frame={frame} />
        </div>
        <Shade css={backShade} />
      </div>
      {i < STRIPS - 1 ? <CurlStrip i={i + 1} angles={angles} front={front} back={back} frame={frame} /> : null}
    </div>
  );
};

// ------------------------------------------------------------------ the book

export const Book: React.FC = () => {
  const frame = useCurrentFrame();
  const { tl, boardColor } = useBook();
  const { k, turn } = tl.stateAt(frame);
  const turning = k > 0 && turn < 1;
  const opening = k === 1 && turning;
  const closed = k === 0;
  // the hardcover opens rigidly; paper pages curl
  const p = opening ? Easing.bezier(0.5, 0, 0.25, 1)(turn) : turn;
  const angles = turning && !opening ? stripAngles(turn) : [];
  const angle = opening ? 180 * p : angles.length ? angles.reduce((s, a) => s + a, 0) / angles.length : 0;
  const sin = Math.sin(rad(angle));
  const cos = Math.cos(rad(angle));
  const shift = closed ? -W / 2 : opening ? (-W / 2) * (1 - p) : 0;
  const leftOpen = !closed && !opening;
  const intro = interpolate(frame, [0, 24], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  // a gentle hand-held drift, and a small dip when a page lands
  const sway = 0.6 * Math.sin(frame / 95) + 0.25 * Math.sin(frame / 41);
  const floatY = 4 * Math.sin(frame / 70) + 2 * Math.sin(frame / 33);
  const land = turning ? Math.max(0, Math.sin(Math.PI * Math.max(0, (turn - 0.7) / 0.3))) : 0;
  const zoom = 1 + 0.015 * Math.sin(frame / 260);

  return (
    <AbsoluteFill style={{ perspective: 2300, perspectiveOrigin: "50% 35%" }}>
      <div
        style={{
          position: "absolute",
          left: BOOK_LEFT,
          top: BOOK_TOP,
          width: SPREAD_W,
          height: SPREAD_H,
          transformStyle: "preserve-3d",
          opacity: intro,
          transform: `translateY(${floatY + (1 - intro) * 40 + 2.5 * land}px) translateX(${shift}px) rotateX(${15 + 0.6 * land}deg) rotateZ(${-1 + sway}deg) scale(${1.045 * zoom * (0.94 + 0.06 * intro)})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: closed || opening ? W - 10 + (opening ? -(W - 10) * p : 0) : -20,
            right: -20,
            top: 10,
            bottom: -40,
            borderRadius: 30,
            backgroundColor: "rgba(0,0,0,0.55)",
            filter: "blur(26px)",
            transform: "translateZ(-4px)",
          }}
        />
        <Board side="right" />
        <PageBlock side="right" />
        {leftOpen ? (
          <>
            <Board side="left" />
            <PageBlock side="left" />
          </>
        ) : null}

        {leftOpen ? (
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H }}>
            <PageHalf index={turning ? k - 1 : k} side="left" frame={frame} />
            {turning && angle > 90 ? (
              <Shade css={`linear-gradient(to left, rgba(0,0,0,${0.32 * sin}) 0px, rgba(0,0,0,0) ${Math.abs(cos) * W * 1.1 + 40}px)`} />
            ) : null}
          </div>
        ) : null}

        {!closed ? (
          <div style={{ position: "absolute", left: W, top: 0, width: W, height: H }}>
            <PageHalf index={k} side="right" frame={frame} />
            {turning && angle < 90 ? (
              <Shade css={`linear-gradient(to right, rgba(0,0,0,${0.32 * sin}) 0px, rgba(0,0,0,0) ${cos * W * 1.1 + 40}px)`} />
            ) : null}
          </div>
        ) : null}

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
              transform: `translateZ(2px) rotateY(${-angle}deg)`,
            }}
          >
            <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden" }}>
              <CoverFace frame={frame} />
              {opening ? <Shade css={`rgba(0,0,0,${0.3 * sin})`} /> : null}
            </div>
            {opening ? (
              <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
                <div style={{ position: "absolute", inset: 0, backgroundColor: boardColor, borderRadius: "12px 4px 4px 12px" }} />
                <div style={{ position: "absolute", left: BOARD, top: BOARD, width: W, height: H }}>
                  <PageHalf index={1} side="left" frame={frame} />
                </div>
                <Shade css={`rgba(0,0,0,${0.3 * sin})`} />
              </div>
            ) : null}
          </div>
        ) : null}

        {turning && !opening ? (
          <div
            style={{
              position: "absolute",
              left: W,
              top: 0,
              width: SW,
              height: H,
              transformStyle: "preserve-3d",
              transform: "translateZ(1px)",
            }}
          >
            <CurlStrip i={0} angles={angles} front={k - 1} back={k} frame={frame} />
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ backdrop

const BG_SCALE = 3;

/** The current picture, enlarged and blurred behind the book (like a lamp-lit table). */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { k, turn } = useBook().tl.stateAt(frame);
  const layers =
    k > 0 && turn < 1
      ? [
          { index: k - 1, opacity: 1 },
          { index: k, opacity: turn },
        ]
      : [{ index: k, opacity: 1 }];
  return (
    <AbsoluteFill style={{ backgroundColor: "#1b1a22", overflow: "hidden" }}>
      {layers.map((l) => (
        <div
          key={l.index}
          style={{
            position: "absolute",
            left: -40 - 20 * Math.sin(frame / 200),
            top: -30,
            width: 2000 / BG_SCALE,
            height: 1140 / BG_SCALE,
            transformOrigin: "0 0",
            transform: `scale(${BG_SCALE})`,
            opacity: l.opacity,
            filter: "blur(7px) saturate(1.1) brightness(0.62)",
            overflow: "hidden",
          }}
        >
          <SpreadContent index={l.index} frame={frame} withText={false} />
        </div>
      ))}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 35%, rgba(10,8,20,0.6) 100%)" }} />
    </AbsoluteFill>
  );
};
