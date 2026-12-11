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

## Nenek Pakande (3D felt diorama)

`src/Pakande/` holds a ~70 s 3D video (React Three Fiber via `@remotion/three`) in a felt style:
a Bugis village at night where Nenek Pakande scares children playing hide-and-seek.
Felt is procedural: a tileable wool-fibre texture (colour + bump), a velvety sheen and
instanced running stitches along seams.

- `timeline.ts` – every cue, derived from the audio lengths
- `story.ts` – poses of the children and Nenek, lights, mist and camera per frame
- `World.tsx`, `Kid.tsx`, `Nenek.tsx` – the set and the puppets; `felt3d.tsx` – felt materials and stitches

Audio (Indonesian voices from Edge TTS, synthesised effects and music):

```console
python3 scripts/make_audio_pakande.py
```

Render (in a container without a GPU, point Remotion at a local headless Chrome and use SwiftShader):

```console
npx remotion render NenekPakande out/NenekPakande.mp4 --gl=swangle --browser-executable=/opt/pw-browsers/chromium_headless_shell
```
