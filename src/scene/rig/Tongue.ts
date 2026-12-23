import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { clamp } from "../math.ts";

interface Point {
  readonly x: number;
  readonly y: number;
}

const LONGEST = 5;
const SECONDS = { aim: 0.28, out: 0.13, stick: 0.05, back: 0.26 };
const DEPTH = 0.05;
const UP = new Vector3(0, 1, 0);

/** A fly appears where the visitor taps, and the tongue takes it. */
export class Tongue {
  readonly group = new Group();
  readonly #rope: Mesh;
  readonly #tip: Mesh;
  readonly #fly: Mesh;
  #target: Point | null = null;
  #time = 0;

  constructor() {
    const pink = new MeshPhysicalMaterial({ color: "#e4576f", roughness: 0.25, clearcoat: 1 });
    const black = new MeshPhysicalMaterial({ color: "#0b0b0d", roughness: 0.2, clearcoat: 1 });
    // One unit long and standing on its end, so the scale is its length.
    const rope = new CylinderGeometry(0.03, 0.045, 1, 12).translate(0, 0.5, 0);
    this.#rope = new Mesh(rope, pink);
    this.#tip = new Mesh(new SphereGeometry(0.095, 20, 14), pink);
    this.#fly = new Mesh(new SphereGeometry(0.06, 16, 12), black);
    this.group.add(this.#rope, this.#tip, this.#fly);
    this.group.visible = false;
  }

  get busy(): boolean {
    return this.#target !== null;
  }

  static reaches(mouth: Point, target: Point): boolean {
    return Math.hypot(target.x - mouth.x, target.y - mouth.y) < LONGEST;
  }

  shoot(target: Point): void {
    this.#target = target;
    this.#time = 0;
  }

  /** The mouth is given in the space of the branch. The tongue waits until the head has turned. */
  update(step: number, clock: number, mouth: Point, ready: boolean): void {
    const target = this.#target;
    this.group.visible = target !== null;
    if (!target) return;
    if (ready || this.#time > SECONDS.aim) this.#time += step;

    const { aim, out, stick, back } = SECONDS;
    const flying = clamp((this.#time - aim) / out, 0, 1);
    const returning = clamp((this.#time - aim - out - stick) / back, 0, 1);
    const reached = (1 - (1 - flying) ** 3) * (1 - returning ** 2);
    const start = new Vector3(mouth.x, mouth.y, DEPTH);
    const end = new Vector3(target.x, target.y, DEPTH);
    const tip = start.clone().lerp(end, reached);

    this.#rope.visible = this.#tip.visible = reached > 0;
    this.#rope.position.copy(start);
    this.#rope.scale.set(1, Math.max(1e-3, tip.distanceTo(start)), 1);
    this.#rope.quaternion.setFromUnitVectors(UP, end.clone().sub(start).normalize());
    this.#tip.position.copy(tip);

    const caught = flying >= 1;
    this.#fly.position.copy(caught ? tip : end);
    if (!caught)
      this.#fly.position.add(
        new Vector3(Math.sin(clock * 31) * 0.05, Math.cos(clock * 43) * 0.05, 0),
      );
    if (returning >= 1) this.#target = null;
  }

  dispose(): void {
    for (const mesh of [this.#rope, this.#tip, this.#fly]) mesh.geometry.dispose();
  }
}
