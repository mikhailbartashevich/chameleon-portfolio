import { DynamicDrawUsage, InstancedInterleavedBuffer, InterleavedBufferAttribute } from "three";
import type { InstancedBufferGeometry } from "three";
import { BEAD } from "../forms/BeadList.ts";
import { clamp, lerp } from "../math.ts";

/** The same timing as `flight` in glsl.ts, needed when a flight is interrupted. */
function flightProgress(morph: number, order: number, seed: number): number {
  const t = clamp(morph * 1.9 - order * 0.6 - seed * 0.3, 0, 1);
  return t * t * (3 - 2 * t);
}

export interface Stretch {
  readonly x: number;
  readonly y: number;
  readonly bead: number;
}

/** Two arrangements of the beads on the GPU: where they come from and where they go. */
export class MorphBuffers {
  readonly #from: InstancedInterleavedBuffer;
  readonly #to: InstancedInterleavedBuffer;
  readonly #seeds: ArrayLike<number>;

  constructor(start: Float32Array, seeds: ArrayLike<number>) {
    this.#from = new InstancedInterleavedBuffer(start.slice(), BEAD.stride).setUsage(
      DynamicDrawUsage,
    );
    this.#to = new InstancedInterleavedBuffer(start.slice(), BEAD.stride).setUsage(
      DynamicDrawUsage,
    );
    this.#seeds = seeds;
  }

  attachTo(geometry: InstancedBufferGeometry): void {
    for (const [prefix, buffer] of [
      ["aFrom", this.#from],
      ["aTo", this.#to],
    ] as const) {
      geometry.setAttribute(
        `${prefix}Position`,
        new InterleavedBufferAttribute(buffer, 3, BEAD.position),
      );
      geometry.setAttribute(
        `${prefix}Normal`,
        new InterleavedBufferAttribute(buffer, 3, BEAD.normal),
      );
      geometry.setAttribute(`${prefix}Info`, new InterleavedBufferAttribute(buffer, 3, BEAD.size));
    }
  }

  /** Aims the beads at a new arrangement, starting from wherever they are now. */
  retarget(next: Float32Array, morph: number, stretch?: Stretch): void {
    this.#freeze(morph);
    const to = this.#to.array as Float32Array;
    to.set(next);
    if (stretch)
      for (let i = 0; i < to.length; i += BEAD.stride) {
        to[i] = (to[i] ?? 0) * stretch.x;
        to[i + 1] = (to[i + 1] ?? 0) * stretch.y;
        to[i + BEAD.size] = (to[i + BEAD.size] ?? 0) * stretch.bead;
      }
    this.#to.needsUpdate = true;
  }

  #freeze(morph: number): void {
    const from = this.#from.array as Float32Array;
    const to = this.#to.array as Float32Array;
    this.#from.needsUpdate = true;
    if (morph >= 1) {
      from.set(to);
      return;
    }
    for (let i = 0; i < from.length; i += BEAD.stride) {
      const t = flightProgress(morph, to[i + BEAD.order] ?? 0, this.#seeds[i / BEAD.stride] ?? 0);
      for (let k = 0; k < BEAD.part; k++) from[i + k] = lerp(from[i + k] ?? 0, to[i + k] ?? 0, t);
      if (t > 0.5) from[i + BEAD.part] = to[i + BEAD.part] ?? 0;
    }
  }
}
