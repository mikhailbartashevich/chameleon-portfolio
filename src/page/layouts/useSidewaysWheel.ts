import { useEffect } from "react";
import type { RefObject } from "react";

/** True when the wheel still has something to scroll inside the panel under the pointer. */
function panelScrolls(target: EventTarget | null, delta: number): boolean {
  const panel = target instanceof Element ? target.closest("[data-block]") : null;
  if (!panel || panel.scrollHeight <= panel.clientHeight + 1) return false;
  const left = panel.scrollHeight - panel.clientHeight - panel.scrollTop;
  return delta > 0 ? left > 1 : panel.scrollTop > 0;
}

/** Lets an ordinary mouse wheel move a strip that runs sideways. */
export function useSidewaysWheel(strip: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const element = strip.current;
    if (!active || !element) return;
    const onWheel = (event: WheelEvent) => {
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (event.ctrlKey || sideways || panelScrolls(event.target, event.deltaY)) return;
      event.preventDefault();
      element.scrollLeft += event.deltaY;
    };
    // Not passive, because the page itself must stay where it is.
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [strip, active]);
}
