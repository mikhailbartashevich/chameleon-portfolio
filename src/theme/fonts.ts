import type { Theme } from "../../shared/page/spec.ts";

interface Typeface {
  family: string;
  load: () => Promise<unknown>;
}

const LOAD_TIMEOUT = 1_000;
const MONOSPACE = "ui-monospace, monospace";
/** These two come with the first screen, see main.tsx. */
const bundled = () => Promise.resolve();

export const displayFaces: Record<Theme["display"], Typeface> = {
  grotesk: { family: '"Bricolage Grotesque Variable", sans-serif', load: bundled },
  editorial: {
    family: '"Newsreader Variable", serif',
    load: () => import("@fontsource-variable/newsreader/index.css"),
  },
  poster: {
    family: '"Big Shoulders Variable", sans-serif',
    load: () => import("@fontsource-variable/big-shoulders/index.css"),
  },
  round: {
    family: '"Fredoka Variable", sans-serif',
    load: () => import("@fontsource-variable/fredoka/index.css"),
  },
  wide: {
    family: '"Unbounded Variable", sans-serif',
    load: () => import("@fontsource-variable/unbounded/index.css"),
  },
  mono: {
    family: `"Martian Mono Variable", ${MONOSPACE}`,
    load: () => import("@fontsource-variable/martian-mono/index.css"),
  },
  pixel: {
    family: `"Handjet Variable", ${MONOSPACE}`,
    load: () => import("@fontsource-variable/handjet/index.css"),
  },
};

export const bodyFaces: Record<Theme["body"], Typeface> = {
  sans: { family: '"Hanken Grotesk Variable", sans-serif', load: bundled },
  serif: {
    family: '"Newsreader Variable", serif',
    load: () => import("@fontsource-variable/newsreader/index.css"),
  },
  legible: {
    family: '"Atkinson Hyperlegible Next Variable", sans-serif',
    load: () => import("@fontsource-variable/atkinson-hyperlegible-next/index.css"),
  },
  mono: {
    family: `"JetBrains Mono Variable", ${MONOSPACE}`,
    load: () => import("@fontsource-variable/jetbrains-mono/index.css"),
  },
};

async function ready({ family, load }: Typeface, weight: number): Promise<void> {
  await load();
  await document.fonts.load(`${weight} 40px ${family}`);
}

/** Resolves once the typefaces are usable, or after a second, so text does not jump. */
export async function loadFonts({ display, body }: Theme): Promise<void> {
  const loading = Promise.allSettled([
    ready(displayFaces[display], 700),
    ready(bodyFaces[body], 400),
  ]);
  await Promise.race([loading, new Promise((resolve) => setTimeout(resolve, LOAD_TIMEOUT))]);
}
