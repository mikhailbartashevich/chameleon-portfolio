import type { Mouth } from "../scene/Stage.ts";
import { clamp } from "../scene/math.ts";

const MARGIN = 16;
/** Room for the header above and the form below. */
const [HEADER, DOCK] = [60, 96];
/** Height of the head above the mouth and length of the body behind it, in units of the chameleon. */
const [HEAD, BODY] = [1, 5.2];
/** The chameleon sways all the time. Its words should not. */
const CALM = 28;

interface Anchor {
  mouth: Mouth;
  height: number;
}
const anchors = new WeakMap<HTMLElement, Anchor>();

/** In front of the mouth if there is room, else above the head, behind the tail or under the chin. */
function placeFor({ x, y, unit }: Mouth, width: number, height: number): [x: number, y: number] {
  const inFront = x - width - MARGIN;
  if (inFront >= MARGIN) return [inFront, y - height];
  const above = y - unit * HEAD - height;
  if (above >= HEADER) return [x, above];
  const behind = x + unit * BODY;
  if (behind + width + MARGIN <= innerWidth) return [behind, y - unit * HEAD];
  return [x, y + unit];
}

/** Keeps a bubble next to the mouth it belongs to. */
export function anchorTo(bubble: HTMLElement, mouth: Mouth | null): void {
  bubble.toggleAttribute("data-anchored", mouth !== null);
  if (!mouth) {
    anchors.delete(bubble);
    bubble.style.translate = "";
    return;
  }
  const { offsetWidth: width, offsetHeight: height } = bubble;
  const last = anchors.get(bubble);
  if (last?.height === height && Math.hypot(last.mouth.x - mouth.x, last.mouth.y - mouth.y) < CALM)
    return;
  anchors.set(bubble, { mouth, height });

  const [x, y] = placeFor(mouth, width, height);
  const left = clamp(x, MARGIN, innerWidth - width - MARGIN);
  const top = clamp(y, HEADER, Math.max(HEADER, innerHeight - height - DOCK));
  bubble.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
}
