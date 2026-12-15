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

## Video: Dua Hakim, Satu Kebijaksanaan (`DuaHakim`)

Paper-art (layered paper cut-out) animation, 1920x1080, with Indonesian narration,
about Nabi Dawud, Nabi Sulaiman and the garden ruined by goats (QS. Al-Anbiya' 21:78-79).
The prophets are only shown as faceless silhouettes edged with light.

Source: `src/DuaHakim/` (`plan.ts` holds the scene plan; scene lengths follow the recorded voices).

Rebuild the audio, then render:

```console
pip install -r requirements-dubbing.txt scipy
python3 scripts/make_audio_dua_hakim.py --voices        # narration + dialogue (Edge TTS, id-ID)
node scripts/export_dua_hakim_timeline.ts               # timeline.json + out/dua-hakim/DuaHakim.srt
python3 scripts/make_audio_dua_hakim.py --sfx --music   # sound effects + music fitted to the timeline
python3 scripts/make_paper_texture.py                   # paper grain overlay
npx remotion render DuaHakim out/dua-hakim/DuaHakim.mp4
npx remotion render DuaHakim out/dua-hakim/DuaHakim-tanpa-musik.mp4 --props='{"musik":false}'
npx remotion still DuaHakimThumbnail out/dua-hakim/thumbnail.jpg --scale=0.6667
```
