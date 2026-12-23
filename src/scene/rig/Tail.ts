import { TAIL, tailStations } from "../forms/chameleon.ts";
import { clamp, lerp } from "../math.ts";

/** Time to roll up completely, and to let go again. */
const SECONDS = { in: 0.75, out: 2.6 };
const HELD_SECONDS = 2.4;
/** The tip starts to roll up this much earlier than the root, and is the last to let go. */
const LEAD = 1.1;
/** The first part of a rolled up tail lifts the coil behind the body, off the branch. */
const LIFT = { until: 0.13, bend: 0.95 };
/** The tail of a walking chameleon is a little tighter. */
const WALKING = 0.3;
/** Never quite still: it tightens and loosens, and small waves run down to the tip. */
const IDLE = { curl: 0.022, wave: 0.012, walkingWave: 0.03 };

const stations = tailStations();
export const JOINTS = stations.length;
/** The middle line of the tail at rest, where its beads were laid. */
export const restLine = stations.map(({ center: [x, y] }) => ({ x, y }));

const segments = restLine.slice(1).map((point, i) => {
  const from = restLine[i] ?? point;
  return {
    length: Math.hypot(point.x - from.x, point.y - from.y),
    heading: Math.atan2(point.y - from.y, point.x - from.x),
  };
});

/** From one segment to the next, always the short way round. */
const turnBetween = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** How much each joint bends at rest. */
const restBends = segments.map(({ heading }, i) =>
  i === 0 ? 0 : turnBetween(segments[i - 1]?.heading ?? heading, heading),
);

/**
 * How much each joint bends in the tightest coil the tail can make. Its turns lie against each other, so
 * the radius at any place follows from the area that everything further out on the tail needs.
 */
const tightBends = segments.map(({ length }, i) => {
  const beyond = segments
    .slice(i)
    .reduce((area, segment, j) => area + segment.length * thickness(i + j), 0);
  const radius = Math.sqrt(beyond / Math.PI + 0.012) - thickness(i) / 2;
  const t = i / segments.length;
  if (t < LIFT.until) return LIFT.bend / (LIFT.until * segments.length);
  return -length / Math.max(0.07, radius);
});

function thickness(joint: number): number {
  return (stations[joint]?.halfHeight ?? 0) * 2;
}

const smooth = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

export interface Movement {
  readonly time: number;
  /** 0 stands, 1 walks. */
  readonly stride: number;
  readonly phase: number;
}

/**
 * A chain of joints. Touched, it rolls up from the tip, the way a real one does: no part ever turns
 * as a whole, each joint only bends more than before.
 */
export class Tail {
  /** For each joint: where it is, and how far it has turned from rest. Ready for the shader. */
  readonly pose = new Float32Array(JOINTS * 3);
  #rolled = 0;
  #held = 0;

  constructor() {
    this.#bend({ time: 0, stride: 0, phase: 0 });
  }

  /** 0 hangs down, 1 is rolled up. */
  get rolled(): number {
    return this.#rolled;
  }

  /** The point is given in the space of the body. */
  isAt({ x, y }: { x: number; y: number }): boolean {
    return this.#rolled < 0.6 && Math.hypot(x - TAIL.x, y - TAIL.y) < TAIL.outer * 1.2;
  }

  rollUp(): void {
    this.#held = HELD_SECONDS + SECONDS.in;
  }

  update(step: number, movement: Movement): void {
    this.#held = Math.max(0, this.#held - step);
    const target = this.#held > 0 ? 1 : movement.stride * WALKING;
    const gap = target - this.#rolled;
    const most = step / (gap > 0 ? SECONDS.in : SECONDS.out);
    this.#rolled += clamp(gap, -most, most);
    this.#bend(movement);
  }

  #bend({ time, stride, phase }: Movement): void {
    let { x, y } = restLine[0] ?? { x: 0, y: 0 };
    let turned = 0;
    this.pose.set([x, y, 0]);
    segments.forEach(({ length, heading }, i) => {
      const t = i / segments.length;
      const tight = smooth(this.#rolled * (1 + LEAD) - LEAD * (1 - t));
      const rest = restBends[i] ?? 0;
      const curl = rest * Math.sin(time * 0.7) * IDLE.curl * t;
      const wave =
        Math.sin(time * 1.3 - t * 5) * IDLE.wave +
        Math.sin((phase - t * 0.5) * Math.PI * 2) * IDLE.walkingWave * stride;
      turned += lerp(0, (tightBends[i] ?? 0) - rest, tight) + curl + wave * (1 - tight);
      x += Math.cos(heading + turned) * length;
      y += Math.sin(heading + turned) * length;
      this.pose.set([x, y, turned], (i + 1) * 3);
    });
  }
}
