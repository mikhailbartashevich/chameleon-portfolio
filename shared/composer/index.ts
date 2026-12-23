import type { Block, Brief, Part, Theme } from "../page/spec.ts";
import { oklch } from "../theme/color.ts";
import { colorWords, darkWords, hoursOfDay, lightWords, moods } from "./moods.ts";
import type { Mood, Palette } from "./moods.ts";
import { pages } from "./pages.ts";
import { restingTheme } from "./resting.ts";
import { hash, styleFrom } from "./seed.ts";

export { restingTheme };

/**
 * The composer that needs no model. It recolors the chameleon while the visitor types,
 * and makes the whole page when the free AI quota is used up or the network fails.
 */

const ESSENTIAL: readonly Block["t"][] = ["hero", "experience", "projects", "contact"];

const findMood = (vibe: string): Mood | undefined => moods.find(({ words }) => words.test(vibe));
const findHue = (vibe: string): number | undefined =>
  colorWords.find(([words]) => words.test(vibe))?.[1];

function paletteByTime({ hour, scheme }: Brief): Palette {
  const accent = hoursOfDay[Math.floor(hour / 4)] ?? hoursOfDay[0];
  return { scheme, hue: accent, chroma: 0.02, accent, accent2: (accent + 70) % 360 };
}

function paletteBySeed(seed: number, brief: Brief): Palette {
  const accent = seed % 360;
  return {
    scheme: brief.scheme,
    hue: accent,
    chroma: 0.02,
    accent,
    accent2: (accent + 60 + (seed % 120)) % 360,
  };
}

function choosePalette(brief: Brief, vibe: string): Palette {
  const base =
    findMood(vibe)?.palette ?? (vibe ? paletteBySeed(hash(vibe), brief) : paletteByTime(brief));
  const hue = findHue(vibe);
  const palette =
    hue === undefined
      ? base
      : {
          ...base,
          hue,
          accent: hue,
          accent2: (hue + 75) % 360,
          chroma: Math.max(base.chroma, 0.035),
        };
  if (darkWords.test(vibe)) return { ...palette, scheme: "dark" };
  if (lightWords.test(vibe)) return { ...palette, scheme: "light" };
  return palette;
}

function paint({
  scheme,
  hue,
  chroma,
  accent,
  accent2,
}: Palette): Pick<Theme, "bg" | "ink" | "accent" | "accent2"> {
  const dark = scheme === "dark";
  return {
    bg: oklch(dark ? 0.18 : 0.955 - chroma * 0.6, chroma, hue),
    ink: oklch(dark ? 0.95 : 0.23, Math.min(chroma, 0.03), hue),
    accent: oklch(dark ? 0.78 : 0.58, 0.18, accent),
    accent2: oklch(0.74, 0.16, accent2),
  };
}

export function composeTheme(brief: Brief): Theme {
  const vibe = brief.vibe.toLowerCase();
  const style = findMood(vibe)?.style ?? styleFrom(hash(vibe) + (vibe ? 0 : brief.hour));
  return {
    t: "theme",
    mood: vibe ? brief.vibe.slice(0, 32) : "whatever today is",
    ...paint(choosePalette(brief, vibe)),
    ...style,
    ...(brief.calm && { motion: "still" }),
  };
}

/**
 * A vibe tried on over the first screen. Only the colors and the chameleon change: new type or spacing
 * would move the buttons away from under the pointer.
 */
export function previewTheme(brief: Brief): Theme {
  const resting = restingTheme(brief);
  if (!brief.vibe.trim()) return resting;
  const { mood, bg, ink, accent, accent2, pattern, bead, finish, light } = composeTheme(brief);
  return { ...resting, mood, bg, ink, accent, accent2, pattern, bead, finish, light };
}

export function composeBlocks(brief: Brief): readonly Block[] {
  return pages[findMood(brief.vibe.toLowerCase())?.audience ?? "open"];
}

/** What a visitor always needs, in case the model stopped early or a part was rejected. */
export function missingBlocks(blocks: readonly Block[], brief: Brief): Block[] {
  const present = new Set(blocks.map((block) => block.t));
  return composeBlocks(brief).filter(({ t }) => ESSENTIAL.includes(t) && !present.has(t));
}

export const composeLocally = (brief: Brief): Part[] => [
  composeTheme(brief),
  ...composeBlocks(brief),
];
