import type { Brief, Theme } from "../page/spec.ts";
import { oklch } from "../theme/color.ts";
import type { Scheme } from "./moods.ts";

type Colors = Pick<Theme, "bg" | "ink" | "accent" | "accent2">;

/** Eucalyptus and mist: neighbouring hues with little chroma, so nothing on the first screen shouts. */
const colors: Record<Scheme, Colors> = {
  light: {
    bg: oklch(0.945, 0.013, 175),
    ink: oklch(0.29, 0.03, 200),
    accent: oklch(0.63, 0.075, 165),
    accent2: oklch(0.71, 0.065, 225),
  },
  dark: {
    bg: oklch(0.235, 0.022, 205),
    ink: oklch(0.935, 0.012, 170),
    accent: oklch(0.76, 0.075, 165),
    accent2: oklch(0.68, 0.07, 228),
  },
};

/** The look of the chameleon before anyone has told it anything. */
export const restingTheme = ({ scheme, calm }: Pick<Brief, "scheme" | "calm">): Theme => ({
  t: "theme",
  mood: "at rest",
  ...colors[scheme],
  display: "grotesk",
  body: "sans",
  radius: 14,
  density: "airy",
  loudness: "normal",
  motion: calm ? "still" : "gentle",
  layout: "scroll",
  pattern: "fade",
  bead: "scales",
  finish: "matte",
  light: "day",
  shot: "perch",
  entrance: "rise",
  transition: "sweep",
});
