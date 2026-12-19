import React from "react";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  ballAt,
  cameraY,
  gemsBetween,
  H,
  landingsBetween,
  LOOP,
  LOOP_RISE,
  PLATFORM_THICKNESS,
  platformsBetween,
  R,
  rand,
  toScreenY,
  W,
  type Gem,
  type Landing,
  type PlatformInstance,
} from "./logic";

// The whole picture is computed from the time on every frame (physics,
// camera, particles), so its layers are not editable in Studio.

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const mod = (a: number, n: number) => ((a % n) + n) % n;
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);

// ---------- Background ----------

type StarLayer = {
  factor: number; // parallax factor; factor * LOOP_RISE is the tile height
  count: number;
  minR: number;
  maxR: number;
  opacity: number;
  seed: number;
  blur?: boolean;
};

const STAR_LAYERS: StarLayer[] = [
  { factor: 0.35, count: 60, minR: 1.2, maxR: 2.6, opacity: 0.55, seed: 11 },
  { factor: 0.6, count: 40, minR: 2.2, maxR: 4.2, opacity: 0.8, seed: 23 },
  {
    factor: 0.8,
    count: 9,
    minR: 26,
    maxR: 70,
    opacity: 0.1,
    seed: 37,
    blur: true,
  },
];

const BOKEH_COLORS = ["#7d5cff", "#3cf2c8", "#ff5fa8", "#4fd3ff"];

const Stars: React.FC<{ t: number; camY: number }> = ({ t, camY }) => {
  const out: React.ReactNode[] = [];
  STAR_LAYERS.forEach((layer, li) => {
    const tile = layer.factor * LOOP_RISE;
    const shift = -layer.factor * camY;
    for (let i = 0; i < layer.count; i++) {
      const seed = layer.seed * 1000 + i;
      const x = rand(seed) * W;
      const baseY = rand(seed + 7) * tile;
      const r = layer.minR + rand(seed + 13) * (layer.maxR - layer.minR);
      // Twinkle with a whole number of cycles per loop.
      const cycles = 2 + Math.floor(rand(seed + 17) * 4);
      const tw =
        0.55 + 0.45 * Math.sin((TAU * cycles * t) / LOOP + rand(seed + 19) * TAU);
      const y0 = mod(baseY + shift, tile);
      for (let k = -1; y0 + k * tile < H + 100; k++) {
        const y = y0 + k * tile;
        if (y < -100) continue;
        out.push(
          <circle
            key={`${li}-${i}-${k}`}
            cx={x}
            cy={y}
            r={r}
            fill={layer.blur ? BOKEH_COLORS[i % BOKEH_COLORS.length] : "#ffffff"}
            opacity={layer.opacity * (layer.blur ? 1 : tw)}
            filter={layer.blur ? "url(#bokeh)" : undefined}
          />,
        );
      }
    }
  });
  return <g>{out}</g>;
};

const Aurora: React.FC<{ t: number }> = ({ t }) => {
  const p = (TAU * t) / LOOP;
  return (
    <g filter="url(#aurora)" opacity={0.55}>
      <ellipse
        cx={300 + 160 * Math.sin(p)}
        cy={520 + 120 * Math.cos(p)}
        rx={420}
        ry={300}
        fill="#5b2bd6"
        opacity={0.45}
      />
      <ellipse
        cx={800 + 140 * Math.cos(p + 1)}
        cy={1300 + 160 * Math.sin(2 * p)}
        rx={380}
        ry={340}
        fill="#0f8f9c"
        opacity={0.4}
      />
      <ellipse
        cx={520 + 200 * Math.sin(2 * p + 2)}
        cy={1750 + 60 * Math.cos(p)}
        rx={520}
        ry={220}
        fill="#b0207a"
        opacity={0.3}
      />
    </g>
  );
};

const RAIL_STEP = 130; // divides LOOP_RISE, so the rails loop too

const Rails: React.FC<{ camY: number }> = ({ camY }) => {
  const y0 = mod(-camY, RAIL_STEP);
  const dots: React.ReactNode[] = [];
  for (let k = -1; y0 + k * RAIL_STEP < H + RAIL_STEP; k++) {
    const y = y0 + k * RAIL_STEP;
    // Index of this dot in the world, so big/small dots scroll with it.
    const big = mod(Math.round((y + camY) / RAIL_STEP), 2) === 0;
    for (const x of [34, W - 34]) {
      dots.push(
        <rect
          key={`${x}-${k}`}
          x={x - (big ? 10 : 6)}
          y={y - 3}
          width={big ? 20 : 12}
          height={6}
          rx={3}
          fill="#8fe9ff"
          opacity={big ? 0.55 : 0.3}
        />,
      );
    }
  }
  return (
    <g>
      <rect x={32} y={0} width={4} height={H} fill="#8fe9ff" opacity={0.12} />
      <rect x={W - 36} y={0} width={4} height={H} fill="#8fe9ff" opacity={0.12} />
      {dots}
    </g>
  );
};

// ---------- Platforms ----------

const springDip = (s: number, amp: number) =>
  s < 0 ? 0 : amp * Math.sin(26 * s) * Math.exp(-7 * s);

const Platform: React.FC<{
  p: PlatformInstance;
  t: number;
  camY: number;
  landings: Landing[];
}> = ({ p, t, camY, landings }) => {
  let dip = 0;
  let flash = 0;
  for (const l of landings) {
    if (l.level !== p.absLevel) continue;
    const s = t - l.t;
    if (s < 0 || s > 1.2) continue;
    dip += springDip(s, p.kind === "spring" ? 30 : 16);
    flash = Math.max(flash, Math.exp(-9 * s));
  }
  const y = toScreenY(p.y, camY);
  if (y < -260 || y > H + 200) return null;
  const left = p.x - p.w / 2;
  const id = `pg-${p.kind}-${p.color.slice(1)}`;

  if (p.kind === "spring") {
    const padY = y + dip;
    const baseY = y + 78;
    const coilTop = padY + PLATFORM_THICKNESS - 6;
    const coilH = baseY - coilTop;
    const turns = 5;
    let d = `M ${p.x} ${coilTop}`;
    for (let i = 1; i <= turns * 2; i++) {
      const cx = p.x + (i % 2 === 1 ? 34 : -34);
      d += ` L ${cx} ${coilTop + (coilH * (i - 0.5)) / (turns * 2)}`;
    }
    d += ` L ${p.x} ${baseY}`;
    return (
      <g>
        <path
          d={d}
          fill="none"
          stroke="#ffd1e6"
          strokeWidth={7}
          strokeLinejoin="round"
          opacity={0.9}
        />
        <rect
          x={p.x - 70}
          y={baseY}
          width={140}
          height={22}
          rx={8}
          fill="#5b2a5f"
          stroke="#ff9fcb"
          strokeWidth={3}
        />
        <g filter="url(#glow)">
          <rect
            x={left}
            y={padY}
            width={p.w}
            height={PLATFORM_THICKNESS}
            rx={PLATFORM_THICKNESS / 2}
            fill={`url(#${id})`}
          />
        </g>
        <rect
          x={left + 14}
          y={padY + 5}
          width={p.w - 28}
          height={6}
          rx={3}
          fill="#ffffff"
          opacity={0.55 + 0.45 * flash}
        />
        <path
          d={`M ${p.x - 16} ${padY - 16} L ${p.x} ${padY - 34} L ${p.x + 16} ${padY - 16}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.75 + 0.25 * Math.sin((TAU * 5 * t) / LOOP)}
        />
      </g>
    );
  }

  const py = y + dip;
  return (
    <g>
      <g filter="url(#glow)">
        <rect
          x={left}
          y={py}
          width={p.w}
          height={PLATFORM_THICKNESS}
          rx={PLATFORM_THICKNESS / 2}
          fill={`url(#${id})`}
        />
      </g>
      <rect
        x={left + 14}
        y={py + 5}
        width={p.w - 28}
        height={6}
        rx={3}
        fill="#ffffff"
        opacity={0.45 + 0.55 * flash}
      />
      <rect
        x={left}
        y={py}
        width={p.w}
        height={PLATFORM_THICKNESS}
        rx={PLATFORM_THICKNESS / 2}
        fill="#ffffff"
        opacity={0.5 * flash}
      />
    </g>
  );
};

const PlatformGradients: React.FC = () => {
  const seen = new Set<string>();
  const defs: React.ReactNode[] = [];
  for (const p of platformsBetween(0, 0)) {
    const id = `pg-${p.kind}-${p.color.slice(1)}`;
    if (seen.has(id)) continue;
    seen.add(id);
    defs.push(
      <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.color} />
        <stop offset="1" stopColor={p.color} stopOpacity={0.55} />
      </linearGradient>,
    );
  }
  return <>{defs}</>;
};

// ---------- Gems ----------

const GemShape: React.FC<{ size: number }> = ({ size }) => {
  const w = size * 0.72;
  const h = size;
  return (
    <g>
      <path
        d={`M 0 ${-h} L ${w} ${-h * 0.25} L 0 ${h} L ${-w} ${-h * 0.25} Z`}
        fill="url(#gemFill)"
        stroke="#e9fdff"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d={`M ${-w} ${-h * 0.25} L ${w} ${-h * 0.25} M 0 ${-h} L ${-w * 0.35} ${-h * 0.25} L 0 ${h} M 0 ${-h} L ${w * 0.35} ${-h * 0.25} L 0 ${h}`}
        fill="none"
        stroke="#ffffff"
        strokeWidth={2}
        opacity={0.55}
      />
    </g>
  );
};

const GemView: React.FC<{ g: Gem; t: number; camY: number }> = ({
  g,
  t,
  camY,
}) => {
  const y = toScreenY(g.y, camY);
  if (y < -200 || y > H + 200) return null;
  const s = t - g.t;
  if (s > 0.45) return null;
  const phase = (TAU * 5 * t) / LOOP + g.index * 1.7;
  if (s < 0) {
    const bob = 7 * Math.sin(phase);
    const spin = 0.7 + 0.3 * Math.cos((TAU * 3 * t) / LOOP + g.index);
    return (
      <g transform={`translate(${g.x} ${y + bob})`}>
        <circle r={40} fill="#5ff3ff" opacity={0.16} filter="url(#glow)" />
        <g transform={`scale(${spin} 1)`}>
          <GemShape size={30} />
        </g>
      </g>
    );
  }
  // Collected: pop ring + sparks.
  const k = s / 0.45;
  const ringR = 24 + 110 * easeOut(k);
  const fade = 1 - k;
  const gemK = clamp01(s / 0.14);
  const rays: React.ReactNode[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + g.index;
    const r0 = 30 + 90 * easeOut(k);
    const r1 = r0 + 26 * fade;
    rays.push(
      <line
        key={i}
        x1={Math.cos(a) * r0}
        y1={Math.sin(a) * r0}
        x2={Math.cos(a) * r1}
        y2={Math.sin(a) * r1}
        stroke="#ffffff"
        strokeWidth={5}
        strokeLinecap="round"
        opacity={fade}
      />,
    );
  }
  return (
    <g transform={`translate(${g.x} ${y})`}>
      <circle
        r={ringR}
        fill="none"
        stroke="#7ff6ff"
        strokeWidth={8 * fade + 1}
        opacity={fade}
      />
      {rays}
      {gemK < 1 ? (
        <g transform={`scale(${1 + 1.3 * gemK})`} opacity={1 - gemK}>
          <GemShape size={30} />
        </g>
      ) : null}
    </g>
  );
};

// ---------- Landing effects ----------

const LandingFx: React.FC<{ l: Landing; t: number; camY: number }> = ({
  l,
  t,
  camY,
}) => {
  const s = t - l.t;
  if (s < 0 || s > 0.8) return null;
  const y = toScreenY(l.y, camY);
  const big = l.kind === "spring";
  const parts: React.ReactNode[] = [];
  const n = big ? 22 : 13;
  for (let i = 0; i < n; i++) {
    const seed = l.index * 977 + i * 31 + 5;
    const life = 0.45 + 0.3 * rand(seed);
    if (s > life) continue;
    const a = -Math.PI / 2 + (rand(seed + 1) - 0.5) * 2.7;
    const sp = (big ? 520 : 330) + (big ? 820 : 520) * rand(seed + 2);
    const px = l.x + Math.cos(a) * sp * s;
    const py = y - 4 + Math.sin(a) * sp * s + 0.5 * 2200 * s * s;
    const k = 1 - s / life;
    parts.push(
      <circle
        key={i}
        cx={px}
        cy={py}
        r={(4 + 7 * rand(seed + 3)) * k}
        fill={i % 3 === 0 ? "#ffffff" : l.color}
        opacity={k}
      />,
    );
  }
  const rk = clamp01(s / (big ? 0.45 : 0.35));
  return (
    <g>
      {rk < 1 ? (
        <ellipse
          cx={l.x}
          cy={y + 4}
          rx={30 + (big ? 190 : 120) * easeOut(rk)}
          ry={8 + (big ? 36 : 22) * easeOut(rk)}
          fill="none"
          stroke={l.color}
          strokeWidth={6 * (1 - rk) + 1}
          opacity={1 - rk}
        />
      ) : null}
      {parts}
    </g>
  );
};

// ---------- Ball ----------

const BALL_X0 = 300;

const Trail: React.FC<{ t: number; camY: number }> = ({ t, camY }) => {
  const items: React.ReactNode[] = [];
  const N = 16;
  for (let k = N; k >= 1; k--) {
    const tt = t - k * 0.016;
    const b = ballAt(tt);
    const f = 1 - k / (N + 1);
    items.push(
      <circle
        key={k}
        cx={b.x}
        cy={toScreenY(b.y, camY)}
        r={R * (0.25 + 0.7 * f)}
        fill={k % 2 === 0 ? "#ff9a3c" : "#ffd25a"}
        opacity={0.32 * f}
      />,
    );
  }
  return <g style={{ mixBlendMode: "screen" }}>{items}</g>;
};

const Ball: React.FC<{ t: number; camY: number; landings: Landing[] }> = ({
  t,
  camY,
  landings,
}) => {
  const b = ballAt(t);
  const y = toScreenY(b.y, camY);
  let q = 0;
  for (const l of landings) {
    q = Math.max(q, 1 - Math.abs(t - l.t) / 0.1);
  }
  q = clamp01(q);
  const squash = 0.3 * q * q;
  const speed = Math.hypot(b.vx, b.vy);
  const stretch = 1 + Math.min(0.18, speed / 14000) * (1 - q);
  const dir = (Math.atan2(b.vy, b.vx) * 180) / Math.PI;
  const spin = ((b.x - BALL_X0) / R) * (180 / Math.PI);
  return (
    <g transform={`translate(${b.x} ${y + R * squash})`}>
      <circle r={R * 1.9} fill="url(#ballHalo)" />
      <g
        transform={`scale(${1 + squash} ${1 - squash}) rotate(${dir}) scale(${stretch} ${1 / stretch}) rotate(${-dir})`}
      >
        <circle r={R} fill="url(#ballFill)" />
        <g clipPath="url(#ballClip)">
          <g transform={`rotate(${spin})`}>
            <rect x={-R} y={-9} width={2 * R} height={18} fill="#c8360b" opacity={0.75} />
            <circle cx={0} cy={0} r={11} fill="#fff1c2" opacity={0.9} />
          </g>
          <circle r={R} fill="url(#ballShade)" />
        </g>
        <ellipse
          cx={-R * 0.32}
          cy={-R * 0.4}
          rx={R * 0.32}
          ry={R * 0.2}
          fill="#ffffff"
          opacity={0.85}
          transform={`rotate(-30 ${-R * 0.32} ${-R * 0.4})`}
        />
      </g>
    </g>
  );
};

// ---------- Composition ----------

// Both audio files are exactly one loop long and wrap around, so they loop as
// seamlessly as the picture. Regenerate them with
// `python3 scripts/make_bounce_audio.py` after changing the level in logic.ts.
export const BounceLoop: React.FC = () => {
  return (
    <AbsoluteFill>
      <Audio
        name="Backsound"
        src={staticFile("audio/bounce_music.wav")}
        volume={0.5}
      />
      <Audio
        name="SFX pantulan"
        src={staticFile("audio/bounce_sfx.wav")}
        volume={1}
      />
      <Scene />
    </AbsoluteFill>
  );
};

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const m = Math.floor(t / LOOP);
  const camY = cameraY(t);

  const landings = landingsBetween(m - 1, m + 1);
  const platforms = platformsBetween(m - 1, m + 1);
  const gems = gemsBetween(m - 1, m + 1);

  // Short shake after the spring launch.
  let shakeX = 0;
  let shakeY = 0;
  for (const l of landings) {
    if (l.kind !== "spring") continue;
    const s = t - l.t;
    if (s < 0 || s > 0.5) continue;
    const a = 14 * Math.exp(-9 * s);
    shakeX += a * Math.sin(70 * s);
    shakeY += a * Math.cos(53 * s);
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0820" }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#170b3b" />
            <stop offset="0.55" stopColor="#1a1450" />
            <stop offset="1" stopColor="#081a3a" />
          </linearGradient>
          <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.75">
            <stop offset="0.55" stopColor="#000000" stopOpacity={0} />
            <stop offset="1" stopColor="#000000" stopOpacity={0.55} />
          </radialGradient>
          <radialGradient id="ballFill" cx="0.38" cy="0.32" r="0.75">
            <stop offset="0" stopColor="#fff4b8" />
            <stop offset="0.35" stopColor="#ffc23a" />
            <stop offset="0.75" stopColor="#ff7a1a" />
            <stop offset="1" stopColor="#d9420c" />
          </radialGradient>
          <radialGradient id="ballShade" cx="0.38" cy="0.32" r="0.8">
            <stop offset="0.55" stopColor="#000000" stopOpacity={0} />
            <stop offset="1" stopColor="#7a1d00" stopOpacity={0.45} />
          </radialGradient>
          <radialGradient id="ballHalo">
            <stop offset="0.4" stopColor="#ffb340" stopOpacity={0.45} />
            <stop offset="1" stopColor="#ffb340" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="gemFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#b9fbff" />
            <stop offset="0.5" stopColor="#36d6ff" />
            <stop offset="1" stopColor="#3a6bff" />
          </linearGradient>
          <clipPath id="ballClip">
            <circle r={R} />
          </clipPath>
          <PlatformGradients />
          <filter id="glow" x="-50%" y="-200%" width="200%" height="500%">
            <feGaussianBlur stdDeviation="9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="bokeh" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <filter id="aurora" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="90" />
          </filter>
        </defs>

        <rect width={W} height={H} fill="url(#sky)" />
        <Aurora t={t} />
        <Stars t={t} camY={camY} />
        <Rails camY={camY} />

        <g transform={`translate(${shakeX} ${shakeY})`}>
          {platforms.map((p) => (
            <Platform
              key={p.absLevel}
              p={p}
              t={t}
              camY={camY}
              landings={landings}
            />
          ))}
          {gems.map((g) => (
            <GemView key={g.key} g={g} t={t} camY={camY} />
          ))}
          {landings.map((l) => (
            <LandingFx key={`${l.level}-${l.t}`} l={l} t={t} camY={camY} />
          ))}
          <Trail t={t} camY={camY} />
          <Ball t={t} camY={camY} landings={landings} />
        </g>

        <rect width={W} height={H} fill="url(#vignette)" />
      </svg>
    </AbsoluteFill>
  );
};
