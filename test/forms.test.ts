import { describe, expect, it } from "vitest";
import { BEAD } from "../src/scene/forms/BeadList.ts";
import { forms } from "../src/scene/forms/index.ts";
import type { FormName } from "../src/scene/forms/index.ts";

const COUNT = 6_000;
const names = Object.keys(forms) as FormName[];

/** Reads one value of every bead. */
const column = (packed: Float32Array, offset: number): number[] =>
  Array.from({ length: COUNT }, (_, i) => packed[i * BEAD.stride + offset] ?? Number.NaN);

describe.each(names)("%s", (name) => {
  const packed = forms[name].build(COUNT);

  it("fills the whole budget with finite numbers", () => {
    expect(packed).toHaveLength(COUNT * BEAD.stride);
    expect(packed.every(Number.isFinite)).toBe(true);
  });

  it("points every bead outward by one unit", () => {
    const [x, y, z] = [0, 1, 2].map((axis) => column(packed, BEAD.normal + axis));
    const lengths = x!.map((_, i) => Math.hypot(x![i]!, y![i]!, z![i]!));
    expect(Math.max(...lengths.map((length) => Math.abs(length - 1)))).toBeLessThan(1e-3);
  });

  it("orders beads from 0 to 1, so color can travel", () => {
    const order = column(packed, BEAD.order);
    expect(Math.min(...order)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...order)).toBeLessThanOrEqual(1);
    expect(Math.max(...order)).toBeGreaterThan(0.9);
  });

  it("wastes few beads", () => {
    const hidden = column(packed, BEAD.size).filter((size) => size === 0).length;
    expect(hidden / COUNT).toBeLessThan(0.03);
  });
});
