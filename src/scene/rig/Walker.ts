import { clamp, Eased, easing, lerp } from "../math.ts";
import { CYCLE } from "./gait.ts";
import type { Gait } from "./gait.ts";

/** How far it may go from the middle of the perch. */
export interface Range {
  readonly min: number;
  readonly max: number;
}

const SPEED = 1.15;
const ARRIVED = 0.02;
/** It starts to walk before it has turned completely. */
const TURNED = 0.5;
const SHORTEST_STROLL = 0.5;
const REST = { first: 2.5, least: 2.5, most: 6 };

/** Walks along the branch: where it is told to, or for a stroll when nobody asks for anything. */
export class Walker {
  readonly #random: () => number;
  readonly #angle = new Eased(0, 5);
  readonly #stride = new Eased(0, 7);
  #x = 0;
  #target = 0;
  #thenFace: -1 | 1 | null = null;
  #phase = 0;
  #rest = REST.first;

  constructor(random: () => number = Math.random) {
    this.#random = random;
  }

  get gait(): Gait {
    return {
      x: this.#x,
      angle: this.#angle.value,
      phase: this.#phase,
      stride: this.#stride.value,
    };
  }
  /** -1 when it looks to the left, 1 to the right. */
  get facing(): -1 | 1 {
    return this.#angle.target === 0 ? -1 : 1;
  }
  get turned(): boolean {
    return Math.abs(this.#angle.value - this.#angle.target) < TURNED;
  }

  /** Once there it may turn to one side. Otherwise it keeps looking where it went. */
  goTo(x: number, thenFace: -1 | 1 | null = null): void {
    this.#target = x;
    this.#thenFace = thenFace;
  }
  face(direction: number): void {
    this.#angle.target = direction < 0 ? 0 : Math.PI;
  }

  update(step: number, range: Range, mayStroll: boolean): void {
    this.#target = clamp(this.#target, range.min, range.max);
    const gap = this.#target - this.#x;
    const wantsToMove = Math.abs(gap) > ARRIVED;
    if (wantsToMove) this.face(gap);
    else if (this.#thenFace) {
      this.face(this.#thenFace);
      this.#thenFace = null;
    } else this.#idle(step, range, mayStroll);

    this.#angle.step(step);
    this.#stride.target = wantsToMove && this.turned ? 1 : 0;
    this.#stride.step(step);
    if (!wantsToMove || !this.turned) return;
    const distance = Math.min(Math.abs(gap), SPEED * this.#stride.value * step);
    this.#x += Math.sign(gap) * distance;
    this.#phase += distance / CYCLE;
  }

  /** Back to the middle, facing left, while the beads are something else. */
  reset(step: number): void {
    this.#target = 0;
    this.#rest = REST.first;
    this.#x = lerp(this.#x, 0, easing(5, step));
    this.#angle.target = 0;
    this.#angle.step(step);
    this.#stride.target = 0;
    this.#stride.step(step);
  }

  #idle(step: number, { min, max }: Range, mayStroll: boolean): void {
    if (!mayStroll) return;
    this.#rest -= step;
    if (this.#rest > 0 || max - min < SHORTEST_STROLL) return;
    this.#rest = lerp(REST.least, REST.most, this.#random());
    this.goTo(lerp(min, max, this.#random()));
  }
}
