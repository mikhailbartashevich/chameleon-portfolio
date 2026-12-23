import { GOLDEN_ANGLE, lerp, TAU } from "../math.ts";
import type { BeadList, Vec3 } from "./BeadList.ts";

/** Beads overlap a little, so no gaps show between neighbours. */
const OVERLAP = 0.6;
/** Rows of a staggered grid sit closer together than the beads in a row. */
const ROW_SPACING = 0.86;

export interface Station {
  center: Vec3;
  halfHeight: number;
  halfWidth: number;
}

/** Catmull-Rom through every station, with `t` from 0 to 1. */
export function along(stations: readonly Station[], t: number): Station {
  const last = stations.length - 1;
  const at = Math.min(last - 1e-6, Math.max(0, t * last));
  const index = Math.floor(at);
  const f = at - index;
  const get = (offset: number) => stations[Math.min(last, Math.max(0, index + offset))] as Station;
  const [a, b, c, d] = [get(-1), get(0), get(1), get(2)];
  const blend = (read: (s: Station) => number) => {
    const [p0, p1, p2, p3] = [read(a), read(b), read(c), read(d)];
    return (
      0.5 *
      (2 * p1 +
        (p2 - p0) * f +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * f ** 2 +
        (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)
    );
  };
  return {
    center: [blend((s) => s.center[0]), blend((s) => s.center[1]), blend((s) => s.center[2])],
    halfHeight: blend((s) => s.halfHeight),
    halfWidth: blend((s) => s.halfWidth),
  };
}

const add = (a: Vec3, b: Vec3, scale: number): Vec3 => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
  a[2] + b[2] * scale,
];
const distance = (a: Vec3, b: Vec3): number => Math.hypot(...add(a, b, -1));
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** Angles that cut an ellipse into arcs of equal length. Equal angles would leave gaps on its flat sides. */
function evenAngles(
  halfHeight: number,
  halfWidth: number,
  count: number,
  offset: number,
): number[] {
  const steps = 96;
  const lengths = [0];
  for (let i = 1; i <= steps; i++) {
    const angle = ((i - 0.5) / steps) * TAU;
    const speed = Math.hypot(halfHeight * Math.cos(angle), halfWidth * Math.sin(angle));
    lengths.push((lengths[i - 1] ?? 0) + speed);
  }
  const total = lengths[steps] ?? 1;
  let step = 0;
  return Array.from({ length: count }, (_, j) => {
    const wanted = ((j + offset) / count) * total;
    while (step < steps - 1 && (lengths[step + 1] ?? total) < wanted) step++;
    const [from, to] = [lengths[step] ?? 0, lengths[step + 1] ?? total];
    return ((step + (wanted - from) / (to - from)) / steps) * TAU;
  });
}

interface TubeOptions {
  stations: readonly Station[];
  /** Distance between beads. */
  pitch: number;
  /** Uses smaller beads where the tube is thin. */
  tapered?: boolean;
  /** The same for the whole tube, or by the distance along it from 0 to 1. */
  part?: number | ((t: number) => number);
}

/** Lays staggered rings of beads around a tube, the way scales sit on a reptile. */
export function addTube(
  beads: BeadList,
  { stations, pitch, tapered = false, part }: TubeOptions,
): void {
  const samples = 900;
  let previous = along(stations, 0);
  let [previousTop, previousBottom] = [previous.center, previous.center];
  let travelled = 0;
  let nextRing = 0;
  let ring = 0;

  for (let i = 1; i <= samples; i++) {
    const current = along(stations, i / samples);
    const { center, halfHeight, halfWidth } = current;
    const delta = add(center, previous.center, -1);
    previous = current;

    // The tubes here bend in the xy plane, so "up" can stay in it and the rings never twist.
    const forward = add([0, 0, 0], delta, 1 / (Math.hypot(...delta) || 1));
    const flat = Math.hypot(forward[0], forward[1]) || 1;
    const up: Vec3 = [-forward[1] / flat, forward[0] / flat, 0];
    const side = cross(forward, up);

    // Measured on the outside of a bend, where rings drift apart the most.
    const [top, bottom] = [add(center, up, halfHeight), add(center, up, -halfHeight)];
    travelled += Math.max(distance(top, previousTop), distance(bottom, previousBottom));
    [previousTop, previousBottom] = [top, bottom];
    if (travelled < nextRing) continue;

    const spacing = tapered
      ? pitch * Math.min(1.15, 0.5 + Math.max(halfHeight, halfWidth) * 1.25)
      : pitch;
    nextRing = travelled + spacing * ROW_SPACING;

    const ringPart = typeof part === "function" ? part(i / samples) : part;
    const circumference = TAU * Math.sqrt((halfHeight ** 2 + halfWidth ** 2) / 2);
    const perRing = Math.max(3, Math.round(circumference / spacing));
    for (const angle of evenAngles(halfHeight, halfWidth, perRing, (ring % 2) / 2)) {
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      beads.add({
        position: add(add(center, up, halfHeight * sin), side, halfWidth * cos),
        normal: add(add([0, 0, 0], up, sin / halfHeight), side, cos / halfWidth),
        size: spacing * OVERLAP,
        part: ringPart,
      });
    }
    ring++;
  }
}

/** Point `index` of `count` on a unit sphere, evenly spread from the top down. */
export function onSphere(index: number, count: number): Vec3 {
  const y = 1 - (2 * (index + 0.5)) / count;
  const radius = Math.sqrt(1 - y * y);
  const angle = index * GOLDEN_ANGLE;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

export function addEllipsoid(
  beads: BeadList,
  center: Vec3,
  radii: Vec3,
  pitch: number,
  part?: number,
): void {
  const [a, b, c] = radii;
  const area = (4 / 3) * Math.PI * (a * b + b * c + a * c);
  const count = Math.round(area / (pitch * pitch * ROW_SPACING));
  for (let i = 0; i < count; i++) {
    const [x, y, z] = onSphere(i, count);
    beads.add({
      position: add(center, [x * a, y * b, z * c], 1),
      normal: [x / a, y / b, z / c],
      size: pitch * OVERLAP,
      part,
    });
  }
}

/** Cell `index` of a staggered grid, with both axes from -0.5 to 0.5. */
export function onGrid(index: number, columns: number, rows: number): { u: number; v: number } {
  const row = Math.floor(index / columns);
  return {
    u: lerp(-0.5, 0.5, ((index % columns) + (row % 2) / 2) / columns),
    v: lerp(-0.5, 0.5, row / rows),
  };
}
