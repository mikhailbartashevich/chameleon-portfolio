import type { Theme } from "../page/spec.ts";

export type Scheme = "light" | "dark";
export type Audience = "hiring" | "engineer" | "play" | "calm" | "open";

export interface Palette {
  scheme: Scheme;
  /** Hue and chroma of the background. */
  hue: number;
  chroma: number;
  accent: number;
  accent2: number;
}
export type Style = Omit<Theme, "t" | "mood" | "bg" | "ink" | "accent" | "accent2">;

export interface Mood {
  words: RegExp;
  audience: Audience;
  palette: Palette;
  style: Style;
}

/** The first mood whose words appear in the vibe wins. */
export const moods: readonly Mood[] = [
  {
    words: /hir|recruit|job|cv|resume|interview|manager|business|minute|quick|busy|founder|ceo/,
    audience: "hiring",
    palette: { scheme: "light", hue: 235, chroma: 0.008, accent: 255, accent2: 160 },
    style: {
      display: "grotesk",
      body: "sans",
      density: "regular",
      loudness: "normal",
      motion: "gentle",
      radius: 6,
      layout: "sidebar",
      shot: "perch",
      entrance: "rise",
      transition: "sweep",
      pattern: "fade",
      bead: "scales",
      finish: "gloss",
      light: "studio",
    },
  },
  {
    words: /code|engineer|develop|dev\b|terminal|hack|nerd|geek|architect|technical|linux|vim/,
    audience: "engineer",
    palette: { scheme: "dark", hue: 200, chroma: 0.02, accent: 165, accent2: 75 },
    style: {
      display: "mono",
      body: "sans",
      density: "dense",
      loudness: "quiet",
      motion: "gentle",
      radius: 0,
      layout: "scroll",
      shot: "terrain",
      entrance: "type",
      transition: "rain",
      pattern: "bands",
      bead: "cubes",
      finish: "matte",
      light: "studio",
    },
  },
  {
    words: /arcade|game|retro|pixel|8.?bit|neon|cyber|synth|robot|toy/,
    audience: "play",
    palette: { scheme: "dark", hue: 300, chroma: 0.05, accent: 140, accent2: 350 },
    style: {
      display: "pixel",
      body: "mono",
      density: "regular",
      loudness: "loud",
      motion: "lively",
      radius: 0,
      layout: "bento",
      shot: "tunnel",
      entrance: "slam",
      transition: "iris",
      pattern: "bands",
      bead: "cubes",
      finish: "gloss",
      light: "neon",
    },
  },
  {
    words: /calm|quiet|slow|sunday|rain|tea|zen|sleep|tired|soft|gentle|book|read|library/,
    audience: "calm",
    palette: { scheme: "light", hue: 150, chroma: 0.018, accent: 150, accent2: 95 },
    style: {
      display: "editorial",
      body: "serif",
      density: "airy",
      loudness: "quiet",
      motion: "still",
      radius: 2,
      layout: "scroll",
      shot: "closeup",
      entrance: "drift",
      transition: "sweep",
      pattern: "fade",
      bead: "scales",
      finish: "matte",
      light: "day",
    },
  },
  {
    words: /fun|happy|play|party|joy|silly|kid|candy|cute|cat\b|dog|friend/,
    audience: "play",
    palette: { scheme: "light", hue: 95, chroma: 0.06, accent: 25, accent2: 280 },
    style: {
      display: "round",
      body: "legible",
      density: "airy",
      loudness: "loud",
      motion: "lively",
      radius: 28,
      layout: "bento",
      shot: "tiny",
      entrance: "swing",
      transition: "iris",
      pattern: "spots",
      bead: "spheres",
      finish: "gloss",
      light: "day",
    },
  },
  {
    words: /bold|loud|brutal|poster|punk|rock|metal|energy|coffee|fast|sport/,
    audience: "open",
    palette: { scheme: "light", hue: 60, chroma: 0.13, accent: 20, accent2: 265 },
    style: {
      display: "poster",
      body: "sans",
      density: "regular",
      loudness: "loud",
      motion: "lively",
      radius: 0,
      layout: "stack",
      shot: "tiny",
      entrance: "slam",
      transition: "rain",
      pattern: "bands",
      bead: "shards",
      finish: "metal",
      light: "dusk",
    },
  },
  {
    words: /space|future|night|star|moon|cosmos|sci.?fi|luxur|elegan|minimal/,
    audience: "open",
    palette: { scheme: "dark", hue: 270, chroma: 0.035, accent: 75, accent2: 215 },
    style: {
      display: "wide",
      body: "sans",
      density: "airy",
      loudness: "normal",
      motion: "gentle",
      radius: 14,
      layout: "reel",
      shot: "tunnel",
      entrance: "drift",
      transition: "iris",
      pattern: "fade",
      bead: "scales",
      finish: "pearl",
      light: "dusk",
    },
  },
];

/** Words that name a color directly. They win over the palette of a mood. */
export const colorWords: readonly (readonly [words: RegExp, hue: number])[] = [
  [/red|fire|chili|mars|blood/, 27],
  [/orange|sunset|autumn|desert|peach/, 55],
  [/yellow|sun(?!day|set)|lemon|gold|honey/, 95],
  [/green|forest|jungle|moss|matcha|tea/, 145],
  [/teal|mint|lagoon/, 185],
  [/blue|ocean|sea\b|sky|ice|winter|snow/, 240],
  [/purple|violet|lavender|grape/, 300],
  [/pink|rose|flamingo|barbie/, 350],
];
export const darkWords = /dark|night|midnight/;
export const lightWords = /bright|light(?!house)|morning|white/;

/** Accent hue for each four hours of the day, starting at midnight. */
export const hoursOfDay = [285, 265, 95, 145, 35, 330] as const;
