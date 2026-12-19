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

## Buku cerita animasi: "Kuku dan Layang-Layang Daun"

Composition `BukuCerita` (1920×1080, 30 fps, about 2 min 9 s): an animated picture book.
The closed book opens, pages turn in 3D, every illustration moves, and a narrator reads each
page in Indonesian while the word being read is highlighted. The story is original.

- `src/BukuCerita/story.ts`: page text, text placement and sounds per page.
- `src/BukuCerita/scenes.tsx`: the animated illustrations, one per spread (1600×620).
- `src/BukuCerita/characters.tsx`: Kuku (turtle), Lala (rabbit), Pipit (sparrow), kites, nature.
- `src/BukuCerita/Book.tsx`: the book (cover, pages, curling page turns) and the blurred backdrop.
- `src/BukuCerita/camera.tsx`: slow camera push-in per page, with parallax layers.
- `src/BukuCerita/anim.ts`: motion helpers (noise, eye darts, hop squash and stretch, springs, walk).
- `src/BukuCerita/timeline.ts`: timing, computed from the narration lengths in `timings.json`.
- `envelopes.json`: narration loudness per frame, which moves the characters' mouths.

Narration, word timings, sound effects and music:

```console
pip install edge-tts numpy
python3 scripts/make_buku_audio.py      # needs speech.platform.bing.com
python3 scripts/make_buku_audio.py --env-only   # only redo envelopes.json (lip-sync)
python3 scripts/make_buku_kertas.py     # paper texture (numpy, Pillow)
```

If you change a page's text, change it in both `scripts/make_buku_audio.py` and
`src/BukuCerita/story.ts`, then re-run the audio script.

Render:

```console
npx remotion render BukuCerita out/BukuCerita.mp4
```
