import type { Theme } from "../../shared/page/spec.ts";
import { luminance } from "../../shared/theme/color.ts";
import { resolveTokens } from "../../shared/theme/tokens.ts";
import { bodyFaces, displayFaces, loadFonts } from "./fonts.ts";

/** Below this luminance white text reads better than black. */
const DARK = 0.18;

/** Hands the theme to CSS: values as custom properties, choices as data attributes on the root. */
export function applyTheme(theme: Theme): void {
  void loadFonts(theme);
  const { style, dataset } = document.documentElement;
  const tokens = resolveTokens(theme);
  const properties = {
    ...tokens,
    display: displayFaces[theme.display].family,
    body: bodyFaces[theme.body].family,
    radius: `${theme.radius}px`,
  };
  for (const [name, value] of Object.entries(properties)) style.setProperty(`--${name}`, value);
  style.colorScheme = luminance(tokens.bg) < DARK ? "dark" : "light";
  Object.assign(dataset, {
    display: theme.display,
    density: theme.density,
    loudness: theme.loudness,
    motion: theme.motion,
    entrance: theme.entrance,
    transition: theme.transition,
  });
}
