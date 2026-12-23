import { describe, expect, it } from "vitest";
import { toBody, toBranch } from "../src/scene/rig/gait.ts";
import { JOINTS, restLine, Tail } from "../src/scene/rig/Tail.ts";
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
  const still = { time: 0, stride: 0, phase: 0 };
  const wait = (tail: Tail, seconds: number) => {
    for (let t = 0; t < seconds; t += STEP) tail.update(STEP, still);
  };
  const joints = (tail: Tail) =>
    Array.from({ length: JOINTS }, (_, i) => Array.from(tail.pose.slice(i * 3, i * 3 + 2)));
  const lengthOf = (points: number[][]) =>
    points.slice(1).reduce((sum, [x = 0, y = 0], i) => {
      const [fromX = 0, fromY = 0] = points[i] ?? [];
      return sum + Math.hypot(x - fromX, y - fromY);
    }, 0);

  it("lies where its beads were laid until it is touched", () => {
    const [x = 0, y = 0] = joints(new Tail()).at(-1) ?? [];
    expect(x).toBeCloseTo(restLine.at(-1)?.x ?? 0, 1);
    expect(y).toBeCloseTo(restLine.at(-1)?.y ?? 0, 1);
  });

  it("rolls up from the tip, holds, and lets go", () => {
    const tail = new Tail();
    expect(tail.isAt({ x: 1.7, y: -1.1 })).toBe(true);
    tail.rollUp();
    wait(tail, 0.25);
    const turned = (joint: number) => Math.abs(tail.pose[joint * 3 + 2] ?? 0);
    expect(turned(JOINTS - 1)).toBeGreaterThan(0.1);
    expect(turned(6)).toBeLessThan(turned(JOINTS - 1) / 5);
    wait(tail, 0.6);
    expect(tail.rolled).toBe(1);
    expect(tail.isAt({ x: 1.7, y: -1.1 })).toBe(false);
    wait(tail, 6);
    expect(tail.rolled).toBe(0);
  });

  it("never stretches, and the coil is smaller and higher than at rest", () => {
    const tail = new Tail();
    const before = joints(tail);
    tail.rollUp();
    wait(tail, 1);
    const after = joints(tail);
    expect(lengthOf(after)).toBeCloseTo(lengthOf(before));
    const lowest = (points: number[][]) => Math.min(...points.map(([, y = 0]) => y));
    expect(lowest(after)).toBeGreaterThan(lowest(before) + 0.4);
  });
});
