import type { Part } from "./spec.ts";

/**
 * Generated copy sets the tone. It may not state facts, because a model gets those wrong.
 * Numbers, client names and links always come from profile.ts through the components.
 */
const FORBIDDEN = [
  /\d/,
  /\b(google|cisco|infoblox|meta|amazon|apple|microsoft|openai|anthropic|netflix)\b/i,
  /https?:|www\.|@|<|>/i,
  /\b(award|phd|certified|years?|decades?|millions?|billions?)\b/i,
];

export const isSafeCopy = (text: string) => !FORBIDDEN.some((rule) => rule.test(text));

/** Returns a cleaned part, or null when a required line of copy breaks the rules. */
export function guard(part: Part): Part | null {
  if (part.t === "theme") return isSafeCopy(part.mood) ? part : { ...part, mood: "your vibe" };
  if (part.t === "hero") return isSafeCopy(part.headline) && isSafeCopy(part.lede) ? part : null;
  if (part.t === "quote") return part;
  if (!isSafeCopy(part.title)) return null;
  if ("note" in part && part.note && !isSafeCopy(part.note)) {
    const { note: _dropped, ...rest } = part;
    return rest;
  }
  return part;
}
