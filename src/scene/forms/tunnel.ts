import { TAU } from "../math.ts";
import { BeadList } from "./BeadList.ts";
import type { Form } from "./form.ts";

/** Depth of the tube. The camera stands between the two ends and looks at the far one. */
export const TUNNEL = { far: -12, length: 21 };
/** Mean circumference on a usual screen, to work out how far apart the beads sit. */
const GIRTH = 26;
const ROW_SPACING = 0.86;
const ENLARGE = 0.62;
/** On a tall screen the walls move out to the sides, so the middle keeps room for words. */
const TALLEST = 0.8;

/** The inside of a tube that flies past, for vibes with speed or space in them. */
export const tunnel: Form = {
  build(count) {
    const beads = new BeadList();
    const pitch = Math.sqrt((GIRTH * TUNNEL.length) / count / ROW_SPACING);
    const perRing = Math.round(GIRTH / pitch);
    const rings = Math.ceil(count / perRing);
    for (let i = 0; i < count; i++) {
      const ring = Math.floor(i / perRing);
      const angle = (((i % perRing) + (ring % 2) / 2) / perRing) * TAU;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const t = ring / rings;
      beads.add({
        position: [cos, sin, TUNNEL.far + t * TUNNEL.length],
        normal: [-cos, -sin, 0],
        size: pitch * 0.5,
        order: t,
      });
    }
    return beads.pack(count);
  },
  extent: { width: 1, height: 1 },
  pose: ({ pointer }) => [pointer.ndcY * 0.04, pointer.ndcX * 0.06, 0],
  swell: 0,
  flies: true,
  reactsToPointer: false,
  stretch: ({ width, height }) => ({
    x: Math.max(width, height * TALLEST) * ENLARGE,
    y: height * ENLARGE,
    bead: 1,
  }),
};
