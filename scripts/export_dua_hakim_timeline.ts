// Writes public/dua-hakim/timeline.json (for the music and ducking in
// make_audio_dua_hakim.py) and out/dua-hakim/DuaHakim.srt (subtitles for YouTube),
// both computed from the same scene plan the video uses.
//
// Usage: node scripts/export_dua_hakim_timeline.ts
import { exportTimeline } from "./timeline_export.ts";

exportTimeline({
  src: "DuaHakim",
  pub: "dua-hakim",
  srt: "out/dua-hakim/DuaHakim.srt",
  names: {
    dawud: "Nabi Dawud",
    sulaiman: "Nabi Sulaiman",
    hamid: "Pak Hamid",
    yusuf: "Pak Yusuf",
  },
});
