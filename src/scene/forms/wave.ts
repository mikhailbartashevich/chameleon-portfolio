import { BeadList } from "./BeadList.ts";
import type { Form } from "./form.ts";
import { onGrid } from "./shapes.ts";

const SIZE = { width: 15, depth: 9 };

const heightAt = (x: number, z: number) =>
  Math.sin(x * 0.9 + z * 0.5) * 0.42 + Math.sin(z * 1.1 - x * 0.35) * 0.34;

/** A field that rolls: ground for the projects. */
export const wave: Form = {
  build(count) {
    const beads = new BeadList();
    const columns = Math.ceil(Math.sqrt(count * 2.2));
    const rows = Math.ceil(count / columns);
    const step = 0.05;
    for (let i = 0; i < count; i++) {
      const { u, v } = onGrid(i, columns, rows);
      const [x, z] = [u * SIZE.width, v * SIZE.depth];
      const height = heightAt(x, z);
      beads.add({
        position: [x, height - 0.4, z],
        normal: [
          (height - heightAt(x + step, z)) / step,
          1,
          (height - heightAt(x, z + step)) / step,
        ],
        size: 0.055,
        order: i / count,
      });
    }
    return beads.pack(count);
  },
  extent: { width: 12.5, height: 5 },
  pose: ({ pointer }) => [0.62 + pointer.ndcY * 0.04, 0.2 + pointer.ndcX * 0.08, 0],
  swell: 0.16,
  reactsToPointer: false,
};
