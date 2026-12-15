import React from "react";
import { AbsoluteFill } from "remotion";
import { GOAT_COLORS, Goat, HAMID, Person, YUSUF } from "./characters";
import { PaperGrain, Stage, titleFont } from "./paper";
import { DAWN, Garden, LUSH } from "./scenery";

/** YouTube thumbnail: the two men in the restored garden, with the title. */
export const DuaHakimThumbnail: React.FC = () => (
  <AbsoluteFill>
    <Stage cam={{ x: 1000, y: 640, z: 1.35 }}>
      <Garden sky={DAWN} st={LUSH} sunX={1450} sunY={330}>
        <Goat x={1260} y={985} s={0.7} seed={1} graze={0.2} />
        <Goat
          x={1420}
          y={972}
          s={0.7}
          color={GOAT_COLORS[1][0]}
          patch={GOAT_COLORS[1][1]}
          seed={2}
          flip
        />
        <Person
          x={880}
          y={940}
          pal={HAMID}
          mood="happy"
          holding="grapes"
          armFront={62}
          seed={3}
        />
        <Person
          x={1110}
          y={940}
          pal={YUSUF}
          headwear="keffiyeh"
          beard="short"
          flip
          mood="happy"
          armFront={50}
          seed={4}
        />
      </Garden>
    </Stage>
    <AbsoluteFill style={{ alignItems: "flex-start", padding: "70px 90px" }}>
      <div
        style={{
          backgroundColor: "#f6e8c6",
          padding: "24px 54px 30px",
          borderRadius: 12,
          rotate: "-2deg",
          boxShadow:
            "0 16px 30px rgba(40,20,0,0.45), inset 0 0 0 4px rgba(199,149,79,0.6)",
        }}
      >
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: 118,
            lineHeight: 1,
            color: "#7a4a22",
          }}
        >
          Dua Hakim,
        </div>
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: 92,
            lineHeight: 1.1,
            color: "#3f6f5a",
          }}
        >
          Satu Kebijaksanaan
        </div>
        <div
          style={{
            marginTop: 10,
            fontFamily: titleFont,
            fontWeight: 600,
            fontSize: 46,
            color: "#8a5a2a",
          }}
        >
          Kisah Nabi Dawud & Nabi Sulaiman
        </div>
      </div>
    </AbsoluteFill>
    <PaperGrain />
  </AbsoluteFill>
);
