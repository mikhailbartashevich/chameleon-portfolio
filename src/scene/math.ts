export const TAU = Math.PI * 2;
/** Turning by this angle again and again spreads points evenly over a disc or a sphere. */
export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/** Share of the remaining distance to cover in `seconds`. An infinite step arrives at once. */
export const easing = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);

/** A number that glides to its target at a steady rate, whatever the frame rate. */
export class Eased {
  value: number;
  target: number;
  readonly #rate: number;

  constructor(value: number, rate: number) {
    this.value = value;
    this.target = value;
    this.#rate = rate;
  }

  get settled(): boolean {
    return Math.abs(this.target - this.value) < 0.002;
  }

  step(seconds: number): number {
    this.value = lerp(this.value, this.target, easing(this.#rate, seconds));
    return this.value;
  }
}
