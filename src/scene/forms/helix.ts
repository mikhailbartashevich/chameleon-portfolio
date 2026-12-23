import { lerp, TAU } from "../math.ts";
import { BeadList } from "./BeadList.ts";
import type { Vec3 } from "./BeadList.ts";
import type { Form } from "./form.ts";

const RADIUS = 1.25;
const HALF_HEIGHT = 4.6;
const TURNS = 3.2;
const RIBBON = { beads: 9, width: 0.95 };

/** Two strands that climb: time, for the experience section. */
export const helix: Form = {
  build(count) {
    const beads = new BeadList();
    const rows = Math.ceil(count / RIBBON.beads / 2);
    for (let i = 0; i < count; i++) {
      const strand = i % 2;
      const cell = Math.floor(i / 2);
      const row = Math.floor(cell / RIBBON.beads);
      const across = ((cell % RIBBON.beads) + (row % 2) / 2) / RIBBON.beads - 0.5;
      const t = row / rows;
      const angle = t * TAU * TURNS + strand * Math.PI;
      const outward: Vec3 = [Math.cos(angle), 0, Math.sin(angle)];
      beads.add({
        position: [
          outward[0] * RADIUS,
          lerp(HALF_HEIGHT, -HALF_HEIGHT, t) + across * RIBBON.width,
          outward[2] * RADIUS,
        ],
        normal: outward,
        size: 0.072,
        order: t,
      });
    }
    return beads.pack(count);
  },
  extent: { width: 3.6, height: 7 },
  pose: ({ time, scroll }) => [0.06, scroll * 1.6 + time * 0.12, 0.16],
  swell: 0,
  reactsToPointer: false,
};
