import React from "react";
import {
  type Camera,
  computePose,
  lerp3,
  offset3,
  onFloor,
  project,
  scale3,
  type Side,
  type Vec3,
  type VariantId,
} from "./geometry";

// Colours of the mannequin
const SKIN_NEAR = "#B9C3D1";
const SKIN_NEAR_HI = "#E4E9F0";
const SKIN_FAR = "#6E7A8D";
const SKIN_FAR_HI = "#8B96A8";
const SHIRT = "#46536B";
const SHIRT_HI = "#62718C";
const SHORTS = "#252D3C";
const SHORTS_HI = "#38435A";
const SHOE = "#E8EDF3";
const SHOE_FAR = "#9AA4B3";
const OUTLINE = "#0E131D";
const HAIR = "#232B3A";

type Seg = {
  readonly a: Vec3;
  readonly b: Vec3;
  readonly w: number;
  readonly color: string;
  readonly hi?: string;
};

type Group = readonly Seg[];

const toPath = (pts: readonly { x: number; y: number }[]) =>
  pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

// Paints a group as one smooth silhouette: outlines first, then fills,
// then a thin highlight on the upper edge of each limb for volume.
const GroupShape: React.FC<{
  readonly group: Group;
  readonly cam: Camera;
  readonly outline: number;
}> = ({ group, cam, outline }) => {
  const segs = group.map((s) => {
    const a = project(s.a, cam);
    const b = project(s.b, cam);
    const w = s.w * cam.scale;
    let nx = -(b.y - a.y);
    let ny = b.x - a.x;
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    if (ny > 0 || (Math.abs(ny) < 0.2 && nx > 0)) {
      nx = -nx;
      ny = -ny;
    }
    return { s, a, b, w, nx, ny };
  });
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {segs.map(({ a, b, w }, i) => (
        <path
          key={`o${i}`}
          d={toPath([a, b])}
          stroke={OUTLINE}
          strokeWidth={w + outline * 2}
        />
      ))}
      {segs.map(({ s, a, b, w }, i) => (
        <path
          key={`f${i}`}
          d={toPath([a, b])}
          stroke={s.color}
          strokeWidth={w}
        />
      ))}
      {segs.map(({ s, a, b, w, nx, ny }, i) =>
        s.hi ? (
          <path
            key={`h${i}`}
            d={toPath([
              { x: a.x + nx * w * 0.2, y: a.y + ny * w * 0.2 },
              { x: b.x + nx * w * 0.2, y: b.y + ny * w * 0.2 },
            ])}
            stroke={s.hi}
            strokeWidth={w * 0.32}
            opacity={0.65}
          />
        ) : null,
      )}
    </g>
  );
};

const armGroup = (side: Side, near: boolean): Group => {
  const skin = near ? SKIN_NEAR : SKIN_FAR;
  const hi = near ? SKIN_NEAR_HI : SKIN_FAR_HI;
  const fingers: Seg[] = side.fingerTips.map((tip) => ({
    a: side.palmEnd,
    b: tip,
    w: side.fingerTips.length > 1 ? 2.6 : 6.4,
    color: skin,
  }));
  return [
    { a: side.shoulder, b: side.elbow, w: 11.5, color: skin, hi },
    { a: side.elbow, b: side.wrist, w: 9.5, color: skin, hi },
    { a: side.wrist, b: side.palmEnd, w: 7.6, color: skin },
    ...fingers,
    {
      a: lerp3(side.wrist, side.palmEnd, 0.3),
      b: side.thumbTip,
      w: 3.2,
      color: skin,
    },
  ];
};

const legGroup = (side: Side, near: boolean): Group => {
  const skin = near ? SKIN_NEAR : SKIN_FAR;
  const hi = near ? SKIN_NEAR_HI : SKIN_FAR_HI;
  const shoe = near ? SHOE : SHOE_FAR;
  return [
    { a: side.hip, b: side.knee, w: 15, color: SHORTS, hi: SHORTS_HI },
    { a: side.knee, b: side.ankle, w: 10.5, color: skin, hi },
    { a: side.heel, b: side.toe, w: 7.5, color: shoe },
  ];
};

export type MuscleTarget = "chest" | "triceps" | "biceps" | "forearm";

const muscleSegments = (
  target: MuscleTarget,
  pose: ReturnType<typeof computePose>,
  side: Side,
  sideSign: 1 | -1,
): Seg[] => {
  if (target === "chest") {
    const down = scale3(pose.bodyUp, -8.5);
    const a = offset3(
      offset3(pose.shoulderMid, scale3(pose.bodyDir, -3)),
      offset3(down, [0, 0, 7 * sideSign]),
    );
    const b = offset3(
      offset3(pose.shoulderMid, scale3(pose.bodyDir, -17)),
      offset3(down, [0, 0, 5 * sideSign]),
    );
    return [{ a, b, w: 14, color: "" }];
  }
  if (target === "forearm") {
    return [
      {
        a: lerp3(side.elbow, side.wrist, 0.08),
        b: lerp3(side.elbow, side.wrist, 0.72),
        w: 8.2,
        color: "",
      },
    ];
  }
  // Upper arm: triceps on the back (the side the elbow points to),
  // biceps on the front.
  const mid = lerp3(side.shoulder, side.wrist, 0.5);
  const post = offset3(side.elbow, scale3(mid, -1));
  const l = Math.hypot(post[0], post[1], post[2]) || 1;
  const k = (target === "triceps" ? 3.2 : -3.2) / l;
  const shift = scale3(post, k);
  return [
    {
      a: offset3(lerp3(side.shoulder, side.elbow, 0.2), shift),
      b: offset3(lerp3(side.shoulder, side.elbow, 0.78), shift),
      w: 7.4,
      color: "",
    },
  ];
};

const MuscleGlow: React.FC<{
  readonly segs: Seg[];
  readonly cam: Camera;
  readonly accent: string;
  readonly intensity: number;
  readonly filterId: string;
}> = ({ segs, cam, accent, intensity, filterId }) => {
  const paths = segs.map((s) => toPath([project(s.a, cam), project(s.b, cam)]));
  return (
    <g strokeLinecap="round" fill="none">
      {paths.map((d, i) => (
        <path
          key={`g${i}`}
          d={d}
          stroke={accent}
          strokeWidth={segs[i].w * cam.scale * 1.7}
          opacity={0.55 * intensity}
          filter={`url(#${filterId})`}
        />
      ))}
      {paths.map((d, i) => (
        <path
          key={`m${i}`}
          d={d}
          stroke={accent}
          strokeWidth={segs[i].w * cam.scale}
          opacity={0.55 + 0.45 * intensity}
        />
      ))}
      {paths.map((d, i) => (
        <path
          key={`c${i}`}
          d={d}
          stroke="#FFFFFF"
          strokeWidth={segs[i].w * cam.scale * 0.28}
          opacity={0.25 + 0.35 * intensity}
        />
      ))}
    </g>
  );
};

export const PushupFigure: React.FC<{
  readonly variant: VariantId;
  readonly progress: number;
  readonly accent: string;
  readonly cam: Camera;
  readonly width: number;
  readonly height: number;
}> = ({ variant, progress, accent, cam, width, height }) => {
  const pose = computePose(variant, progress);
  const { near, far } = pose;
  const glowId = `glow-${variant}`;
  const shadowId = `shadow-${variant}`;
  const intensity = 0.35 + 0.65 * progress;
  const outline = 1.6;

  const torso: Group = [
    { a: pose.hipMid, b: pose.shoulderMid, w: 27, color: SHIRT, hi: SHIRT_HI },
    {
      a: offset3(lerp3(pose.hipMid, pose.shoulderMid, 0.82), [0, 0, 0]),
      b: pose.shoulderMid,
      w: 31,
      color: SHIRT,
    },
    { a: far.shoulder, b: near.shoulder, w: 15, color: SHIRT, hi: SHIRT_HI },
    { a: far.hip, b: near.hip, w: 18, color: SHORTS, hi: SHORTS_HI },
  ];
  const headGroup: Group = [
    { a: pose.shoulderMid, b: pose.neck, w: 9, color: SKIN_NEAR },
    {
      a: pose.head,
      b: offset3(pose.head, [0.1, 0, 0]),
      w: 22,
      color: SKIN_NEAR,
      hi: SKIN_NEAR_HI,
    },
  ];
  // Hair on the top and back of the head shows which way the face points
  const hairGroup: Group = [
    {
      a: offset3(
        pose.head,
        offset3(scale3(pose.bodyUp, 4), scale3(pose.bodyDir, -2.5)),
      ),
      b: offset3(
        pose.head,
        offset3(scale3(pose.bodyUp, 1.5), scale3(pose.bodyDir, -6)),
      ),
      w: 13,
      color: HAIR,
    },
  ];

  // Soft contact shadow: the body flattened onto the floor
  const shadowPts: [Vec3, Vec3, number][] = [
    [onFloor(pose.hipMid), onFloor(pose.shoulderMid), 30],
    [onFloor(near.ankle), onFloor(near.hip), 12],
    [onFloor(far.ankle), onFloor(far.hip), 12],
    [onFloor(near.shoulder), onFloor(near.wrist), 9],
    [onFloor(far.shoulder), onFloor(far.wrist), 9],
    [onFloor(pose.shoulderMid), onFloor(pose.head), 18],
  ];
  const shadowOpacity = 0.28 + 0.22 * progress;

  // Exercise mat on the floor
  const mat = [
    [-16, -30],
    [168, -30],
    [168, 30],
    [-16, 30],
  ].map(([x, z]) => project([x, 0, z], cam));

  const nearMuscle = muscleSegments(variant, pose, near, 1);
  const farMuscle =
    variant === "chest" ? [] : muscleSegments(variant, pose, far, -1);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
    >
      <defs>
        <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={9} />
        </filter>
        <filter id={shadowId} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation={7} />
        </filter>
      </defs>
      <path
        d={`${toPath(mat)} Z`}
        fill={accent}
        fillOpacity={0.08}
        stroke={accent}
        strokeOpacity={0.28}
        strokeWidth={2}
      />
      <g
        filter={`url(#${shadowId})`}
        strokeLinecap="round"
        opacity={shadowOpacity}
      >
        {shadowPts.map(([a, b, w], i) => (
          <path
            key={i}
            d={toPath([project(a, cam), project(b, cam)])}
            stroke="#000000"
            strokeWidth={w * cam.scale}
          />
        ))}
      </g>
      <GroupShape group={armGroup(far, false)} cam={cam} outline={outline} />
      <g opacity={0.6}>
        <MuscleGlow
          segs={farMuscle}
          cam={cam}
          accent={accent}
          intensity={intensity}
          filterId={glowId}
        />
      </g>
      <GroupShape group={legGroup(far, false)} cam={cam} outline={outline} />
      <GroupShape group={torso} cam={cam} outline={outline} />
      {variant === "chest" ? (
        <MuscleGlow
          segs={nearMuscle}
          cam={cam}
          accent={accent}
          intensity={intensity}
          filterId={glowId}
        />
      ) : null}
      <GroupShape group={headGroup} cam={cam} outline={outline} />
      <GroupShape group={hairGroup} cam={cam} outline={0} />
      <GroupShape group={legGroup(near, true)} cam={cam} outline={outline} />
      <GroupShape group={armGroup(near, true)} cam={cam} outline={outline} />
      {variant !== "chest" ? (
        <MuscleGlow
          segs={nearMuscle}
          cam={cam}
          accent={accent}
          intensity={intensity}
          filterId={glowId}
        />
      ) : null}
    </svg>
  );
};
