# Remotion video

<p align="center">
  <a href="https://github.com/remotion-dev/logo">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://github.com/remotion-dev/logo/raw/main/animated-logo-banner-dark.apng">
      <img alt="Animated Remotion Logo" src="https://github.com/remotion-dev/logo/raw/main/animated-logo-banner-light.gif">
    </picture>
  </a>
</p>

Welcome to your Remotion project!

## Commands

**Install Dependencies**

```console
npm i --loglevel=error
```

**Start Preview**

```console
npm run dev
```

**Render video**

```console
npx remotion render
```

**Upgrade Remotion**

```console
npx remotion upgrade
```

## Docs

Get started with Remotion by reading the [fundamentals page](https://www.remotion.dev/docs/the-fundamentals).

## Help

We provide help on our [Discord server](https://discord.gg/6VzzNDwUwV).

## Issues

Found an issue with Remotion? [File an issue here](https://github.com/remotion-dev/remotion/issues/new).

## License

Note that for some entities a company license is needed. [Read the terms here](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).

## Agent skills (Claude Code)

Installed in `.claude/skills/`:

- `remotion-*` — official Remotion agent skills ([remotion-dev/skills](https://github.com/remotion-dev/skills)).
- `ai-dubbing-skill` — AI video dubbing: transcribe, translate, free local voices (Kokoro/Piper) or ElevenLabs, captions ([social-media-skills/ai-dubbing-skill](https://github.com/social-media-skills/ai-dubbing-skill), MIT; the `examples/` folder is left out).

Python dependencies for dubbing:

```console
pip install -r requirements-dubbing.txt
```

Check the setup with `python3 .claude/skills/ai-dubbing-skill/scripts/check_setup.py`.

## Buku cerita animasi

Animated picture books (1920×1080, 30 fps). The closed book opens, pages turn in 3D, every
illustration moves, and a narrator reads each page in Indonesian while the word being read is
highlighted. The stories are original.

The book itself is shared by every story, in `src/buku/`:

- `PictureBook.tsx`: puts a story together (book, backdrop, narration, sounds, music).
- `Book.tsx`: the book (cover, pages, curling page turns) and the blurred backdrop.
- `PageText.tsx`: page text with the word being read highlighted.
- `camera.tsx`: slow camera push-in per page, with parallax layers.
- `timeline.ts`: `defineBook()`, timing computed from the narration lengths in `timings.json`.
- `kit.tsx`: shared drawing pieces (sky, clouds, sun, speech bubbles, grass, flowers, butterflies).
- `anim.ts`: motion helpers (noise, eye darts, hop squash and stretch, springs, walk).
- `types.ts`: the shape of a story (`Page`, `TextBox`, `BookDef`).
- `curl.tsx`, `BookAudio.tsx`: the curling page and the sound, shared with the pop-up book.
- `shorts.tsx`: the portrait version of a story (see below), shared with the pop-up book.

A story can also be a pop-up book, lying flat on a table, with the pictures standing up from it:

- `PopupBook.tsx`: the table, the book as a solid object, the camera (`Pose`: `pitch` is how low it
  looks across the book, `yaw`, `zoom`) and `definePopupBook()`. A page has a painted `Ground`
  (1600×900) and standing `Pops`.
- `popup.tsx`: `Card` (a cut-out standing at x, y on the page; `lift` raises it) and `Layer` (sheets
  of a card, a few pixels in front of each other). Cards rise when a page lands, fold before it
  turns, and throw shadows on the paper.

Each story has a folder with `story.ts` (page text, text placement and sounds per page),
`scenes.tsx` (the animated illustrations, one per 1600×620 spread), its characters,
`timings.json` (word timings) and `envelopes.json` (narration loudness per frame, which moves
the speaking character's mouth).

### "Kuku dan Layang-Layang Daun"

Composition `BukuCerita` (about 2 min 9 s), in `src/BukuCerita/`: a slow little turtle builds a
kite from leaves. Characters: Kuku (turtle), Lala (rabbit), Pipit (sparrow).

### "Penguin di Padang Pasir"

Composition `PenguinPadangPasir` (about 2 min 19 s), in `src/BukuPenguin/`: a story for small
children. Piko the penguin drifts on a melting ice floe to a desert beach, where Bara the camel
carries him across the dunes to an oasis; at night Piko teaches Bara to slide down the sand, and
in the morning a whale takes Piko home. "Walau berbeda, kita bisa bersahabat."
Piko and Bara speak their quoted lines in their own voices (Piko high, Bara deep).

- `piko.tsx`, `bara.tsx`: the two friends; `critters.tsx`: whale, crab, gull, fish, lizard,
  fennec fox; `nature.tsx`: palms, icebergs, snow, moon, splashes, footprints; `geom.ts`:
  tapered strokes, waves and particles.

Composition `PenguinPadangPasirShorts` is the same story in portrait.

### "Gigo Sakit Gigi" (pop-up book)

Composition `GigoSakitGigi` (about 2 min 19 s), in `src/BukuGigo/`: Timo the monkey and Nila the
hippo are frightened by a big crocodile, but Gigo only has a fish bone stuck in his teeth. They
pull it out and teach him to brush. "Jangan takut menolong teman."

- `timo.tsx`, `nila.tsx`: layered cards; `gigo.tsx`: `GigoHead`, a head of 3D paper planes whose jaws
  open towards the reader, and `GigoSide`, his side view; `jungle.tsx`: painted ground and
  standing plants, waves and splashes; `parts.tsx`: eyes, mouths, limbs, bone, toothbrush;
  `moves.ts`: leaps and hops.

Composition `GigoSakitGigiShorts` is the same story in portrait.

### Portrait versions (YouTube Shorts)

A story can also be shown in portrait (1080×1920), with the same narration and timing. The text is
shown large above the book, a piece at a time (`captions` in `story.ts`: the words at which a new
piece starts), and the camera follows the animals (`shots`: camera positions, each starting at a
word). The bottom of the picture is kept clear for the Shorts title and buttons. For an upright
book, draw `<PictureBook book={...} tall />`; for a pop-up book, `<PopupBook book={...} tall />`.

### Audio

Narration, word timings, sound effects and music:

```console
pip install edge-tts numpy
python3 scripts/make_buku_audio.py      # Kuku; needs speech.platform.bing.com
python3 scripts/make_penguin_audio.py   # Piko and Bara (narrator and character voices)
python3 scripts/make_gigo_audio.py      # Gigo, Timo and Nila
python3 scripts/make_buku_audio.py --env-only     # only redo envelopes.json (lip-sync)
python3 scripts/make_penguin_audio.py --sfx-only  # only redo sound effects and music
python3 scripts/make_buku_kertas.py     # paper texture (numpy, Pillow)
```

If you change a page's text, change it in both the audio script and the story's `story.ts`,
then re-run the audio script (the build checks that the word counts match).

### Render

```console
npx remotion render BukuCerita out/BukuCerita.mp4
npx remotion render PenguinPadangPasir out/PenguinPadangPasir.mp4
npx remotion render PenguinPadangPasirShorts out/PenguinPadangPasirShorts.mp4
npx remotion render GigoSakitGigi out/GigoSakitGigi.mp4
npx remotion render GigoSakitGigiShorts out/GigoSakitGigiShorts.mp4
```
