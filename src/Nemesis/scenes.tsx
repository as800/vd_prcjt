import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "@remotion/media";
import { staticFile } from "remotion";
import { Caption, Speech } from "./Caption";
import {
  Ajax,
  Bolt,
  Flame,
  Nemesis,
  Owl,
  Sea,
  Ship,
  Trident,
} from "./characters";
import {
  Felt,
  FeltBoard,
  FeltDefs,
  ellipse,
  star,
  titleFont,
  useVertical,
  useWobble,
} from "./felt";

/**
 * The stage is drawn in 1920x1080 coordinates. In 16:9 the whole stage is shown.
 * In 9:16 a 1080x1920 camera window is shown instead, centred on camX/camY,
 * so each scene can pan to whoever is speaking.
 */
const Stage: React.FC<{
  readonly children: React.ReactNode;
  readonly camX?: number;
  readonly camY?: number;
}> = ({ children, camX = 960, camY }) => {
  const vertical = useVertical();
  // 9:16: sky above, characters in the lower half, under the caption.
  const y = camY ?? 400;
  const { width, height } = useVideoConfig();
  const x = Math.min(1380, Math.max(540, camX));
  return (
    <svg
      width={width}
      height={height}
      viewBox={vertical ? `${x - 540} ${y - 960} 1080 1920` : "0 0 1920 1080"}
      style={{ position: "absolute" }}
    >
      <FeltDefs />
      {children}
    </svg>
  );
};

/* Stars above the 16:9 frame: only seen in the taller 9:16 camera. */
const HIGH_STARS: [number, number, number][] = [
  [200, -250, 22],
  [520, -120, 18],
  [820, -330, 26],
  [1150, -200, 20],
  [1450, -300, 24],
  [1750, -150, 18],
  [650, -30, 14],
  [1300, -60, 16],
];

const Twinkle: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly seed: number;
}> = ({ x, y, r, seed }) => {
  const w = useWobble(seed, 1);
  return (
    <Felt
      d={star(x, y, r * (1 + w * 0.15))}
      fill="#f3df8a"
      stitch={false}
      seed={seed}
    />
  );
};

const STARS: [number, number, number][] = [
  [180, 160, 28],
  [420, 90, 20],
  [690, 210, 24],
  [1250, 120, 22],
  [1500, 230, 30],
  [1760, 110, 20],
  [300, 420, 18],
  [1650, 470, 22],
  [880, 70, 16],
  [1080, 300, 14],
];

/* 1. Title */
export const TitleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  return (
    <AbsoluteFill>
      <Stage camX={1100}>
        <FeltBoard color="#1f2a52" />
        {HIGH_STARS.map(([x, y, r], i) => (
          <Twinkle key={`h${i}`} x={x} y={y} r={r} seed={260 + i} />
        ))}
        <Felt d={ellipse(1560, 260, 120, 120)} fill="#f1e3b5" seed={3} />
        <Felt
          d={ellipse(1600, 230, 26, 20)}
          fill="#ddcc98"
          stitch={false}
          seed={4}
        />
        {STARS.map(([x, y, r], i) => (
          <Twinkle key={i} x={x} y={y} r={r} seed={200 + i} />
        ))}
        <Felt
          d="M -20 2600 L -20 880 Q 300 800 620 880 Q 960 960 1300 860 Q 1620 780 1940 870 L 1940 2600 Z"
          fill="#2f3d6e"
          seed={5}
          inset={0.97}
        />
      </Stage>
      <AbsoluteFill
        style={{
          justifyContent: vertical ? "flex-start" : "center",
          alignItems: "center",
          paddingTop: vertical ? 380 : 0,
        }}
      >
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: vertical ? 170 : 200,
            color: "#f3e6c8",
            letterSpacing: 12,
            textShadow: "8px 10px 0 rgba(0,0,0,0.35)",
            scale: interpolate(frame, [0, 1 * fps], [0.6, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.spring({ damping: 10 }),
              output: "perceptual-scale",
            }),
            opacity: interpolate(frame, [0, 0.4 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          NEMESIS
        </div>
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 600,
            fontSize: vertical ? 70 : 84,
            color: "#e8b8a0",
            marginTop: 10,
            opacity: interpolate(frame, [1 * fps, 1.6 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(
              frame,
              [1 * fps, 1.8 * fps],
              ["0px 30px", "0px 0px"],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              },
            ),
          }}
        >
          dan Kesombongan Ajax
        </div>
      </AbsoluteFill>
      <Audio
        name="SFX kilau"
        src={staticFile("audio/sfx_shimmer.mp3")}
        from={0.2 * fps}
        volume={0.6}
      />
      <Audio
        name="Narasi judul"
        src={staticFile("audio/n01_judul.mp3")}
        from={1.6 * fps}
      />
    </AbsoluteFill>
  );
};

/* 2. Nemesis */
export const NemesisScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = interpolate(frame, [0, 1.2 * fps], [260, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  return (
    <AbsoluteFill>
      <Stage>
        <FeltBoard color="#4b3a6b" />
        {HIGH_STARS.map(([x, y, r], i) => (
          <Twinkle key={`h${i}`} x={x} y={y} r={r} seed={260 + i} />
        ))}
        <Felt
          d={ellipse(960, 380, 520, 300)}
          fill="#5c4a80"
          stitch={false}
          seed={6}
        />
        {STARS.slice(0, 6).map(([x, y, r], i) => (
          <Twinkle key={i} x={x} y={y} r={r * 0.8} seed={220 + i} />
        ))}
        <Felt
          d="M -20 2600 L -20 860 Q 960 800 1940 860 L 1940 2600 Z"
          fill="#3a2c55"
          seed={7}
          inset={0.97}
        />
        <g transform={`translate(960, ${880 + rise}) scale(1.05)`}>
          <Nemesis
            glow={interpolate(frame, [1 * fps, 3 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
          />
        </g>
      </Stage>
      <Caption delay={0.5 * fps}>
        Nemesis, dewi pembalasan, menghukum <b>hubris</b>: <br />
        kesombongan manusia yang menantang para dewa.
      </Caption>
      <Audio
        name="SFX kilau Nemesis"
        src={staticFile("audio/sfx_shimmer.mp3")}
        from={0.3 * fps}
        volume={0.5}
      />
      <Audio
        name="Narasi Nemesis"
        src={staticFile("audio/n02_nemesis.mp3")}
        from={0.7 * fps}
      />
    </AbsoluteFill>
  );
};

/* 3. Ajax the proud warrior at burning Troy */
export const AjaxScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const walk = interpolate(frame, [0, 1.4 * fps], [-500, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  return (
    <AbsoluteFill>
      <Stage
        camX={interpolate(frame, [0, 1.4 * fps], [540, 760], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        })}
      >
        <FeltBoard color="#d9774a" />
        <Felt
          d={ellipse(1500, 330, 150, 150)}
          fill="#f2b35a"
          stitch={false}
          seed={8}
        />
        {/* Ruined walls of Troy */}
        <Felt
          d="M 1180 860 L 1180 520 L 1260 520 L 1260 480 L 1330 480 L 1330 560 L 1420 560 L 1420 430 L 1500 430 L 1500 520 L 1560 600 L 1640 600 L 1640 860 Z"
          fill="#9a6a45"
          seed={9}
          inset={0.95}
        />
        <Felt
          d="M 80 860 L 80 600 L 170 600 L 170 560 L 250 560 L 250 640 L 330 700 L 330 860 Z"
          fill="#9a6a45"
          seed={10}
          inset={0.95}
        />
        <g transform="translate(1300, 490)">
          <Flame seed={300} />
        </g>
        <g transform="translate(1470, 440)">
          <Flame seed={302} />
        </g>
        <g transform="translate(1590, 610)">
          <Flame seed={304} />
        </g>
        <g transform="translate(200, 570)">
          <Flame seed={306} />
        </g>
        <Felt
          d="M -20 2600 L -20 850 Q 960 820 1940 860 L 1940 2600 Z"
          fill="#7a4a2e"
          seed={11}
          inset={0.97}
        />
        <g transform={`translate(${760 + walk}, 900) scale(1.05)`}>
          <Ajax pose="proud" mouth="smirk" />
        </g>
      </Stage>
      <Audio
        name="SFX api"
        src={staticFile("audio/sfx_fire.mp3")}
        loop
        volume={0.35}
      />
      <Audio
        name="Narasi Ajax"
        src={staticFile("audio/n03_ajax.mp3")}
        from={0.8 * fps}
      />
      <Caption delay={0.6 * fps}>
        Ajax dari Lokris, pejuang hebat di Perang Troya, <br />
        punya satu kelemahan: hatinya penuh kesombongan.
      </Caption>
    </AbsoluteFill>
  );
};

/* 4. The temple of Athena and the ignored warning */
export const TempleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Stage
        camX={interpolate(frame, [0.5 * fps, 3 * fps], [1380, 900], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.65, 0, 0.35, 1),
        })}
      >
        <FeltBoard color="#6f8fb0" />
        {/* Temple */}
        <Felt
          d="M 1000 300 L 1450 160 L 1900 300 Z"
          fill="#efe6d0"
          seed={12}
          inset={0.85}
        />
        <Felt
          d="M 1000 300 h 900 v 40 h -900 Z"
          fill="#d9cdb2"
          stitch={false}
          seed={13}
        />
        <Felt d="M 1040 340 h 70 v 460 h -70 Z" fill="#efe6d0" seed={14} />
        <Felt d="M 1250 340 h 70 v 460 h -70 Z" fill="#efe6d0" seed={15} />
        <Felt d="M 1580 340 h 70 v 460 h -70 Z" fill="#efe6d0" seed={16} />
        <Felt d="M 1790 340 h 70 v 460 h -70 Z" fill="#efe6d0" seed={17} />
        {/* Statue of Athena */}
        <Felt
          d="M 1390 800 L 1415 520 L 1485 520 L 1510 800 Z"
          fill="#b8bcc4"
          seed={18}
        />
        <Felt
          d={ellipse(1450, 485, 38, 42)}
          fill="#b8bcc4"
          stitch={false}
          seed={19}
        />
        <Felt
          d="M 1405 480 C 1405 420 1495 420 1495 480 L 1495 470 L 1405 470 Z"
          fill="#9aa0aa"
          stitch={false}
          seed={20}
        />
        <Felt
          d="M 1530 380 h 12 v 420 h -12 Z"
          fill="#9aa0aa"
          stitch={false}
          seed={21}
        />
        <g transform="translate(1450, 250) scale(0.9)">
          <Owl />
        </g>
        <Felt
          d="M 960 800 h 980 v 40 h -980 Z"
          fill="#d9cdb2"
          stitch={false}
          seed={22}
        />
        <Felt
          d="M 920 840 h 1040 v 40 h -1040 Z"
          fill="#c9bc9e"
          stitch={false}
          seed={23}
        />
        <Felt
          d="M -20 2600 L -20 870 L 1940 870 L 1940 2600 Z"
          fill="#4d6b88"
          seed={24}
          inset={0.97}
        />
        <g
          transform={`translate(${interpolate(frame, [0, 2 * fps], [180, 560], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.bezier(0.33, 1, 0.68, 1),
          })}, 920) scale(0.95)`}
        >
          <Ajax
            pose="proud"
            mouth={frame > 7 * fps && frame < 8.4 * fps ? "shout" : "smirk"}
          />
        </g>
      </Stage>
      <Speech x={90} y={90} vx={60} vy={560} delay={4.8 * fps} color="#d6ecd2">
        “Ajax, hormati kuil Athena!”
      </Speech>
      <Speech x={620} y={250} vx={330} vy={700} delay={7 * fps}>
        “Aku tak takut pada dewa!”
      </Speech>
      <Caption delay={0.3 * fps}>
        Saat Troya jatuh, Ajax menodai kuil Athena. <br />
        Ia diperingatkan, tapi tak peduli.
      </Caption>
      <Audio
        name="Narasi kuil 1"
        src={staticFile("audio/n04a_kuil.mp3")}
        from={0.5 * fps}
      />
      <Audio
        name="Dialog teman"
        src={staticFile("audio/d04_teman.mp3")}
        from={4.8 * fps}
      />
      <Audio
        name="Dialog Ajax di kuil"
        src={staticFile("audio/d04_ajax.mp3")}
        from={7 * fps}
      />
      <Audio
        name="Narasi kuil 2"
        src={staticFile("audio/n04b_kuil.mp3")}
        from={8.7 * fps}
      />
    </AbsoluteFill>
  );
};

/* 5. Athena's storm wrecks the fleet */
export const StormScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flashA = interpolate(frame, [30, 34, 44], [0, 0.75, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const flashB = interpolate(frame, [120, 124, 136], [0, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const bob = (o: number) => Math.sin((frame + o) / 9) * 18;
  const tilt = (o: number) => Math.sin((frame + o) / 12) * 9;
  return (
    <AbsoluteFill>
      <Stage
        camX={interpolate(frame, [2.5 * fps, 4.2 * fps], [700, 1250], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.bezier(0.65, 0, 0.35, 1),
        })}
      >
        <FeltBoard color="#22304a" />
        <Felt
          d="M 100 160 C 100 60 300 40 340 120 C 400 40 600 60 600 160 C 700 170 700 260 600 260 L 120 260 C 20 260 20 170 100 160 Z"
          fill="#4a5670"
          seed={25}
          inset={0.92}
        />
        <Felt
          d="M 1200 200 C 1200 100 1400 80 1440 160 C 1500 80 1700 100 1700 200 C 1800 210 1800 300 1700 300 L 1220 300 C 1120 300 1120 210 1200 200 Z"
          fill="#4a5670"
          seed={26}
          inset={0.92}
        />
        {frame > 28 && frame < 50 ? (
          <g transform="translate(380, 240)">
            <Bolt />
          </g>
        ) : null}
        {frame > 118 && frame < 142 ? (
          <g transform="translate(1420, 280) scale(1.1)">
            <Bolt />
          </g>
        ) : null}
        {/* Rain */}
        {new Array(80).fill(0).map((_, i) => {
          const x = ((i * 157) % 1960) + (i % 2) * 40;
          const y = ((i * 89 + frame * 28) % 2600) - 800;
          return (
            <line
              key={i}
              x1={x}
              y1={y}
              x2={x - 18}
              y2={y + 50}
              stroke="#9fb4d6"
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.6}
            />
          );
        })}
        <Sea y={720} color="#2d5d80" phase={frame * 6} amp={40} seed={71} />
        <g transform={`translate(520, ${760 + bob(0)}) rotate(${tilt(0)})`}>
          <Ship seed={50} />
        </g>
        <g
          transform={`translate(1350, ${780 + bob(20) + interpolate(frame, [140, 230], [0, 380], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.quad) })}) rotate(${tilt(20) + interpolate(frame, [130, 230], [0, 40], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`}
        >
          <Ship seed={60} broken />
        </g>
        <Sea y={850} color="#22496a" phase={-frame * 9} amp={45} seed={72} />
        <Sea y={960} color="#1b3a57" phase={frame * 12} amp={35} seed={73} />
        <rect
          x={-600}
          y={-1200}
          width={3120}
          height={4000}
          fill="#ffffff"
          opacity={Math.max(flashA, flashB)}
        />
      </Stage>
      <Audio
        name="SFX hujan"
        src={staticFile("audio/sfx_rain.mp3")}
        volume={0.45}
      />
      <Audio
        name="SFX angin"
        src={staticFile("audio/sfx_wind.mp3")}
        volume={0.5}
      />
      <Audio
        name="SFX ombak badai"
        src={staticFile("audio/sfx_waves.mp3")}
        loop
        volume={0.55}
      />
      <Audio
        name="SFX guntur 1"
        src={staticFile("audio/sfx_thunder.mp3")}
        from={30}
        volume={0.9}
      />
      <Audio
        name="SFX guntur 2"
        src={staticFile("audio/sfx_thunder.mp3")}
        from={120}
        volume={1}
      />
      <Audio
        name="SFX kapal pecah"
        src={staticFile("audio/sfx_ship_break.mp3")}
        from={140}
        volume={0.8}
      />
      <Audio
        name="Narasi badai"
        src={staticFile("audio/n05_badai.mp3")}
        from={1.8 * fps}
      />
      <Caption delay={1.6 * fps}>
        Athena murka. Dalam perjalanan pulang, <br />
        badai dahsyat menghancurkan kapal-kapalnya.
      </Caption>
    </AbsoluteFill>
  );
};

const ROCK_LEFT =
  "M 660 900 L 730 700 L 820 640 L 910 660 L 960 615 L 940 700 L 975 780 L 950 900 Z";
const ROCK_RIGHT =
  "M 950 900 L 975 780 L 940 700 L 960 615 L 1010 600 L 1100 650 L 1180 720 L 1260 900 Z";

/* 6. Saved onto the rock, Ajax boasts */
export const RockScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Stage>
        <FeltBoard color="#3b4f6a" />
        <Felt
          d="M 1350 170 C 1350 90 1520 70 1560 140 C 1620 70 1780 90 1780 170 C 1860 180 1860 250 1780 250 L 1370 250 C 1290 250 1290 180 1350 170 Z"
          fill="#56647e"
          seed={27}
          inset={0.92}
        />
        <Sea y={760} color="#2d5d80" phase={frame * 3} amp={30} seed={74} />
        <Felt d={ROCK_LEFT} fill="#7b7f88" seed={28} inset={0.92} />
        <Felt d={ROCK_RIGHT} fill="#858993" seed={29} inset={0.92} />
        <g transform="translate(840, 665) scale(0.62)">
          <Ajax
            pose={frame > 7.1 * fps ? "raise" : "proud"}
            mouth={frame > 7.1 * fps && frame < 9.7 * fps ? "shout" : "smirk"}
          />
        </g>
        <Sea y={880} color="#22496a" phase={-frame * 4} amp={30} seed={75} />
        <Sea y={980} color="#1b3a57" phase={frame * 5} amp={25} seed={76} />
      </Stage>
      <Speech x={1080} y={250} vx={470} vy={700} delay={7.2 * fps}>
        “Aku selamat, walau para dewa menentangku!”
      </Speech>
      <Audio
        name="SFX ombak"
        src={staticFile("audio/sfx_waves.mp3")}
        loop
        volume={0.5}
      />
      <Audio
        name="Narasi batu"
        src={staticFile("audio/n06_batu.mp3")}
        from={0.5 * fps}
      />
      <Audio
        name="Dialog Ajax membual"
        src={staticFile("audio/d06_ajax.mp3")}
        from={7.2 * fps}
      />
      <Caption delay={0.3 * fps}>
        Poseidon menyelamatkannya ke sebuah batu karang. <br />
        Tapi Ajax justru membual.
      </Caption>
    </AbsoluteFill>
  );
};

/* 7. Poseidon's trident splits the rock */
export const TridentScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hit = 3.2 * fps;
  const split = interpolate(frame, [hit, hit + 1.2 * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const fall = interpolate(frame, [hit + 0.2 * fps, hit + 2.2 * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.quad),
  });
  const shake = frame > hit && frame < hit + 12 ? Math.sin(frame * 3) * 14 : 0;
  return (
    <AbsoluteFill style={{ translate: `${shake}px 0px` }}>
      <Stage>
        <FeltBoard color="#2c3a52" />
        <Sea y={760} color="#2d5d80" phase={frame * 3} amp={30} seed={74} />
        <g
          transform={`translate(${-120 * split}, ${120 * split}) rotate(${-14 * split} 800 900)`}
        >
          <Felt d={ROCK_LEFT} fill="#7b7f88" seed={28} inset={0.92} />
        </g>
        <g
          transform={`translate(${120 * split}, ${120 * split}) rotate(${14 * split} 1100 900)`}
        >
          <Felt d={ROCK_RIGHT} fill="#858993" seed={29} inset={0.92} />
        </g>
        <g
          transform={`translate(${840 - 60 * fall}, ${665 + 500 * fall}) rotate(${70 * fall}) scale(0.62)`}
        >
          <Ajax
            pose={frame > hit ? "fall" : "raise"}
            mouth={frame > hit ? "scared" : "shout"}
          />
        </g>
        {/* The trident strikes from the sky */}
        <g
          transform={`translate(1015, ${interpolate(
            frame,
            [hit - 1.4 * fps, hit],
            [-760, 430],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.in(Easing.cubic),
            },
          )}) rotate(180) scale(0.7)`}
          opacity={interpolate(
            frame,
            [hit + 1 * fps, hit + 1.6 * fps],
            [1, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
          )}
        >
          <Trident />
        </g>
        <Sea y={880} color="#22496a" phase={-frame * 4} amp={30} seed={75} />
        <Sea y={980} color="#1b3a57" phase={frame * 5} amp={25} seed={76} />
        <rect
          x={-600}
          y={-1200}
          width={3120}
          height={4000}
          fill="#fff6d0"
          opacity={interpolate(frame, [hit, hit + 3, hit + 14], [0, 0.9, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
        />
      </Stage>
      <Speech
        x={1180}
        y={120}
        vx={440}
        vy={560}
        delay={0.4 * fps}
        color="#cfe3f5"
      >
        “Kau menantang para dewa?”
      </Speech>
      <Audio
        name="SFX ombak"
        src={staticFile("audio/sfx_waves.mp3")}
        loop
        volume={0.5}
      />
      <Audio
        name="Dialog Poseidon"
        src={staticFile("audio/d07_poseidon.mp3")}
        from={0.4 * fps}
      />
      <Audio
        name="SFX trisula"
        src={staticFile("audio/sfx_whoosh.mp3")}
        from={1.8 * fps}
      />
      <Audio
        name="SFX batu terbelah"
        src={staticFile("audio/sfx_rock_split.mp3")}
        from={3.2 * fps}
      />
      <Audio
        name="Dialog Ajax jatuh"
        src={staticFile("audio/d07_ajax.mp3")}
        from={3.4 * fps}
      />
      <Audio
        name="SFX cebur"
        src={staticFile("audio/sfx_splash.mp3")}
        from={5.1 * fps}
      />
      <Audio
        name="Narasi trisula"
        src={staticFile("audio/n07_trisula.mp3")}
        from={5.6 * fps}
      />
      <Caption delay={hit + 2.2 * fps}>
        Poseidon membelah batu itu dengan trisulanya, <br />
        dan Ajax tenggelam ditelan laut.
      </Caption>
    </AbsoluteFill>
  );
};

/* 8. Moral */
export const MoralScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  return (
    <AbsoluteFill>
      <Stage>
        <FeltBoard color="#3e2f5c" />

        {STARS.map(([x, y, r], i) => (
          <Twinkle key={i} x={x} y={y * 0.6} r={r * 0.7} seed={240 + i} />
        ))}
        <Felt
          d="M -20 2600 L -20 1040 Q 960 990 1940 1040 L 1940 2600 Z"
          fill="#30244a"
          seed={8}
          inset={0.99}
        />
        <g transform="translate(960, 1050) scale(0.9)">
          <Nemesis
            tilt={interpolate(frame, [0, 2 * fps], [-18, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.out(Easing.back(2)),
            })}
            glow={1}
          />
        </g>
      </Stage>
      <AbsoluteFill
        style={{ alignItems: "center", paddingTop: vertical ? 420 : 110 }}
      >
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 700,
            fontSize: vertical ? 76 : 92,
            color: "#f3e6c8",
            textAlign: "center",
            lineHeight: 1.1,
            textShadow: "6px 8px 0 rgba(0,0,0,0.35)",
            opacity: interpolate(frame, [0.5 * fps, 1.2 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          Kesombongan selalu <br />
          menemukan balasannya.
        </div>
        <div
          style={{
            fontFamily: titleFont,
            fontWeight: 600,
            fontSize: vertical ? 40 : 44,
            color: "#e8b8a0",
            marginTop: 24,
            opacity: interpolate(frame, [1.6 * fps, 2.2 * fps], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          Berdasarkan Odisseia, Buku IV
        </div>
      </AbsoluteFill>
      <Audio
        name="SFX lonceng"
        src={staticFile("audio/sfx_chime.mp3")}
        from={0.3 * fps}
        volume={0.6}
      />
      <Audio
        name="Suara Nemesis"
        src={staticFile("audio/d08_nemesis.mp3")}
        from={1 * fps}
      />
    </AbsoluteFill>
  );
};
