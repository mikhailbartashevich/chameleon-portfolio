import { useEffect } from "react";
import type { RefObject } from "react";
import type { Block } from "../../../shared/page/spec.ts";

/**
 * Cards that slide over each other must be read to the end first. CSS cannot know how much taller than
 * the window a card is, so each card is told, and sticks by its bottom edge instead of its top.
 */
export function useStackedCards(
  stack: RefObject<HTMLElement | null>,
  active: boolean,
  blocks: readonly Block[],
): void {
  useEffect(() => {
    if (!active) return;
    const cards = [...(stack.current?.querySelectorAll<HTMLElement>("[data-block]") ?? [])];
    const measure = () => {
      const heights = cards.map((card) => card.offsetHeight);
      cards.forEach((card, i) => {
        const overhang = Math.max(0, (heights[i] ?? 0) - innerHeight);
        card.style.setProperty("--overhang", `${overhang}px`);
      });
    };
    const observer = new ResizeObserver(measure);
    for (const card of cards) observer.observe(card);
    addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      removeEventListener("resize", measure);
    };
  }, [stack, active, blocks]);
}
