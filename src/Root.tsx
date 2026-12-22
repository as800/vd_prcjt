import { Composition, Folder } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { NemesisAjax } from "./Nemesis/NemesisAjax";
import { BILAL } from "./Bilal/story";
import { HIJRAH } from "./Hijrah/story";
import { filmSchema, popUpFilm } from "./PopUp/Film";
import { Logo } from "./HelloWorld/Logo";
import { Title } from "./HelloWorld/Title";

// Each <Composition> is an entry in the sidebar!

const HijrahGuaTsur = popUpFilm(HIJRAH);
const BilalSuaraAhad = popUpFilm(BILAL);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BilalSuaraAhad"
        component={BilalSuaraAhad}
        durationInFrames={BILAL.timelines.panjang.frames}
        fps={30}
        width={1920}
        height={1080}
        schema={filmSchema}
        defaultProps={{ versi: "panjang", teks: true }}
      />
      <Composition
        id="BilalSuaraAhadShort"
        component={BilalSuaraAhad}
        durationInFrames={BILAL.timelines.short.frames}
        fps={30}
        width={1080}
        height={1920}
        schema={filmSchema}
        defaultProps={{ versi: "short", teks: true }}
      />
      <Composition
        id="HijrahGuaTsur"
        component={HijrahGuaTsur}
        durationInFrames={HIJRAH.timelines.panjang.frames}
        fps={30}
        width={1920}
        height={1080}
        schema={filmSchema}
        defaultProps={{ versi: "panjang", teks: true }}
      />
      <Composition
        id="HijrahGuaTsurShort"
        component={HijrahGuaTsur}
        durationInFrames={HIJRAH.timelines.short.frames}
        fps={30}
        width={1080}
        height={1920}
        schema={filmSchema}
        defaultProps={{ versi: "short", teks: true }}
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
