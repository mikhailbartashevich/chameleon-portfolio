import { Group } from "three";
import { BRANCH, MOUTH } from "../forms/chameleon.ts";
import type { Frame } from "../frame.ts";
import { Eyes } from "./Eyes.ts";
import { GAIT, toBody, toBranch } from "./gait.ts";
import type { Gait } from "./gait.ts";
import { Petting } from "./Petting.ts";
import { Tail } from "./Tail.ts";
import { Tongue } from "./Tongue.ts";
import { Walker } from "./Walker.ts";
import type { Range } from "./Walker.ts";

/** What a visitor can do to it. */
export type Touch = "petted" | "tail" | "fly";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** While it speaks it stays where it is. To listen it makes room for the talk in front of it. */
export type Attention = "free" | "speaking" | "listening";

export interface Surroundings {
  /** Where it may walk. Null while the beads are something other than a chameleon. */
  range: Range | null;
  attention: Attention;
}

/** What the shader needs to move the beads of the body. */
export interface BodyState {
  readonly gait: Gait;
  readonly tail: Float32Array<ArrayBuffer>;
  readonly pleasure: number;
}

const BRANCH_THICKNESS = 0.34;
const STEP_AWAY = 1.3;
const TALKING_SPOT = 1;
/** How it leans into the hand. */
const PURR = { speed: 11, angle: 0.022, lean: 0.07 };

/** The chameleon as an animal: it walks, looks, likes a hand, minds its tail and catches flies. */
export class Creature {
  /** The parts that are not beads. Lives in the space of the branch. */
  readonly group = new Group();
  readonly #onTouched: (touch: Touch) => void;
  readonly #eyes = new Eyes();
  readonly #walker = new Walker();
  readonly #tail = new Tail();
  readonly #tongue = new Tongue();
  readonly #petting: Petting;
  #taps = 0;
  #attention: Attention = "free";

  constructor(onTouched: (touch: Touch) => void) {
    this.#onTouched = onTouched;
    this.#petting = new Petting(() => onTouched("petted"));
    this.group.add(this.#eyes.group, this.#tongue.group);
  }

  get state(): BodyState {
    return {
      gait: this.#walker.gait,
      tail: this.#tail.pose,
      pleasure: this.#petting.pleasure,
    };
  }
  get touching(): boolean {
    return this.#petting.touching;
  }
  /** Tip of the snout in the space of the branch, and the side it points to. */
  get mouth(): Point & { facing: -1 | 1 } {
    const { gait, facing } = this.#walker;
    return { x: toBranch(MOUTH.x, gait), y: MOUTH.y, facing };
  }

  /** The point under the pointer is given in the space of the branch. */
  update(frame: Frame, point: Point, { range, attention }: Surroundings): void {
    const { step, time, pointer } = frame;
    const tapped = pointer.taps !== this.#taps;
    this.#taps = pointer.taps;

    const own = { x: toBody(point.x, this.#walker.gait), y: point.y };
    // Without motion time stands still, and there is nothing to walk or to hide.
    const moves = Number.isFinite(step);
    this.#petting.update(frame, pointer, range && own);
    if (range && tapped && moves && !this.#petting.touching) this.#answerTap(point, own, range);

    if (attention === "listening" && this.#attention !== attention) this.#comeToTalk();
    this.#attention = attention;
    if (range && moves) this.#walker.update(step, range, attention === "free" && !this.#busy);
    else this.#walker.reset(step);
    if (moves) this.#tail.update(step, { time, ...this.#walker.gait });
    const hunting = this.#tongue.busy;
    this.#tongue.update(moves ? step : 0, time, this.mouth, this.#walker.turned);
    if (hunting && !this.#tongue.busy) this.#onTouched("fly");

    const { gait } = this.#walker;
    this.#eyes.update(frame, own, range !== null, this.#petting.pleasure);
    this.#eyes.follow(gait);
  }

  /** Small movements of the whole form on top of its pose. */
  nuzzle(form: Group, time: number): void {
    const { pleasure } = this.#petting;
    form.rotation.z += Math.sin(time * PURR.speed) * PURR.angle * pleasure;
    form.rotation.x += PURR.lean * pleasure;
  }

  dispose(): void {
    this.#tongue.dispose();
  }

  get #busy(): boolean {
    return this.#tongue.busy || this.#petting.touching;
  }

  #comeToTalk(): void {
    this.#walker.goTo(Math.max(this.#walker.gait.x, TALKING_SPOT), -1);
  }

  #answerTap(point: Point, own: Point, range: Range): void {
    const { gait, facing } = this.#walker;
    if (this.#tail.isAt(own)) {
      this.#tail.rollUp();
      this.#walker.goTo(gait.x + facing * STEP_AWAY);
      this.#onTouched("tail");
      return;
    }
    const canWalk = range.max > range.min;
    if (canWalk && Math.abs(point.y - BRANCH.y) < BRANCH_THICKNESS) {
      this.#walker.goTo(point.x - GAIT.pivot);
      return;
    }
    if (this.#tongue.busy || !Tongue.reaches(this.mouth, point)) return;
    this.#walker.goTo(gait.x);
    this.#walker.face(point.x - gait.x - GAIT.pivot);
    this.#tongue.shoot(point);
  }
}
