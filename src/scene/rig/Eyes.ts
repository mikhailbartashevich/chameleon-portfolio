import { Group, Mesh, MeshPhysicalMaterial, SphereGeometry, Vector2, Vector3 } from "three";
import { EYE } from "../forms/chameleon.ts";
import type { Frame } from "../frame.ts";
import { clamp, Eased, easing } from "../math.ts";

const PUPIL_RADIUS = 0.085;
/** How deep the pupil sits in the turret. */
const SEAT = EYE.radius * 0.82;
const REACH = { x: 1.3, y: 1.1 };
const HIDDEN = 0.0001;
const SQUINT = 0.8;
const LOOKS_PER_SECOND = 0.5;

/** A new direction every couple of seconds, different for each eye. */
function wander(time: number, eye: number): Vector2 {
  const look = Math.floor(time * LOOKS_PER_SECOND + eye * 0.4);
  return new Vector2(Math.sin(look * 12.7 + eye) * 1.1, Math.cos(look * 7.3 + eye * 2) * 0.8);
}

/** Chameleon eyes move independently: the near one follows the pointer, the other looks around. */
export class Eyes {
  readonly group = new Group();
  readonly #open = new Eased(1, 9);
  readonly #gazes = EYE.centers.map(() => new Vector2());

  constructor() {
    const geometry = new SphereGeometry(PUPIL_RADIUS, 24, 16);
    const material = new MeshPhysicalMaterial({ color: "#060606", roughness: 0.08, clearcoat: 1 });
    this.group.add(...EYE.centers.map(() => new Mesh(geometry, material)));
  }

  /** The pointer is given in the coordinates of the body. A pleased chameleon narrows its eyes. */
  update(
    { step, time, pointer }: Frame,
    localPointer: { x: number; y: number },
    open: boolean,
    pleasure: number,
  ): void {
    this.#open.target = open ? 1 : 0;
    const scale = Math.max(HIDDEN, this.#open.step(step));
    EYE.centers.forEach((center, i) => {
      const [pupil, gaze] = [this.group.children[i], this.#gazes[i]];
      if (!pupil || !gaze) return;
      const follows = i === 0 && pointer.active;
      const aim = follows
        ? new Vector2(
            clamp((localPointer.x - center[0]) * 0.8, -REACH.x, REACH.x),
            clamp((localPointer.y - center[1]) * 0.8, -REACH.y, REACH.y),
          )
        : wander(time, i);
      gaze.lerp(aim, easing(7, step));
      const direction = new Vector3(gaze.x, gaze.y, Math.sign(center[2])).normalize();
      pupil.position.set(...center).addScaledVector(direction, SEAT);
      pupil.scale.set(scale, scale * (1 - pleasure * SQUINT), scale);
    });
  }
}
