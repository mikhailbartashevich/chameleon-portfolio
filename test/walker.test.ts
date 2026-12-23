import { describe, expect, it } from "vitest";
import { toBody, toBranch } from "../src/scene/rig/gait.ts";
import { Tail } from "../src/scene/rig/Tail.ts";
import { Walker } from "../src/scene/rig/Walker.ts";

const STEP = 1 / 60;
const range = { min: -3, max: 3 };
const walk = (walker: Walker, seconds: number, mayStroll = false, within = range) => {
  for (let t = 0; t < seconds; t += STEP) walker.update(STEP, within, mayStroll);
};

describe("walker", () => {
  it("turns to where it goes, gets there and stops", () => {
    const walker = new Walker();
    walker.goTo(2);
    walk(walker, 6);
    expect(walker.gait.x).toBeCloseTo(2, 1);
    expect(walker.facing).toBe(1);
    expect(walker.gait.stride).toBeLessThan(0.01);
    walker.goTo(-1);
    walk(walker, 6);
    expect(walker.gait.x).toBeCloseTo(-1, 1);
    expect(walker.facing).toBe(-1);
  });

  it("turns back to the visitor when asked to", () => {
    const walker = new Walker();
    walker.goTo(1, -1);
    walk(walker, 5);
    expect(walker.gait.x).toBeCloseTo(1, 1);
    expect(walker.facing).toBe(-1);
  });

  it("never leaves the branch it was given", () => {
    const walker = new Walker();
    walker.goTo(50);
    walk(walker, 10);
    expect(walker.gait.x).toBeLessThanOrEqual(3);
  });

  it("strolls when it may, and only when there is room", () => {
    const [free, busy, stuck] = [new Walker(() => 1), new Walker(() => 1), new Walker(() => 1)];
    walk(free, 6, true);
    walk(busy, 6, false);
    walk(stuck, 6, true, { min: 0, max: 0 });
    expect(free.gait.x).toBeGreaterThan(1);
    expect(busy.gait.x).toBe(0);
    expect(stuck.gait.x).toBe(0);
  });

  it("keeps the two spaces consistent, whichever way it looks", () => {
    for (const angle of [0, Math.PI]) {
      const gait = { x: 1.4, angle, phase: 0, stride: 0 };
      expect(toBody(toBranch(-2.7, gait), gait)).toBeCloseTo(-2.7);
    }
  });
});

describe("tail", () => {
  it("is pulled in quickly, held, and let down again", () => {
    const tail = new Tail();
    const wait = (seconds: number) => {
      for (let t = 0; t < seconds; t += STEP) tail.update(STEP);
    };
    expect(tail.isAt({ x: 1.7, y: -1.1 })).toBe(true);
    tail.pullIn();
    wait(0.6);
    expect(tail.tuck).toBeGreaterThan(0.95);
    expect(tail.isAt({ x: 1.7, y: -1.1 })).toBe(false);
    wait(6);
    expect(tail.tuck).toBeLessThan(0.05);
  });
});
