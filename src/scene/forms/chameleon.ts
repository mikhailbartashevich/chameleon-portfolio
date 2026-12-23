import { clamp, lerp, TAU } from "../math.ts";
import { BEAD, BeadList, PART } from "./BeadList.ts";
import type { Vec3 } from "./BeadList.ts";
import type { Form } from "./form.ts";
import { addEllipsoid, addTube, along } from "./shapes.ts";
import type { Station } from "./shapes.ts";

/**
 * A chameleon on a branch, built from tubes and ellipsoids. The head points to -x, the camera looks along -z.
 */
const HEAD_X = -2.7;
const LENGTH = 5.3;
const SIDES = [1, -1] as const;

export const EYE = {
  radius: 0.17,
  centers: SIDES.map((side): Vec3 => [-1.93, 0.56, 0.27 * side]),
};

/** Tip of the snout, where words come from. */
export const MOUTH = { x: -2.75, y: 0.12 };

const station = (
  x: number,
  y: number,
  z: number,
  halfHeight: number,
  halfWidth: number,
): Station => ({
  center: [x, y, z],
  halfHeight,
  halfWidth,
});

const TORSO: readonly Station[] = [
  station(-2.62, 0.3, 0, 0.05, 0.05), // snout
  station(-2.42, 0.34, 0, 0.17, 0.14),
  station(-2.1, 0.43, 0, 0.3, 0.23),
  station(-1.75, 0.6, 0, 0.44, 0.27), // casque
  station(-1.42, 0.62, 0, 0.5, 0.25),
  station(-1.12, 0.42, 0, 0.42, 0.27), // neck
  station(-0.65, 0.42, 0, 0.56, 0.35),
  station(0, 0.5, 0, 0.7, 0.4), // belly
  station(0.6, 0.4, 0, 0.58, 0.34),
  station(1.05, 0.17, 0, 0.34, 0.24), // hip
  station(1.42, -0.06, 0.06, 0.21, 0.17),
];

/** The spiral of the tail. */
export const TAIL = {
  x: 1.72,
  y: -1.12,
  turns: 2.35,
  startAngle: 1.35,
  outer: 0.8,
  inner: 0.13,
  stations: 26,
};

/** The tail curls into a spiral in front of the branch. */
export function tailStations(): Station[] {
  return Array.from({ length: TAIL.stations + 1 }, (_, i) => {
    const t = i / TAIL.stations;
    const radius = lerp(TAIL.outer, TAIL.inner, t ** 0.85);
    const angle = TAIL.startAngle - t * TAIL.turns * TAU;
    const thickness = lerp(0.155, 0.05, t);
    return station(
      TAIL.x + Math.cos(angle) * radius,
      TAIL.y + Math.sin(angle) * radius,
      0.2 + t * 0.16,
      thickness,
      thickness * 0.9,
    );
  });
}

const frontLeg = (side: number): Station[] => [
  station(-0.72, 0.2, 0.22 * side, 0.19, 0.17),
  station(-1, -0.16, 0.5 * side, 0.13, 0.12),
  station(-1.12, -0.36, 0.5 * side, 0.11, 0.1),
  station(-0.98, -0.66, 0.24 * side, 0.09, 0.09),
  station(-0.9, -0.76, 0.12 * side, 0.09, 0.1),
];

const hindLeg = (side: number): Station[] => [
  station(0.62, 0.22, 0.2 * side, 0.22, 0.18),
  station(0.98, -0.14, 0.48 * side, 0.14, 0.13),
  station(1.02, -0.36, 0.48 * side, 0.11, 0.1),
  station(0.72, -0.64, 0.24 * side, 0.09, 0.09),
  station(0.62, -0.76, 0.12 * side, 0.09, 0.1),
];

/** Two bundles of toes that close around the branch like tongs. */
function addFoot(beads: BeadList, x: number, side: number, pitch: number, part: number) {
  for (const toe of [-0.1, 0.1])
    addEllipsoid(beads, [x + toe, -0.84, 0.1 * side], [0.075, 0.13, 0.1], pitch, part);
}

/** The long closed smile, which is most of what makes the face read as a chameleon. */
function addMouth(beads: BeadList, side: number, pitch: number) {
  const count = 26;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    beads.add({
      position: [
        lerp(-2.6, -1.72, t),
        lerp(0.24, 0.29, t) - Math.sin(t * Math.PI) * 0.05,
        lerp(0.07, 0.27, Math.sqrt(t)) * side,
      ],
      normal: [0, -0.2, side],
      size: pitch * 0.34,
      part: PART.dark,
    });
  }
}

function addCrest(beads: BeadList, spine: readonly Station[], pitch: number) {
  const count = 46;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const { center, halfHeight } = along(spine, lerp(0.105, 0.285, t));
    beads.add({
      position: [center[0], center[1] + halfHeight + pitch * 0.12, 0],
      normal: [0.25, 1, 0],
      size: pitch * lerp(1.05, 0.5, t),
    });
  }
}

/** Height of the branch, which reaches past both edges of an ultrawide screen. */
export const BRANCH = { y: -0.86, reach: 16, stations: 34 };

function addBranch(beads: BeadList, pitch: number) {
  const stations = Array.from({ length: BRANCH.stations }, (_, i) => {
    const x = lerp(-BRANCH.reach, BRANCH.reach, i / (BRANCH.stations - 1));
    const radius = 0.105 + Math.sin(i * 2.1) * 0.012;
    return station(
      x,
      BRANCH.y + Math.sin(x * 0.55) * 0.05,
      Math.sin(x * 0.4) * 0.05,
      radius,
      radius,
    );
  });
  addTube(beads, { stations, pitch, part: PART.branch });
}

function assemble(pitch: number): BeadList {
  const beads = new BeadList();
  const spine = [...TORSO, ...tailStations()];
  const alongTail = (t: number) => (t * (spine.length - 1) - TORSO.length) / TAIL.stations;
  addTube(beads, {
    stations: spine,
    pitch,
    tapered: true,
    part: (t) => (alongTail(t) > 0 ? PART.tail + alongTail(t) : PART.body),
  });
  addCrest(beads, spine, pitch);
  for (const [index, side] of SIDES.entries()) {
    const [front, hind] = [PART.leg + index, PART.leg + 2 + index];
    addTube(beads, { stations: frontLeg(side), pitch: pitch * 0.72, part: front });
    addTube(beads, { stations: hindLeg(side), pitch: pitch * 0.72, part: hind });
    addFoot(beads, -0.9, side, pitch * 0.62, front);
    addFoot(beads, 0.62, side, pitch * 0.62, hind);
    addMouth(beads, side, pitch);
    addEllipsoid(
      beads,
      EYE.centers[index] as Vec3,
      [EYE.radius, EYE.radius, EYE.radius * 0.8],
      pitch * 0.55,
    );
  }
  addBranch(beads, pitch * 1.5);
  return beads;
}

/** Finds the finest beads that stay within the budget. */
function fit(count: number): BeadList {
  let [tooFine, best] = [0.02, 0.4];
  let beads = assemble(best);
  for (let i = 0; i < 12; i++) {
    const pitch = (tooFine + best) / 2;
    const attempt = assemble(pitch);
    if (attempt.length > count) tooFine = pitch;
    else [best, beads] = [pitch, attempt];
  }
  return beads;
}

function build(count: number): Float32Array {
  const packed = fit(count).pack(count);
  // Color runs from the snout to the tail.
  for (let i = 0; i < packed.length; i += BEAD.stride)
    packed[i + BEAD.order] = clamp(((packed[i] ?? 0) - HEAD_X) / LENGTH, 0, 1);
  return packed;
}

export const chameleon: Form = {
  build,
  extent: { width: 5.5, height: 3.2 },
  center: -0.32,
  // Chameleons rock back and forth, like a leaf in the wind.
  pose: ({ time, pointer }) => {
    const sway = Math.sin(time * 0.8) * 0.045;
    return [0.1 + pointer.ndcY * 0.06, 0.42 + pointer.ndcX * 0.16 + sway, sway * 0.4];
  },
  swell: 0,
  reactsToPointer: true,
};
