import { BoxGeometry, IcosahedronGeometry, OctahedronGeometry } from "three";
import type { BufferGeometry } from "three";
import type { Theme } from "../../../shared/page/spec.ts";

/** One bead, about one unit in radius, standing on the skin with +z pointing out. */
export const beadGeometries: Record<Theme["bead"], () => BufferGeometry> = {
  // Tilted, so each scale tucks under the next.
  scales: () => new IcosahedronGeometry(1, 1).scale(1.12, 1.12, 0.42).rotateX(-0.32),
  spheres: () => new IcosahedronGeometry(0.92, 1),
  cubes: () => new BoxGeometry(1.45, 1.45, 1.45),
  shards: () => new OctahedronGeometry(1).scale(0.95, 0.95, 1.9).translate(0, 0, 0.7),
};
