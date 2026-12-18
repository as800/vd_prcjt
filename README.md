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

Shorts: the same story as portrait parts of at most 20 s (`DuaHakimShort`, 1080x1920,
props `{"part": n, "musik": bool}`). `src/DuaHakim/shorts.ts` splits the timeline only
where nobody speaks; each part but the last ends on a frozen "Bersambung…" card. The
portrait frame is a window over the 16:9 stage (`Stage`'s `vx` pans it per shot), and
the subtitles, title, idea cards and verse switch to portrait layouts.
`DuaHakimVertikal` is the whole story in portrait, for previewing.

```console
node scripts/render_dua_hakim_shorts.mjs        # all parts -> out/dua-hakim/shorts/ (with and without music)
node scripts/render_dua_hakim_shorts.mjs 3 4    # only some parts
```

## Video: Cahaya di Langit Keempat (`LangitKeempat`)

Paper-art animation in the same style as `DuaHakim` (and built on its paper, people and
subtitle code), 1920x1080, Indonesian narration, about Nabi Idris (QS. Maryam 19:56-57)
and the meeting in the fourth heaven on the night of Isra' Mi'raj (HR. Muslim).
Nabi Idris appears only as a silhouette edged with light; Nabi Muhammad ﷺ appears only
as light, never as a figure. Corner tags mark which parts come from the Qur'an, from
the hadith, and from the scholars' accounts (riwayat).

Source: `src/LangitKeempat/` (`plan.ts` holds the scene plan).

```console
python3 scripts/make_audio_langit_keempat.py --voices        # narration + voices (Edge TTS, id-ID)
node scripts/export_langit_keempat_timeline.ts               # timeline.json + out/langit-keempat/LangitKeempat.srt
python3 scripts/make_audio_langit_keempat.py --sfx --music   # sound effects + music fitted to the timeline
npx remotion render LangitKeempat out/langit-keempat/LangitKeempat.mp4
npx remotion render LangitKeempat out/langit-keempat/LangitKeempat-tanpa-musik.mp4 --props='{"musik":false}'
npx remotion still LangitKeempatThumbnail out/langit-keempat/thumbnail.jpg --scale=0.6667
```

Shorts: the story in three portrait parts of about a minute each (`LangitKeempatShort`,
1080x1920, props `{"part": 1-3, "musik": bool}`), cut where no one speaks and no echo
is still ringing (`splitShortParts(…, 3)`). They share `src/DuaHakim/ShortFrame.tsx`
(header, "Bersambung…" card) with the DuaHakim Shorts. In portrait the window follows
Idris and the pen, and the two prophets in the fourth heaven stand closer together.
`LangitKeempatVertikal` is the whole story in portrait, for previewing.

```console
node scripts/render_langit_keempat_shorts.mjs   # -> out/langit-keempat/shorts/ (with and without music)
```
