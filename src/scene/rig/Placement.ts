import { Vector3 } from "three";
import type { Object3D } from "three";
import type { Form } from "../forms/form.ts";
import type { Frame, View } from "../frame.ts";
import { Eased } from "../math.ts";

interface Spot {
  x: number;
  y: number;
  scale: number;
  /** Free units on each side. */
  room: number;
}

const GLIDE = 4.5;
const TURN = 4;

/** Where the form has to be to fill its perch. */
function spotFor(form: Form, perch: Element | null, view: View): Spot {
  if (form.stretch || !perch) return { x: 0, y: 0, scale: 1, room: 0 };
  const { left, top, width, height } = perch.getBoundingClientRect();
  const scale = Math.min(width / form.extent.width, height / form.extent.height) * view.unit;
  return {
    x: (left + width / 2) * view.unit - view.width / 2,
    y: view.height / 2 - (top + height / 2) * view.unit - (form.center ?? 0) * scale,
    scale,
    room: ((width * view.unit) / scale - form.extent.width) / 2,
  };
}

/**
 * Keeps an object on its perch, an element on the page. Scrolling is followed exactly.
 * When the perch changes, the distance to the new one melts away.
 */
export class Placement {
  readonly #object: Object3D;
  readonly #offset = { x: new Eased(0, GLIDE), y: new Eased(0, GLIDE), scale: new Eased(0, GLIDE) };
  readonly #turn = [new Eased(0, TURN), new Eased(0, TURN), new Eased(0, TURN)] as const;
  #key: unknown = undefined;
  #room = 0;

  constructor(object: Object3D) {
    this.#object = object;
  }

  update(form: Form, perch: Element | null, frame: Frame): void {
    const spot = spotFor(form, perch, frame.view);
    const { position, scale, rotation } = this.#object;
    const { x, y, scale: size } = this.#offset;
    this.#room = spot.room;

    const key = form.stretch ?? perch;
    if (key !== this.#key) {
      const first = this.#key === undefined;
      x.value = first ? 0 : position.x - spot.x;
      y.value = first ? 0 : position.y - spot.y;
      size.value = first ? 0 : scale.x - spot.scale;
      this.#key = key;
    }
    position.set(spot.x + x.step(frame.step), spot.y + y.step(frame.step), 0);
    scale.setScalar(spot.scale + size.step(frame.step));

    const pose = form.pose(frame);
    const [rx, ry, rz] = this.#turn;
    [rx.target, ry.target, rz.target] = pose;
    rotation.set(rx.step(frame.step), ry.step(frame.step), rz.step(frame.step));
    this.#object.updateMatrixWorld();
  }

  /** True until the object has arrived at its perch. */
  get travelling(): boolean {
    return !Object.values(this.#offset).every(({ settled }) => settled);
  }

  /** False when the form has scrolled off the screen. */
  isVisible(form: Form, view: View): boolean {
    const { position, scale } = this.#object;
    return (
      Boolean(form.stretch) ||
      Math.abs(position.y) - form.extent.height * scale.x * 0.75 < view.height / 2
    );
  }

  /** Units of the form that are free on each side of it on its perch. */
  get room(): number {
    return this.#room;
  }

  /** Where a point of the object is in the window, in CSS pixels, and how large one unit is there. */
  toWindow(
    { x, y }: { x: number; y: number },
    { width, height, unit, distance }: View,
  ): { x: number; y: number; unit: number } {
    const point = this.#object.localToWorld(new Vector3(x, y, 0));
    const closeness = distance / (distance - point.z);
    return {
      x: (point.x * closeness + width / 2) / unit,
      y: (height / 2 - point.y * closeness) / unit,
      unit: (this.#object.scale.x * closeness) / unit,
    };
  }

  /** What the pointer touches on the plane of the object, in its own space. */
  toLocal(x: number, y: number, { distance }: View): { x: number; y: number } {
    const eye = this.#object.worldToLocal(new Vector3(0, 0, distance));
    const target = this.#object.worldToLocal(new Vector3(x, y, 0));
    const hit = eye.lerp(target, eye.z / (eye.z - target.z));
    return { x: hit.x, y: hit.y };
  }
}
