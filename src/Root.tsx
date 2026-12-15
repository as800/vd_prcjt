import { Composition, Folder } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { NemesisAjax } from "./Nemesis/NemesisAjax";
import { PART1_FRAMES, PrometheusPart1 } from "./Prometheus/Part1";
import { PART2_FRAMES, PrometheusPart2 } from "./Prometheus/Part2";
import { PART1_FRAMES as THERMO1_FRAMES, ThermopylaePart1 } from "./Thermopylae/Part1";
import { PART2_FRAMES as THERMO2_FRAMES, ThermopylaePart2 } from "./Thermopylae/Part2";
import { PART1_FRAMES as PERSE1_FRAMES, PersephonePart1 } from "./Persephone/Part1";
import { PART2_FRAMES as PERSE2_FRAMES, PersephonePart2 } from "./Persephone/Part2";
import { Logo } from "./HelloWorld/Logo";
import { Title } from "./HelloWorld/Title";

// Each <Composition> is an entry in the sidebar!

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
      <Folder name="Prometheus">
        <Composition
          id="PrometheusPart1"
          component={PrometheusPart1}
          durationInFrames={PART1_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="PrometheusPart2"
          component={PrometheusPart2}
          durationInFrames={PART2_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
      <Folder name="Thermopylae">
        <Composition
          id="ThermopylaePart1"
          component={ThermopylaePart1}
          durationInFrames={THERMO1_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="ThermopylaePart2"
          component={ThermopylaePart2}
          durationInFrames={THERMO2_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
      <Folder name="Persephone">
        <Composition
          id="PersephonePart1"
          component={PersephonePart1}
          durationInFrames={PERSE1_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="PersephonePart2"
          component={PersephonePart2}
          durationInFrames={PERSE2_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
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
