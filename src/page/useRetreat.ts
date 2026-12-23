import { useEffect, useRef } from "react";
import type { RefObject } from "react";

const ENOUGH = 12;

/** Steps out of the way while the visitor reads on, and comes back as soon as they turn around. */
export function useRetreat(): RefObject<HTMLDivElement | null> {
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let last = 0;
    const onScroll = ({ target }: Event) => {
      const strip = target instanceof HTMLElement ? target : null;
      const place = strip?.scrollLeft ?? scrollY;
      // The scroll inside a panel says nothing about the page.
      if (strip && strip.scrollWidth <= strip.clientWidth) return;
      if (Math.abs(place - last) < ENOUGH) return;
      const root = document.documentElement;
      const rest = strip
        ? strip.scrollWidth - strip.clientWidth - place
        : root.scrollHeight - innerHeight - place;
      element.current?.toggleAttribute("data-away", place > last && rest > ENOUGH);
      last = place;
    };
    addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => removeEventListener("scroll", onScroll, { capture: true });
  }, []);
  return element;
}
