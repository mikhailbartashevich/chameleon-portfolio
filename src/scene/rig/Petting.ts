import type { Frame, PointerState } from "../frame.ts";
import { clamp } from "../math.ts";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** The part of the body a hand can reach, in the units of the chameleon. */
const BODY = { x: -0.55, y: 0.3, width: 2.3, height: 1.05 };
const PER_UNIT_STROKED = 0.16;
const PER_TAP = 0.45;
const FADES_PER_SECOND = 0.24;
/** It reacts when the pleasure passes the first mark, and can react again below the second. */
const REACTS_AT = 0.4;
const RESTS_AT = 0.15;

const isOnBody = ({ x, y }: Point): boolean =>
  ((x - BODY.x) / BODY.width) ** 2 + ((y - BODY.y) / BODY.height) ** 2 < 1;

/** Turns strokes and taps on the body into pleasure, from 0 to 1. */
export class Petting {
  readonly #onReact: () => void;
  #pleasure = 0;
  #last: Point | null = null;
  #taps = 0;
  #armed = true;

  constructor(onReact: () => void) {
    this.#onReact = onReact;
  }

  get pleasure(): number {
    return this.#pleasure;
  }
  get touching(): boolean {
    return this.#last !== null;
  }

  /** The point is given in the coordinates of the body, or null when there is no body to touch. */
  update({ step }: Frame, pointer: PointerState, point: Point | null): void {
    const tapped = pointer.taps !== this.#taps;
    this.#taps = pointer.taps;
    const reached = point && (pointer.active || tapped) && isOnBody(point) ? point : null;
    const stroked =
      reached && this.#last ? Math.hypot(reached.x - this.#last.x, reached.y - this.#last.y) : 0;
    this.#last = reached;

    const gained = stroked * PER_UNIT_STROKED + (reached && tapped ? PER_TAP : 0);
    this.#pleasure = clamp(this.#pleasure + gained, 0, 1);
    if (this.#armed && this.#pleasure >= REACTS_AT) {
      this.#armed = false;
      this.#onReact();
    }
    this.#pleasure = Math.max(0, this.#pleasure - step * FADES_PER_SECOND);
    if (this.#pleasure <= RESTS_AT) this.#armed = true;
  }
}
