import { useEffect } from "react";
import type { RefObject } from "react";

const CARDS = '[data-variant="cards"] .items > li';

/** Cards lean towards the pointer. One listener serves all of them. */
export function useTilt(page: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = page.current;
    if (!root) return;
    let last: HTMLElement | null = null;
    const release = () => {
      last?.style.removeProperty("--tilt-x");
      last?.style.removeProperty("--tilt-y");
      last = null;
    };
    const onMove = ({ target, clientX, clientY }: PointerEvent) => {
      const card = target instanceof Element ? target.closest<HTMLElement>(CARDS) : null;
      if (card !== last) release();
      if (!card) return;
      last = card;
      const { left, top, width, height } = card.getBoundingClientRect();
      card.style.setProperty("--tilt-y", String((clientX - left) / width - 0.5));
      card.style.setProperty("--tilt-x", String(0.5 - (clientY - top) / height));
    };
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", release);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", release);
    };
  }, [page]);
}
