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

## Hijrah di Gua Tsur

A pop-up storybook seen from a high angle (three.js paper cut-outs). The face of the Prophet ﷺ is never drawn: he appears only as a figure of light seen from behind, or as a voice.

- `HijrahGuaTsur`: the full film, 1920×1080, 3:57
- `HijrahGuaTsurShort`: the Short, 1080×1920, 2:37

`scripts/make_hijrah_audio.py [panjang|short]` makes the voices, music and effects, and writes the timeline that the picture follows. Prop `teks` turns the subtitles on or off.

```console
npx remotion render HijrahGuaTsur out/hijrah-gua-tsur.mp4 --gl=angle
```

```console
npx remotion render HijrahGuaTsurShort out/hijrah-gua-tsur-short.mp4 --gl=angle
```

## Bilal bin Rabah, Suara Ahad

A second pop-up storybook on the same stage. The Prophet ﷺ is again only a figure of light seen from behind, or a voice; the torture is shown through faces and mood.

- `BilalSuaraAhad`: the full film, 1920×1080, 4:29
- `BilalSuaraAhadShort`: the Short, 1080×1920, 2:55

`scripts/make_bilal_audio.py [panjang|short]` makes the voices, the call to prayer, music and effects, and writes the timeline that the picture follows.

The call to prayer is synthesised (`scripts/adzan.py`). To use a recording of a real muezzin, put `adzan-madinah.wav` and/or `adzan-kabah.wav` (or `.mp3`) in `public/bilal/` and run the script again.

```console
npx remotion render BilalSuaraAhad out/bilal-suara-ahad.mp4 --gl=angle
```

```console
npx remotion render BilalSuaraAhadShort out/bilal-suara-ahad-short.mp4 --gl=angle
```

### Making another pop-up story

- `src/PopUp/`: the shared stage (book, page turns, paper people and places, camera, captions). A story is one `Story` object; see `src/Bilal/story.ts`.
- `scripts/popup_audio.py`: the shared audio library (voices, timeline, instruments, effects, mix).
- "Allah" is spelled "Alloh" in the text that the Indonesian voice reads, which gives the dark l and a of the Arabic word. Captions keep the normal spelling.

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
