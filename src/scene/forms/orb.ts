import { BeadList } from "./BeadList.ts";
import type { Form } from "./form.ts";
import { onSphere } from "./shapes.ts";

const RADIUS = 1.55;

/** One uneven, slowly turning body: for the quiet sections. */
export const orb: Form = {
  build(count) {
    const beads = new BeadList();
    for (let i = 0; i < count; i++) {
      const normal = onSphere(i, count);
      const [x, y, z] = normal;
      const radius = RADIUS + Math.sin(x * 4 + y * 3) * 0.12 + Math.sin(z * 5 - y * 4) * 0.1;
      beads.add({
        position: [x * radius, y * radius, z * radius],
        normal,
        size: 0.05,
        order: (1 - y) / 2,
      });
    }
    return beads.pack(count);
  },
  extent: { width: 3.7, height: 3.7 },
  pose: ({ time, scroll, pointer }) => [pointer.ndcY * 0.2, scroll * 1.2 + time * 0.16, 0],
  swell: 0,
  reactsToPointer: true,
};
