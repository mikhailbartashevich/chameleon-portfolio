import { describe, expect, it } from "vitest";
import type { Frame, PointerState } from "../src/scene/frame.ts";
import { Petting } from "../src/scene/rig/Petting.ts";

const pointer = (over: Partial<PointerState> = {}): PointerState => ({
  x: 0,
  y: 0,
  ndcX: 0,
  ndcY: 0,
  active: true,
  taps: 0,
  ...over,
});
const frame = { step: 1 / 60 } as Frame;

function setUp() {
  let reactions = 0;
  const petting = new Petting(() => reactions++);
  const stroke = (y: number, frames = 60) => {
    for (let i = 0; i < frames; i++)
      petting.update(frame, pointer(), { x: Math.sin(i / 5) - 0.5, y });
  };
  return { petting, stroke, reactions: () => reactions };
}

describe("petting", () => {
  it("pleases once per caress, not on every frame", () => {
    const { petting, stroke, reactions } = setUp();
    stroke(0.3, 200);
    expect(reactions()).toBe(1);
    expect(petting.pleasure).toBeGreaterThan(0.4);
  });

  it("ignores a hand that passes beside the body or does not move", () => {
    const { petting, stroke, reactions } = setUp();
    stroke(3);
    for (let i = 0; i < 100; i++) petting.update(frame, pointer(), { x: 0, y: 0.3 });
    expect(reactions()).toBe(0);
    expect(petting.pleasure).toBe(0);
  });

  it("feels a tap of a finger, and calms down after it", () => {
    const { petting, reactions } = setUp();
    petting.update(frame, pointer({ taps: 1 }), { x: 0, y: 0.3 });
    expect(reactions()).toBe(1);
    for (let i = 0; i < 300; i++) petting.update(frame, pointer({ taps: 1, active: false }), null);
    expect(petting.pleasure).toBe(0);
  });
});
