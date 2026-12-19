import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Andika (SIL International) is designed for children learning to read.
// Fredoka is already loaded by the Nemesis video; both are bundled in public/fonts (OFL).
export { titleFont } from "../Nemesis/felt";
export const readFont = "Andika";

loadFont({
  family: readFont,
  url: staticFile("fonts/andika-latin-400-normal.woff2"),
  weight: "400",
});
loadFont({
  family: readFont,
  url: staticFile("fonts/andika-latin-700-normal.woff2"),
  weight: "700",
});
