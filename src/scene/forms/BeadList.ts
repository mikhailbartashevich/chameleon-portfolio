export type Vec3 = readonly [x: number, y: number, z: number];

/**
 * What a bead belongs to, so the shader can move it. Legs come in the order near front, far front,
 * near hind, far hind. A bead of the tail adds its place along the tail, from 0 to 1.
 */
export const PART = { body: 0, branch: 1, dark: 2, leg: 3, tail: 7, iris: 9, glint: 10 } as const;

/** Where each value sits in the packed array that goes to the GPU. */
export const BEAD = { position: 0, normal: 3, size: 6, order: 7, part: 8, stride: 9 } as const;

export interface Bead {
  position: Vec3;
  /** Does not need to be a unit vector. */
  normal: Vec3;
  size: number;
  /** From 0 to 1. Color and movement reach low numbers first. */
  order?: number;
  /** One of `PART`, plus the number of the leg or the place along the tail. */
  part?: number;
}

export class BeadList {
  readonly #values: number[] = [];

  get length(): number {
    return this.#values.length / BEAD.stride;
  }

  add({ position, normal, size, order = 0, part = PART.body }: Bead): void {
    const [x, y, z] = normal;
    const length = Math.hypot(x, y, z) || 1;
    this.#values.push(...position, x / length, y / length, z / length, size, order, part);
  }

  /** Copies the beads into an array for exactly `count` of them. Spare beads get no size. */
  pack(count: number): Float32Array {
    const packed = new Float32Array(count * BEAD.stride);
    for (let i = 0; i < count; i++) {
      const source = (i % this.length) * BEAD.stride;
      const target = i * BEAD.stride;
      for (let k = 0; k < BEAD.stride; k++) packed[target + k] = this.#values[source + k] ?? 0;
      if (i >= this.length) packed[target + BEAD.size] = 0;
    }
    return packed;
  }
}
