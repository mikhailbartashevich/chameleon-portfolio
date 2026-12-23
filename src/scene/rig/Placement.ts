import type { Object3D } from "three";
import type { Form } from "../forms/form.ts";
import type { Frame, View } from "../frame.ts";
import { Eased } from "../math.ts";

interface Spot {
  x: number;
  y: number;
  scale: number;
}

const GLIDE = 4.5;
const TURN = 4;

/** Where the form has to be to fill its perch. */
function spotFor(form: Form, perch: Element | null, view: View): Spot {
  if (form.stretch || !perch) return { x: 0, y: 0, scale: 1 };
  const { left, top, width, height } = perch.getBoundingClientRect();
  const scale = Math.min(width / form.extent.width, height / form.extent.height) * view.unit;
  return {
    x: (left + width / 2) * view.unit - view.width / 2,
    y: view.height / 2 - (top + height / 2) * view.unit - (form.center ?? 0) * scale,
    scale,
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

  constructor(object: Object3D) {
    this.#object = object;
  }

  update(form: Form, perch: Element | null, frame: Frame): void {
    const spot = spotFor(form, perch, frame.view);
    const { position, scale, rotation } = this.#object;
    const { x, y, scale: size } = this.#offset;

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

  /** Where a point of the object is in the window, in CSS pixels, and how large one unit is there. */
  toWindow({ x, y }: { x: number; y: number }, view: View): { x: number; y: number; unit: number } {
    const { position, scale, rotation } = this.#object;
    return {
      x: (position.x + x * scale.x * Math.cos(rotation.y) + view.width / 2) / view.unit,
      y: (view.height / 2 - position.y - y * scale.y) / view.unit,
      unit: scale.x / view.unit,
    };
  }

  /** World coordinates in the space of the object, near enough for a form that faces the camera. */
  toLocal(x: number, y: number): { x: number; y: number } {
    const { position, scale, rotation } = this.#object;
    return { x: (x - position.x) / scale.x / Math.cos(rotation.y), y: (y - position.y) / scale.y };
  }
}
