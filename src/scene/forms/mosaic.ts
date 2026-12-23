import { clamp } from "../math.ts";
import { BeadList } from "./BeadList.ts";
import type { Form } from "./form.ts";
import { onGrid } from "./shapes.ts";

/** Edge of the square. The shader lays the picture over exactly this area. */
export const MOSAIC = { size: 3.4 };
const DOME = 0.55;

/** A square of skin that shows a picture: every bead is one point of it. */
export const mosaic: Form = {
  build(count) {
    const beads = new BeadList();
    const columns = Math.floor(Math.sqrt(count));
    // Only whole rows. The few beads left over stay hidden.
    const rows = Math.floor(count / columns);
    for (let i = 0; i < columns * rows; i++) {
      const { u, v } = onGrid(i, columns, rows);
      const height = Math.cos(u * 2.4) * Math.cos(v * 2.4) * DOME;
      beads.add({
        position: [u * MOSAIC.size, v * MOSAIC.size, height],
        normal: [Math.sin(u * 2.4) * 0.35, Math.sin(v * 2.4) * 0.35, 1],
        size: (MOSAIC.size / columns) * 0.66,
        order: clamp(u * 0.7 - v * 0.3 + 0.5, 0, 1),
      });
    }
    return beads.pack(count);
  },
  extent: { width: 3.9, height: 3.9 },
  pose: ({ time, pointer }) => [
    -pointer.ndcY * 0.22,
    -0.32 + pointer.ndcX * 0.28 + Math.sin(time * 0.5) * 0.06,
    0,
  ],
  swell: 0.05,
  reactsToPointer: true,
};
