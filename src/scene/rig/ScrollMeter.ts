/** How far the visitor has scrolled, in screens. Counts the page and any strip that scrolls sideways. */
export class ScrollMeter {
  #sideways = 0;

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

  get screens(): number {
    return scrollY / innerHeight + this.#sideways / innerWidth;
  }
}
