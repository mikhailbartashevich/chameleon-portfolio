import { useEffect } from "react";
import type { RefObject } from "react";

const RADIUS = 220;
const PUSH = 26;

interface Word {
  element: HTMLElement;
  x: number;
  y: number;
}

const canHover = () =>
  matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;

/** Words step aside for the pointer. Only transforms change, so nothing else on the page moves. */
export function useRepel(text: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = text.current;
    if (!root || !canHover()) return;
    let words: Word[] | null = null;
    let request = 0;

    // Where words are at rest, relative to the text. Measured once per size of the window.
    const measure = (box: DOMRect) =>
      [...root.querySelectorAll<HTMLElement>(".rising")].map((element) => {
        element.style.translate = "";
        const { left, top, width, height } = element.getBoundingClientRect();
        return { element, x: left - box.left + width / 2, y: top - box.top + height / 2 };
      });
    const forget = () => (words = null);

    const onMove = ({ clientX, clientY }: PointerEvent) => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(() => {
        const box = root.getBoundingClientRect();
        words ??= measure(box);
        for (const { element, x, y } of words) {
          const [dx, dy] = [box.left + x - clientX, box.top + y - clientY];
          const distance = Math.hypot(dx, dy) || 1;
          const force = Math.max(0, 1 - distance / RADIUS) ** 1.5 * PUSH;
          element.style.translate =
            force > 0.2 ? `${(dx / distance) * force}px ${(dy / distance) * force}px` : "";
          element.style.rotate = force > 0.2 ? `${(dx / distance) * force * 0.12}deg` : "";
        }
      });
    };
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("resize", forget);
    void document.fonts.ready.then(forget);
    return () => {
      cancelAnimationFrame(request);
      removeEventListener("pointermove", onMove);
      removeEventListener("resize", forget);
    };
  }, [text]);
}
