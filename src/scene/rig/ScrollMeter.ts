import { Eased } from "../math.ts";

const FASTEST = 4;

/** How far and how fast the visitor scrolls, in screens. Counts any strip that scrolls sideways too. */
export class ScrollMeter {
  readonly #speed = new Eased(0, 6);
  #sideways = 0;
  #last = 0;

  constructor(signal: AbortSignal, onScroll: () => void) {
    addEventListener(
      "scroll",
      ({ target }) => {
        this.#sideways = target instanceof Element ? target.scrollLeft : 0;
        onScroll();
      },
      // Scrolling of an inner element does not bubble, so it is caught on the way down.
      { signal, passive: true, capture: true },
    );
  }

  /** Reads both once per frame. */
  read(step: number): { screens: number; speed: number } {
    const screens = scrollY / innerHeight + this.#sideways / innerWidth;
    const moved = screens - this.#last;
    this.#last = screens;
    // A new page starts at the top. That is a jump and not a scroll.
    const speed = Number.isFinite(step) && step > 0 && Math.abs(moved) < 1 ? moved / step : 0;
    this.#speed.target = Math.max(-FASTEST, Math.min(FASTEST, speed));
    return { screens, speed: this.#speed.step(step) };
  }
}
