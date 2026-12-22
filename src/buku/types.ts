import type React from "react";
import type { Moment, Piece } from "./shorts";

/**
 * Every spread is one 1600 × 620 illustration (left page 0–800, right page 800–1600).
 * f: frames since the spread first appeared (the start of the page turn onto it).
 * cue(i): the frame (same clock) at which the narrator starts word i of the page text.
 * voice(f): 0..1 loudness of the narration at frame f, to move a speaking character's mouth.
 */
export type SceneProps = {
  readonly f: number;
  readonly cue: (word: number) => number;
  readonly voice: (f: number) => number;
};

/** A block of page text, in spread pixels (1600 × 620; the cover is 800 wide). */
export type TextBox = {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  /** First and last+1 word of the page text shown in this box (default: all). */
  readonly from?: number;
  readonly to?: number;
  readonly size?: number;
  readonly align?: "left" | "center";
  /** White text for dark pictures. */
  readonly light?: boolean;
  readonly title?: boolean;
};

export type Cue = {
  readonly src: string;
  /** Word of the page text the sound starts on; "page" = when the page has settled. */
  readonly at: number | "page";
  readonly offset?: number;
  readonly volume?: number;
};

/** What you hear on a page besides the narration. */
export type Sounds = {
  readonly ambience?: { readonly src: string; readonly volume: number };
  readonly sounds?: readonly Cue[];
};

/**
 * A camera position for the portrait version (Shorts), held from a word (or a moment) on: the point
 * fx, fy of the spread is shown in the middle of the screen, sy px from the top, `zoom` times enlarged.
 * On the closed cover, which lies on the right half of the book, fx is 800–1614.
 */
export type SpreadShot = Moment & {
  readonly zoom: number;
  readonly fx: number;
  readonly fy: number;
  readonly sy: number;
};

export type Page = {
  readonly id: string;
  /** Where the camera slowly pushes in (spread pixels). */
  readonly focus: { readonly x: number; readonly y: number };
  /** Printed and read aloud word for word: keep it in sync with the book's audio script. */
  readonly text: string;
  readonly boxes: readonly TextBox[];
  /** The animated picture; null for the cover, which is drawn by the book's Cover. */
  readonly Scene: React.FC<SceneProps> | null;
  /** Portrait version: the camera goes from shot to shot, and the text is shown in these pieces. */
  readonly shots?: readonly SpreadShot[];
  readonly captions?: readonly Piece[];
} & Sounds;

/** Narration length and the [start, end] seconds of every printed word. */
export type Timing = {
  readonly duration: number;
  readonly words: readonly (readonly number[])[];
};

export type BookDef = {
  readonly pages: readonly Page[];
  readonly timings: Readonly<Record<string, Timing>>;
  /** Per-frame loudness (0..1) of each page's narration, for the speaking characters' mouths. */
  readonly envelopes: Readonly<Record<string, readonly number[]>>;
  readonly Cover: React.FC<{ readonly f: number }>;
  /** Folder in public/ with narasi_<page>.mp3, sfx_flip.mp3, sfx_buka.mp3, the sounds and the music. */
  readonly audioDir: string;
  readonly music: { readonly src: string; readonly name: string; readonly volume: number };
  readonly boardColor: string;
  readonly coverLabel: string;
  /** Colour of the title, and of a title word while it is read. */
  readonly titleColor?: string;
  readonly titleAccent?: string;
};
