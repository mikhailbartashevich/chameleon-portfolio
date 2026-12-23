import type { PointerState, View } from "../frame.ts";

/** Taps on these are meant for the page and not for what is behind it. */
const CONTROLS = "a, button, input, form";

/** Last known position of the mouse or finger, translated to the world when asked. */
export class Pointer {
  #x = innerWidth * 0.3;
  #y = innerHeight * 0.6;
  #active = false;
  #taps = 0;

  constructor(signal: AbortSignal, onChange: () => void) {
    const follow = ({ clientX, clientY }: PointerEvent, active: boolean) => {
      this.#x = clientX;
      this.#y = clientY;
      this.#active = active;
      onChange();
    };
    const options = { signal, passive: true };
    // A finger is only there while it touches. A mouse is always somewhere.
    const release = (event: PointerEvent) => follow(event, event.pointerType === "mouse");
    addEventListener("pointermove", (event) => follow(event, true), options);
    addEventListener("pointerup", release, options);
    addEventListener("pointercancel", release, options);
    addEventListener(
      "pointerdown",
      (event) => {
        if (event.target instanceof Element && event.target.closest(CONTROLS)) return;
        this.#taps++;
        follow(event, true);
      },
      options,
    );
  }

  read(view: View): PointerState {
    return {
      x: this.#x * view.unit - view.width / 2,
      y: view.height / 2 - this.#y * view.unit,
      ndcX: (this.#x / innerWidth) * 2 - 1,
      ndcY: (this.#y / innerHeight) * 2 - 1,
      active: this.#active,
      taps: this.#taps,
    };
  }
}
