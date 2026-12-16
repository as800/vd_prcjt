import React from "react";
import { AbsoluteFill } from "remotion";
import { Person } from "../DuaHakim/characters";
import { PaperGrain, Stage, titleFont } from "../DuaHakim/paper";
import { LightDefs, Motes, Room, Sheet } from "./sets";

/** YouTube thumbnail: Idris at his desk as the light comes down. */
export const LangitKeempatThumbnail: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#1a1220" }}>
    <Stage cam={{ x: 760, y: 610, z: 1.32 }}>
      <LightDefs />
      <Room dark={0.55}>
        <path
          d="M 640 -400 L 1080 -400 L 1180 980 L 520 980 Z"
          fill="url(#shaft)"
        />
        <Motes x0={600} x1={1120} y0={-300} y1={960} n={34} seed={4} />
        <Person
          x={850}
          y={902}
          scale={1.1}
          pal={{
            robe: "#2b2442",
            cloak: "#2b2442",
            sash: "#2b2442",
            skin: "#2b2442",
            beard: "#2b2442",
            head: "#2b2442",
            head2: "#2b2442",
          }}
          silhouette
          glow={0.9}
          sit={1}
          armFront={60}
          nod={-14}
          holding="pen"
          seed={7}
        />
        <Sheet x={990} y={790} p={0.8} />
      </Room>
    </Stage>
    <AbsoluteFill style={{ alignItems: "flex-start", padding: "64px 80px" }}>
      <div
        style={{
          backgroundColor: "#f6e8c6",
          padding: "24px 54px 30px",
          borderRadius: 12,
          rotate: "-2deg",
          boxShadow:
            "0 16px 30px rgba(5,5,20,0.55), inset 0 0 0 4px rgba(199,149,79,0.6)",
        }}
      >
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: 96,
            lineHeight: 1,
            color: "#b07a2a",
          }}
        >
          Cahaya di
        </div>
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: 118,
            lineHeight: 1.08,
            color: "#2e2a63",
          }}
        >
          Langit Keempat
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
          Kisah Nabi Idris
        </div>
      </div>
    </AbsoluteFill>
    <PaperGrain />
  </AbsoluteFill>
);
