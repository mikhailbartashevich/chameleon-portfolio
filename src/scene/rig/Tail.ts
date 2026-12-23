import { TAIL } from "../forms/chameleon.ts";
import { Eased } from "../math.ts";

const HELD_SECONDS = 2.6;
/** Faster in than out: it lets the tail down only when it feels safe. */
const [PULL, RELAX] = [9, 1.6];

/** Pulls the tail in when someone touches it. */
export class Tail {
  #held = 0;
  readonly #in = new Eased(0, PULL);
  readonly #out = new Eased(0, RELAX);

  /** 0 hangs down, 1 is pulled in. */
  get tuck(): number {
    return this.#held > 0 ? this.#in.value : this.#out.value;
  }

  /** The point is given in the space of the body. */
  isAt({ x, y }: { x: number; y: number }): boolean {
    return this.tuck < 0.5 && Math.hypot(x - TAIL.x, y - TAIL.y) < TAIL.outer * 1.2;
  }

  pullIn(): void {
    this.#in.value = this.tuck;
    this.#in.target = 1;
    this.#held = HELD_SECONDS;
  }

  update(step: number): void {
    if (this.#held > 0) {
      this.#held -= step;
      this.#in.step(step);
      this.#out.value = this.#in.value;
    } else this.#out.step(step);
  }
}
