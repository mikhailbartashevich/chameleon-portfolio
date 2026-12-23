import { contrast, ground, mix, readable } from "./color.ts";
import type { Theme } from "../page/spec.ts";

export interface Tokens {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accent2: string;
  "accent-text": string;
  "on-accent": string;
}

/** The composer proposes colors. This decides what is legible. */
export function resolveTokens(theme: Theme): Tokens {
  const { accent, accent2 } = theme;
  const bg = ground(theme.bg);
  const ink = readable(theme.ink, bg, 7);
  const surface = mix(bg, ink, 0.05);
  const onBoth = (color: string) => readable(readable(color, surface, 4.6), bg, 4.6);
  const onAccent =
    [bg, ink, "#ffffff", "#000000"].find((c) => contrast(c, accent) >= 4.6) ?? "#000000";
  return {
    bg,
    surface,
    ink,
    muted: onBoth(mix(ink, bg, 0.32)),
    line: mix(bg, ink, 0.2),
    accent,
    accent2,
    "accent-text": onBoth(accent),
    "on-accent": onAccent,
  };
}
