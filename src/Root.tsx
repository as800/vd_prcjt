import { Composition, Folder } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { NemesisAjax } from "./Nemesis/NemesisAjax";
import { BUKU_FRAMES, BukuCerita } from "./BukuCerita/BukuCerita";
import { BukuPenguin, BukuPenguinShorts, PENGUIN_FRAMES } from "./BukuPenguin/BukuPenguin";
import { BukuGigo, BukuGigoShorts, GIGO_FRAMES } from "./BukuGigo/BukuGigo";
import { Logo } from "./HelloWorld/Logo";
import { Title } from "./HelloWorld/Title";

// Each <Composition> is an entry in the sidebar!

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BukuCerita"
        component={BukuCerita}
        durationInFrames={BUKU_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="PenguinPadangPasir"
        component={BukuPenguin}
        durationInFrames={PENGUIN_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="PenguinPadangPasirShorts"
        component={BukuPenguinShorts}
        durationInFrames={PENGUIN_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="GigoSakitGigi"
        component={BukuGigo}
        durationInFrames={GIGO_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="GigoSakitGigiShorts"
        component={BukuGigoShorts}
        durationInFrames={GIGO_FRAMES}
        fps={30}
        width={1080}
        height={1920}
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
