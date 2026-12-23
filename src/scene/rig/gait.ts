/** The numbers of a walk. The shader moves the beads by them, the rig decides when. */
export const GAIT = {
  /** The body turns around this point between the legs. */
  pivot: -0.3,
  /** Half the length of a step. */
  reach: 0.2,
  lift: 0.17,
  /** Share of a cycle a foot stands still on the branch. */
  planted: 0.62,
  /** Up and down of the body, on every step and on a turn. */
  bob: 0.022,
  hop: 0.16,
} as const;

/** Distance covered in one cycle. With any other number the feet would slide. */
export const CYCLE = (2 * GAIT.reach) / GAIT.planted;

/** How a pulled in tail is held: turned up behind the body and curled tighter. */
export const TUCK = { angle: 2.3, scale: 0.6 } as const;

/** Where the chameleon is on its branch and what its legs are doing. */
export interface Gait {
  /** Distance from the middle of the perch. */
  readonly x: number;
  /** 0 faces left, half a turn faces right. */
  readonly angle: number;
  /** Cycles walked so far. */
  readonly phase: number;
  /** 0 stands, 1 walks. */
  readonly stride: number;
}

/** From the space of the branch to the space of the body, and back. */
export const toBody = (x: number, { x: walked, angle }: Gait): number =>
  (x - walked - GAIT.pivot) * Math.cos(angle) + GAIT.pivot;
export const toBranch = (x: number, { x: walked, angle }: Gait): number =>
  (x - GAIT.pivot) * Math.cos(angle) + GAIT.pivot + walked;
