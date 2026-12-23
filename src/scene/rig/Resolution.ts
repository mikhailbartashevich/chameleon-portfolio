const SLOW_FRAME = 0.026;
/** Longer gaps mean the tab slept, not that the GPU is slow. */
const PAUSE = 0.25;
const PATIENCE = 45;
const LOWEST = 0.8;

/** Trades sharpness for smoothness when frames keep coming late. Never goes back up, so it cannot flicker. */
export class Resolution {
  ratio: number;
  #strikes = 0;

  constructor(limit: number) {
    this.ratio = Math.min(devicePixelRatio, limit);
  }

  observe(seconds: number): void {
    if (seconds > PAUSE) return;
    this.#strikes = seconds > SLOW_FRAME ? this.#strikes + 1 : Math.max(0, this.#strikes - 0.5);
    if (this.#strikes <= PATIENCE || this.ratio <= LOWEST) return;
    this.ratio = Math.max(LOWEST, this.ratio * 0.8);
    this.#strikes = 0;
  }
}
