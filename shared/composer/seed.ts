import type { Style } from "./moods.ts";

/** FNV-1a. The same vibe always gives the same number. */
export function hash(text: string): number {
  let value = 2166136261;
  for (const character of text)
    value = Math.imul(value ^ (character.codePointAt(0) ?? 0), 16777619);
  return value >>> 0;
}

/** A plausible style for a vibe nobody has written rules for. */
export function styleFrom(seed: number): Style {
  let state = seed;
  const choose = <T>(...choices: readonly T[]): T => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) >>> 0;
    return choices[state % choices.length] as T;
  };
  return {
    display: choose("grotesk", "editorial", "poster", "wide", "round"),
    body: choose("sans", "legible"),
    density: choose("regular", "airy"),
    loudness: choose("normal", "loud"),
    motion: "gentle",
    radius: choose(0, 6, 14, 24),
    layout: choose("scroll", "bento", "sidebar", "stack", "reel"),
    shot: choose("closeup", "tiny", "terrain", "tunnel"),
    entrance: choose("rise", "slam", "drift", "swing"),
    transition: choose("sweep", "iris", "rain"),
    pattern: choose("bands", "spots", "fade"),
    bead: choose("scales", "spheres", "scales", "shards"),
    finish: choose("gloss", "pearl", "matte", "metal"),
    light: choose("studio", "dusk", "day"),
  };
}
