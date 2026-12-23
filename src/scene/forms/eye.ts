import { clamp } from "../math.ts";
import { BeadList, PART } from "./BeadList.ts";
import type { Form } from "./form.ts";
import { onSphere } from "./shapes.ts";

const RADIUS = 1.45;
/** Angles from the middle of the pupil: the pupil itself, then the bright ring around it. */
const [PUPIL, IRIS] = [0.34, 0.5];
/** The lid is a turret: it reaches forward and ends in a rim around the pupil. */
const TURRET = { reach: 0.42, width: 0.95 };
const FOLDS = { count: 13, depth: 0.045 };
const GLINT = { beads: 90, x: -0.17, y: 0.2, radius: 0.1 };

/** The eye of the chameleon from very close. It reads along: it looks at the pointer, or at the text. */
export const eye: Form = {
  build(count) {
    const beads = new BeadList();
    const skin = count - GLINT.beads;
    for (let i = 0; i < skin; i++) {
      // Rings of beads around the line of sight.
      const [x, z, y] = onSphere(i, skin);
      const angle = Math.acos(clamp(z, -1, 1));
      const isPupil = angle < PUPIL;
      const forward = TURRET.reach * Math.exp(-((angle / TURRET.width) ** 2));
      const fold = Math.sin(angle * FOLDS.count * 2) * FOLDS.depth;
      const radius = RADIUS + (isPupil ? forward * 0.86 : forward + (angle > IRIS ? fold : 0.03));
      beads.add({
        position: [x * radius, y * radius, z * radius],
        normal: [x, y, z],
        size: isPupil ? 0.042 : 0.05,
        order: angle < IRIS ? 1 : clamp((angle - IRIS) / (Math.PI - IRIS), 0, 1) * 0.92,
        part: isPupil ? PART.dark : angle < IRIS ? PART.iris : PART.body,
      });
    }
    // Daylight in the pupil.
    for (let i = 0; i < GLINT.beads; i++) {
      const [x, y, z] = onSphere(i, GLINT.beads);
      beads.add({
        position: [
          GLINT.x + x * GLINT.radius,
          GLINT.y + y * GLINT.radius,
          RADIUS + TURRET.reach * 0.86 + z * GLINT.radius * 0.4,
        ],
        normal: [x, y, z],
        size: 0.03,
        order: 1,
        part: PART.glint,
      });
    }
    return beads.pack(count);
  },
  extent: { width: 3.9, height: 3.9 },
  pose: ({ time, scroll, pointer }) => {
    if (pointer.active) return [-pointer.ndcY * 0.5, (pointer.ndcX - 0.5) * 0.85, 0];
    // It jumps from line to line, like any eye that reads.
    const glance = Math.floor(time * 0.55 + scroll * 2);
    return [Math.sin(glance * 7.3) * 0.28, -0.5 + Math.sin(glance * 12.7) * 0.35, 0];
  },
  swell: 0,
  reactsToPointer: false,
};
