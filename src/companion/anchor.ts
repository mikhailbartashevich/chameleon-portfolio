import type { Mouth } from "../scene/Stage.ts";
import { clamp } from "../scene/math.ts";

/** Between the mouth and the bubble, and between the bubble and the edge of the window. */
const [MARGIN, EDGE] = [26, 16];
/** Room for the header above and the form below. */
const [HEADER, DOCK] = [60, 96];
/** Height of the head above the mouth and length of the body behind it, in units of the chameleon. */
const [HEAD, BODY] = [1, 5.2];
/** The pointer of the bubble starts a little below the mouth. */
const CHIN = 24;
/** The chameleon sways all the time. Its words should not. */
const CALM = 9;

/** Where the bubble goes, and on which side of the mouth that is. */
interface Place {
  x: number;
  y: number;
  side: "left" | "right" | "above" | "below" | null;
}

interface Anchor {
  mouth: Mouth;
  height: number;
}
const anchors = new WeakMap<HTMLElement, Anchor>();

/** In front of the mouth if there is room, else above the head, behind the tail or under the chin. */
function placeFor({ x, y, unit, facing }: Mouth, width: number, height: number): Place {
  const inFront = facing < 0 ? x - width - MARGIN : x + MARGIN;
  if (inFront >= EDGE && inFront + width + EDGE <= innerWidth)
    return { x: inFront, y: y - height + CHIN, side: facing < 0 ? "left" : "right" };
  const above = y - unit * HEAD - height;
  if (above >= HEADER) return { x, y: above, side: "above" };
  const behind = facing < 0 ? x + unit * BODY : x - unit * BODY - width;
  if (behind >= EDGE && behind + width + EDGE <= innerWidth)
    return { x: behind, y: y - unit * HEAD, side: null };
  return { x, y: y + unit, side: "below" };
}

/** Keeps a bubble next to the mouth it belongs to. */
export function anchorTo(bubble: HTMLElement, mouth: Mouth | null): void {
  bubble.toggleAttribute("data-anchored", mouth !== null);
  if (!mouth || bubble.hidden) {
    if (anchors.delete(bubble)) bubble.style.translate = "";
    bubble.removeAttribute("data-following");
    delete bubble.dataset.side;
    return;
  }
  const { offsetWidth: width, offsetHeight: height } = bubble;
  const last = anchors.get(bubble);
  if (last?.height === height && Math.hypot(last.mouth.x - mouth.x, last.mouth.y - mouth.y) < CALM)
    return;
  // The first place is taken at once. After that the bubble glides along.
  bubble.toggleAttribute("data-following", last !== undefined);
  anchors.set(bubble, { mouth, height });

  const { x, y, side } = placeFor(mouth, width, height);
  if (side) bubble.dataset.side = side;
  else delete bubble.dataset.side;
  const left = clamp(x, EDGE, innerWidth - width - EDGE);
  const top = clamp(y, HEADER, Math.max(HEADER, innerHeight - height - DOCK));
  bubble.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
  // The window may have pushed the bubble aside. Its pointer still aims at the mouth.
  bubble.style.setProperty("--tip-x", `${clamp(mouth.x - left, 40, width - 60)}px`);
  bubble.style.setProperty("--tip-y", `${clamp(mouth.y - top, 50, height - 14)}px`);
}
