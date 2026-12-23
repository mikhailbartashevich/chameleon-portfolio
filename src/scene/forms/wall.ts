import { clamp } from "../math.ts";
import { BeadList } from "./BeadList.ts";
import type { Form } from "./form.ts";
import { onGrid } from "./shapes.ts";

/** When a bead arrives, from 0 to 1, by its place on the screen. Both axes go from -0.5 to 0.5. */
type Order = (u: number, v: number) => number;

/** Skin seen from very close. Covers the screen while the next page is made. */
const createWall = (order: Order, opens: Form["opens"] = "forward"): Form => ({
  opens,
  build(count) {
    const beads = new BeadList();
    const columns = Math.ceil(Math.sqrt(count * 1.8));
    const rows = Math.ceil(count / columns);
    for (let i = 0; i < count; i++) {
      const { u, v } = onGrid(i, columns, rows);
      beads.add({
        position: [u, v, 0],
        normal: [0, 0, 1],
        size: 1 / columns,
        order: clamp(order(u, v), 0, 1),
      });
    }
    return beads.pack(count);
  },
  extent: { width: 1, height: 1 },
  pose: () => [0, 0, 0],
  swell: 0.1,
  reactsToPointer: true,
  stretch: ({ width, height }) => ({
    x: width * 1.12,
    y: height * 1.12,
    bead: Math.max(width, height * 1.4) * 0.72,
  }),
});

/** From left to right, like a page being turned. */
export const sweep = createWall((u) => u + 0.5);
/** From the edges to the middle, like a closing eye, which then opens from the middle. */
export const iris = createWall((u, v) => 1 - Math.hypot(u, v) * Math.SQRT2, "backward");
/** From the top down, each column at its own pace. */
export const rain = createWall((u, v) => {
  const delay = Math.abs(Math.sin(Math.round(u * 60) * 12.9898));
  return (0.5 - v) * 0.65 + delay * 0.35;
});
