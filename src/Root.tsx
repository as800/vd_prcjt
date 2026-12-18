import { Composition, Folder, Still } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { NemesisAjax } from "./Nemesis/NemesisAjax";
import { DuaHakim } from "./DuaHakim/DuaHakim";
import { TIMELINE } from "./DuaHakim/timeline";
import { DuaHakimThumbnail } from "./DuaHakim/Thumbnail";
import { LangitKeempat } from "./LangitKeempat/LangitKeempat";
import { LangitKeempatThumbnail } from "./LangitKeempat/Thumbnail";
import { TIMELINE as LANGIT } from "./LangitKeempat/timeline";
import { calculateShortMetadata, DuaHakimShort } from "./DuaHakim/Short";
import {
  calculateLangitShortMetadata,
  LangitKeempatShort,
} from "./LangitKeempat/Short";
import { Logo } from "./HelloWorld/Logo";
import { Title } from "./HelloWorld/Title";

// Each <Composition> is an entry in the sidebar!

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DuaHakim"
        component={DuaHakim}
        durationInFrames={TIMELINE.durationInFrames}
        fps={TIMELINE.fps}
        width={1920}
        height={1080}
        defaultProps={{ musik: true }}
      />
      <Composition
        id="LangitKeempat"
        component={LangitKeempat}
        durationInFrames={LANGIT.durationInFrames}
        fps={LANGIT.fps}
        width={1920}
        height={1080}
        defaultProps={{ musik: true }}
      />
      <Composition
        id="LangitKeempatShort"
        component={LangitKeempatShort}
        calculateMetadata={calculateLangitShortMetadata}
        durationInFrames={1800}
        fps={LANGIT.fps}
        width={1080}
        height={1920}
        defaultProps={{ part: 1, musik: true }}
      />
      <Composition
        id="LangitKeempatVertikal"
        component={LangitKeempat}
        durationInFrames={LANGIT.durationInFrames}
        fps={LANGIT.fps}
        width={1080}
        height={1920}
        defaultProps={{ musik: true }}
      />
      <Still
        id="LangitKeempatThumbnail"
        component={LangitKeempatThumbnail}
        width={1920}
        height={1080}
      />
      <Composition
        id="DuaHakimShort"
        component={DuaHakimShort}
        calculateMetadata={calculateShortMetadata}
        durationInFrames={600}
        fps={TIMELINE.fps}
        width={1080}
        height={1920}
        defaultProps={{ part: 1, musik: true }}
      />
      <Composition
        id="DuaHakimVertikal"
        component={DuaHakim}
        durationInFrames={TIMELINE.durationInFrames}
        fps={TIMELINE.fps}
        width={1080}
        height={1920}
        defaultProps={{ musik: true }}
      />
      <Still
        id="DuaHakimThumbnail"
        component={DuaHakimThumbnail}
        width={1920}
        height={1080}
      />
      <Composition
        id="NemesisAjax"
        component={NemesisAjax}
        durationInFrames={2235}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="NemesisAjaxVertical"
        component={NemesisAjax}
        durationInFrames={2235}
        fps={30}
        width={1080}
        height={1920}
      />
      <Folder name="Elements">
        <Composition
          id="Logo"
          component={Logo}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            logoColor1: "#91EAE4",
            logoColor2: "#86A8E7",
          }}
        />
        <Composition
          id="Title"
          component={Title}
          durationInFrames={115}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            titleText: "Welcome to Remotion",
            titleColor: "#000000",
          }}
        />
      </Folder>
      <Composition
        // You can take the "id" to render a video:
        // bunx remotion render HelloWorld
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        // You can override these props for each render:
        // https://www.remotion.dev/docs/parametrized-rendering
        defaultProps={{
          titleText: "Welcome to Remotion",
          titleColor: "#000000",
        }}
      />
    </>
  );
};
