import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Barlow and Barlow Condensed (SIL Open Font License), bundled in public/fonts
// so rendering works offline. loadFont() holds the render until they are ready.
export const headFont = "Barlow Condensed";
export const bodyFont = "Barlow";

loadFont({
  family: headFont,
  url: staticFile("fonts/barlow-condensed-latin-700-normal.woff2"),
  weight: "700",
});
loadFont({
  family: headFont,
  url: staticFile("fonts/barlow-condensed-latin-800-normal.woff2"),
  weight: "800",
});
loadFont({
  family: bodyFont,
  url: staticFile("fonts/barlow-latin-500-normal.woff2"),
  weight: "500",
});
loadFont({
  family: bodyFont,
  url: staticFile("fonts/barlow-latin-600-normal.woff2"),
  weight: "600",
});
loadFont({
  family: bodyFont,
  url: staticFile("fonts/barlow-latin-700-normal.woff2"),
  weight: "700",
});
