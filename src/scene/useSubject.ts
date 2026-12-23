import { useEffect, useEffectEvent } from "react";
import { projects } from "../../shared/profile.ts";
import type { ProjectId } from "../../shared/profile.ts";
import type { Block } from "../../shared/page/spec.ts";
import type { Subject } from "./beads/Picture.ts";

const PROJECT = "[data-project]";

/** The project the scene shows: the one under the pointer, else the one in the middle of the window. */
export function useSubject(blocks: readonly Block[], show: (subject: Subject) => void): void {
  const present = useEffectEvent((element: HTMLElement) =>
    show(projects[element.dataset.project as ProjectId]),
  );

  useEffect(() => {
    const items = [...document.querySelectorAll<HTMLElement>(PROJECT)];
    if (!items.length) return;
    let hovered: HTMLElement | null = null;
    const middle = () =>
      items.findLast((item) => item.getBoundingClientRect().top < innerHeight / 2) ?? items[0];
    const update = () => {
      const item = hovered ?? middle();
      if (item) present(item);
    };
    const observer = new IntersectionObserver(update, { rootMargin: "100000px 0px -50% 0px" });
    for (const item of items) observer.observe(item);
    const onPointerOver = ({ target }: PointerEvent) => {
      const item = target instanceof Element ? target.closest<HTMLElement>(PROJECT) : null;
      if (item === hovered) return;
      hovered = item;
      update();
    };
    addEventListener("pointerover", onPointerOver, { passive: true });
    return () => {
      observer.disconnect();
      removeEventListener("pointerover", onPointerOver);
    };
  }, [blocks]);
}
