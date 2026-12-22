import React from "react";
import { interpolate } from "remotion";
import type { TextBox } from "./types";
import { readFont, titleFont } from "./fonts";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Page text printed on the illustration. While the narrator reads,
 * the word being spoken gets a soft yellow marker, like a finger following the line.
 * t: seconds since the narration of this page started (negative before).
 */
export const PageText: React.FC<{
  readonly text: string;
  readonly words: readonly (readonly number[])[];
  readonly box: TextBox;
  readonly t: number;
  readonly titleColor?: string;
  readonly titleAccent?: string;
  /** Lay the text out in its container instead of at box.x, box.y. */
  readonly flow?: boolean;
}> = ({ text, words, box, t, titleColor = "#2e6b3c", titleAccent = "#e0763a", flow = false }) => {
  const tokens = Array.from(text.matchAll(/(\S+)(\s*)/g)).map((m) => ({
    word: m[1],
    br: m[2].includes("\n"),
  }));
  const from = box.from ?? 0;
  const to = box.to ?? tokens.length;
  const size = box.size ?? 27;
  const light = Boolean(box.light);
  const baseColor = box.title ? titleColor : light ? "#fffaf0" : "#2d3436";
  const shadow = box.title
    ? "0 0 3px #fff, 0 0 3px #fff, 2px 2px 0 #fff, -2px -2px 0 #fff, 2px -2px 0 #fff, -2px 2px 0 #fff, 0 3px 0 #fff, 0 6px 10px rgba(0,0,0,0.25)"
    : light
      ? "0 2px 6px rgba(0,0,0,0.45)"
      : "0 1px 0 rgba(255,255,255,0.55)";
  return (
    <div
      style={{
        position: flow ? "relative" : "absolute",
        left: flow ? undefined : box.x,
        top: flow ? undefined : box.y,
        width: box.w,
        textWrap: flow ? "balance" : undefined,
        fontFamily: box.title ? titleFont : readFont,
        fontWeight: box.title ? 700 : box.size ? 700 : 400,
        fontSize: size,
        lineHeight: box.title ? 1.12 : 1.48,
        color: baseColor,
        textAlign: box.align ?? "left",
        textShadow: shadow,
        letterSpacing: box.title ? 1 : 0.2,
      }}
    >
      {tokens.slice(from, to).map((tok, j) => {
        const i = from + j;
        const w = words[i];
        const next = words[i + 1]?.[0] ?? w[1] + 0.3;
        const end = Math.min(next, w[1] + 0.35);
        const a = Math.min(clamp01((t - w[0] + 0.04) / 0.08), clamp01((end - t) / 0.1));
        return (
          <React.Fragment key={i}>
            <span
              style={{
                display: "inline-block",
                padding: "0 0.16em",
                margin: "0 -0.16em",
                borderRadius: "0.28em",
                backgroundColor: `rgba(255, 214, 102, ${(box.title ? 0 : 0.92) * a})`,
                color: box.title
                  ? `color-mix(in srgb, ${titleAccent} ${Math.round(a * 100)}%, ${baseColor})`
                  : light && a > 0
                    ? `color-mix(in srgb, #2b2b2b ${Math.round(a * 100)}%, #fffaf0)`
                    : undefined,
                textShadow: light && a > 0.5 ? "none" : undefined,
                scale: String(1 + (box.title ? 0.04 : 0.05) * a),
                translate: `0 ${interpolate(a, [0, 1], [0, box.title ? -6 : -1])}px`,
              }}
            >
              {tok.word}
            </span>
            {tok.br ? <br /> : j < to - from - 1 ? " " : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
