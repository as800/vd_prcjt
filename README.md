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

## Prometheus dan Api (Part 1 & Part 2, 9:16)

Paper cut-out style, vertical 1080x1920 for YouTube Shorts and Instagram Reels.

- `PrometheusPart1` (58.5 s): scenes 1-4, the question "Apa yang akan dilakukan Zeus ke Prometheus?",
  then "Kita lanjut Part 2".
- `PrometheusPart2` (64 s): short recap, then scenes 5-8.

The narrator speaks each line as one sentence for a natural melody. Names are respelled for the
voice only (`SAY` in the script: Prometeus, Zéus, Olimpus) so they sound Indonesian; captions keep
the usual spelling.

```console
python3 scripts/make_audio_prometheus.py   # narration (edge-tts), music and sound effects
python3 scripts/make_paper_texture.py      # paper grain overlay
npx remotion render PrometheusPart1 out/prometheus-part1.mp4
npx remotion render PrometheusPart2 out/prometheus-part2.mp4
```

## Tiga Ratus di Thermopylae (Part 1 & Part 2, 9:16)

Same paper cut-out style: dry stone and earth for the pass, shadow-play silhouettes for the
battles, golden light for Leonidas's last moments.

- `ThermopylaePart1` (62.5 s): scenes 1-5 (the army, the narrow pass, King Leonidas, two days of
  defence, the betrayal), the question "Apa yang akan dilakukan Leonidas?", then "Kita lanjut Part 2".
- `ThermopylaePart2` (61 s): short recap, then scenes 6-9 (the decision, the last stand, the
  tribute, the closing title). Leonidas's face is held in silence after his decision.

The narrator is a deep male voice (id-ID-ArdiNeural), slower towards the end. Names are respelled
for the voice only (Zerkses, Termopilai, Efi-altes); captions keep the usual spelling.

```console
python3 scripts/make_audio_thermopylae.py   # narration, music and sound effects
npx remotion render ThermopylaePart1 out/thermopylae-part1.mp4
npx remotion render ThermopylaePart2 out/thermopylae-part2.mp4
```

## Persephone dan Musim (Part 1 & Part 2, 9:16)

Same paper cut-out style: bright green and gold for the upper world, dark blue and dim purple for
the underworld. The narration is casual, everyday Indonesian.

- `PersephonePart1` (63 s): scenes 1-5 (the green world, the flower meadow, the abduction,
  Demeter's grief, Helios and Zeus), the question "Tapi, apa Persephone benar-benar bisa pulang?",
  then "Kita lanjut di part dua, ya!".
- `PersephonePart2` (56 s): short recap, then scenes 6-9 (the pomegranate seeds, the agreement,
  winter and spring on a split screen, the closing title).

The narrator is the same deep male voice as Thermopylae (id-ID-ArdiNeural), slower in the sad
parts. For the voice only, "Persephone" is said "Persepon" and "Demeter" is respelled "Dèmèter";
"Zeus" is read as written. Captions keep the usual spelling.

```console
python3 scripts/make_audio_persephone.py   # narration, music and sound effects
npx remotion render PersephonePart1 out/persephone-part1.mp4
npx remotion render PersephonePart2 out/persephone-part2.mp4
```
